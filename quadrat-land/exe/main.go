//go:build windows

// Quadrat-Land als Windows-Programm: ein Fenster, das die eingebettete Spieldatei
// in der WebView2-Laufzeit von Windows zeigt. Es wird kein Netzwerkanschluss geöffnet.
package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unsafe"

	"github.com/wailsapp/go-webview2/pkg/edge"
	"github.com/wailsapp/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
)

//go:embed quadrat-land.html
var seite []byte

// laufzeit bleibt leer; nur Prüfläufe setzen hier beim Bauen einen festen Ordner.
var laufzeit, zusatz string

const (
	titel   = "Quadrat-Land"
	klasse  = "QuadratLandFenster"
	adresse = "https://quadrat-land.local/" // feste Herkunft, damit die gespeicherten Welten erhalten bleiben
	laden   = "https://go.microsoft.com/fwlink/p/?LinkId=2124703"

	wmDestroy, wmMove, wmSize, wmSetfocus, wmClose, wmErase, wmTimer = 0x02, 0x03, 0x05, 0x07, 0x10, 0x14, 0x113
	wmEndsession, wmDpi                                              = 0x16, 0x2E0
	uhrEnde                                                          = 1
)

var (
	user32, kernel32, gdi32, shell32 = windows.NewLazySystemDLL("user32.dll"), windows.NewLazySystemDLL("kernel32.dll"), windows.NewLazySystemDLL("gdi32.dll"), windows.NewLazySystemDLL("shell32.dll")

	registerClass, createWindow, defWindowProc = user32.NewProc("RegisterClassExW"), user32.NewProc("CreateWindowExW"), user32.NewProc("DefWindowProcW")
	showWindow, destroyWindow, postQuit        = user32.NewProc("ShowWindow"), user32.NewProc("DestroyWindow"), user32.NewProc("PostQuitMessage")
	getMessage, translate, dispatch            = user32.NewProc("GetMessageW"), user32.NewProc("TranslateMessage"), user32.NewProc("DispatchMessageW")
	findWindow, setForeground, isIconic        = user32.NewProc("FindWindowW"), user32.NewProc("SetForegroundWindow"), user32.NewProc("IsIconic")
	setTimer, killTimer, setWindowPos          = user32.NewProc("SetTimer"), user32.NewProc("KillTimer"), user32.NewProc("SetWindowPos")
	loadImage, loadCursor, messageBox          = user32.NewProc("LoadImageW"), user32.NewProc("LoadCursorW"), user32.NewProc("MessageBoxW")
	getModule, createBrush, shellExecute       = kernel32.NewProc("GetModuleHandleW"), gdi32.NewProc("CreateSolidBrush"), shell32.NewProc("ShellExecuteW")

	globalAlloc, globalLock, globalUnlock = kernel32.NewProc("GlobalAlloc"), kernel32.NewProc("GlobalLock"), kernel32.NewProc("GlobalUnlock")
	moveMemory, createStream              = kernel32.NewProc("RtlMoveMemory"), windows.NewLazySystemDLL("ole32.dll").NewProc("CreateStreamOnHGlobal")

	ansicht *edge.Chromium
	fenster uintptr
	bereit  bool // die Seite ist eingerichtet
	endet   bool // Schließen läuft, es wird noch gespeichert
)

type wndclass struct {
	size, style                        uint32
	proc                               uintptr
	clsExtra, wndExtra                 int32
	instance, icon, cursor, background uintptr
	menu, name                         *uint16
	iconSm                             uintptr
}
type nachricht struct {
	hwnd    uintptr
	message uint32
	wparam  uintptr
	lparam  uintptr
	time    uint32
	x, y    int32
	private uint32
}

func w(s string) *uint16      { p, _ := windows.UTF16PtrFromString(s); return p }
func zeiger(s string) uintptr { return uintptr(unsafe.Pointer(w(s))) }
func hinweis(text string, art uintptr) uintptr {
	r, _, _ := messageBox.Call(fenster, zeiger(text), zeiger(titel), art)
	return r
}
func abbruch(text string) { hinweis(text, 0x10); os.Exit(1) }

// strom legt die Daten in einen Windows-Datenstrom (IStream), aus dem WebView2 liest.
func strom(daten []byte) *edge.IStream {
	speicher, _, _ := globalAlloc.Call(2, uintptr(len(daten)))
	if speicher == 0 {
		return nil
	}
	p, _, _ := globalLock.Call(speicher)
	moveMemory.Call(p, uintptr(unsafe.Pointer(&daten[0])), uintptr(len(daten)))
	globalUnlock.Call(speicher)
	var s *edge.IStream
	createStream.Call(speicher, 1, uintptr(unsafe.Pointer(&s)))
	return s
}

func laufzeitFehlt() {
	if hinweis("Quadrat-Land braucht die kostenlose „Microsoft Edge WebView2-Laufzeit“. Sie fehlt auf diesem Computer.\n\nSoll sie jetzt von Microsoft heruntergeladen werden? Danach Quadrat-Land bitte noch einmal starten.", 0x34) == 6 {
		shellExecute.Call(0, zeiger("open"), zeiger(laden), 0, 0, 1)
	}
	os.Exit(1)
}

// beenden speichert erst die offene Welt und schließt dann das Fenster.
func beenden() {
	if endet {
		return
	}
	if !bereit {
		destroyWindow.Call(fenster)
		return
	}
	endet = true
	setTimer.Call(fenster, uhrEnde, 4000, 0) // falls die Seite nicht mehr antwortet
	ansicht.Eval("window.sichernVorEnde().finally(()=>chrome.webview.postMessage('ende'))")
}

// foto legt einen Screenshot unter Bilder\Quadrat-Land ab und meldet der Seite den Ort.
func foto(daten string) {
	ort := ""
	bild, err := base64.StdEncoding.DecodeString(daten)
	if err == nil && len(bild) > 8 && string(bild[1:4]) == "PNG" {
		if bilder, err := windows.KnownFolderPath(windows.FOLDERID_Pictures, 0); err == nil {
			ordner := filepath.Join(bilder, titel)
			datei := filepath.Join(ordner, titel+" "+time.Now().Format("2006-01-02 15.04.05.000")+".png")
			if os.MkdirAll(ordner, 0o755) == nil && os.WriteFile(datei, bild, 0o644) == nil {
				ort = datei
			}
		}
	}
	text, _ := json.Marshal(ort)
	ansicht.Eval("window.fotoFertig(" + string(text) + ")")
}

func ablauf(hwnd, msg, wp, lp uintptr) uintptr {
	switch uint32(msg) {
	case wmSize:
		if bereit {
			if wp == 1 { // verkleinert: die Seite gilt als verborgen und pausiert
				ansicht.Hide()
			} else {
				ansicht.Show()
				ansicht.Resize()
			}
		}
		return 0
	case wmMove:
		if bereit {
			ansicht.NotifyParentWindowPositionChanged()
		}
	case wmSetfocus:
		if bereit && !endet {
			ansicht.GetController().MoveFocus(edge.COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC)
		}
		return 0
	case wmGeraet:
		geraetMelden()
		return 0
	case wmDpi:
		r := (*[4]int32)(*(*unsafe.Pointer)(unsafe.Pointer(&lp)))
		setWindowPos.Call(hwnd, 0, uintptr(r[0]), uintptr(r[1]), uintptr(r[2]-r[0]), uintptr(r[3]-r[1]), 0x14)
		return 0
	case wmErase:
		if bereit {
			return 1
		}
	case wmClose:
		beenden()
		return 0
	case wmEndsession:
		if wp != 0 && bereit && !endet { // Windows fährt herunter
			beenden()
			schleife()
		}
		return 0
	case wmTimer:
		if wp == uhrEnde {
			killTimer.Call(hwnd, uhrEnde)
			destroyWindow.Call(hwnd)
			return 0
		}
	case wmDestroy:
		bereit = false
		postQuit.Call(0)
		return 0
	}
	r, _, _ := defWindowProc.Call(hwnd, msg, wp, lp)
	return r
}

func schleife() {
	var m nachricht
	for {
		r, _, _ := getMessage.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			return
		}
		translate.Call(uintptr(unsafe.Pointer(&m)))
		dispatch.Call(uintptr(unsafe.Pointer(&m)))
	}
}

func main() {
	runtime.LockOSThread()

	// Nur ein Fenster zur Zeit, sonst könnten sich zwei beim Speichern überschreiben.
	if _, err := windows.CreateMutex(nil, false, w("Local\\QuadratLand")); err == windows.ERROR_ALREADY_EXISTS {
		if h, _, _ := findWindow.Call(zeiger(klasse), 0); h != 0 {
			if i, _, _ := isIconic.Call(h); i != 0 {
				showWindow.Call(h, 9)
			}
			setForeground.Call(h)
		}
		return
	}
	if v, err := webviewloader.GetAvailableCoreWebView2BrowserVersionString(laufzeit); err != nil || v == "" {
		laufzeitFehlt()
	}
	basis := os.Getenv("LOCALAPPDATA")
	if basis == "" {
		basis, _ = os.UserCacheDir()
	}
	ordner := filepath.Join(basis, titel)
	if err := os.MkdirAll(ordner, 0o755); err != nil {
		abbruch("Der Ordner für die Spielstände lässt sich nicht anlegen:\n" + ordner)
	}

	instanz, _, _ := getModule.Call(0)
	symbol, _, _ := loadImage.Call(instanz, 1, 1, 0, 0, 0x40)
	klein, _, _ := loadImage.Call(instanz, 1, 1, 16, 16, 0)
	pfeil, _, _ := loadCursor.Call(0, 32512)
	pinsel, _, _ := createBrush.Call(0xD4B68F) // Himmelfarbe des Menüs, damit beim Start nichts weiß aufblitzt
	k := wndclass{proc: syscall.NewCallback(ablauf), instance: instanz, icon: symbol, iconSm: klein, cursor: pfeil, background: pinsel, name: w(klasse)}
	k.size = uint32(unsafe.Sizeof(k))
	registerClass.Call(uintptr(unsafe.Pointer(&k)))
	const standard = 0x80000000
	fenster, _, _ = createWindow.Call(0, zeiger(klasse), zeiger(titel), 0x00CF0000|0x02000000, standard, standard, 1280, 760, 0, 0, instanz, 0)
	if fenster == 0 {
		abbruch("Das Fenster lässt sich nicht öffnen.")
	}
	showWindow.Call(fenster, 3)

	c := edge.NewChromium()
	c.DataPath, c.BrowserPath = ordner, laufzeit
	if zusatz != "" {
		c.AdditionalBrowserArgs = []string{zusatz}
	}
	c.SetErrorCallback(func(err error) {
		if !endet {
			abbruch("Das Spielfenster lässt sich nicht starten:\n" + err.Error())
		}
	})
	c.MessageCallback = func(text string, _ *edge.ICoreWebView2, _ *edge.ICoreWebView2WebMessageReceivedEventArgs) {
		if text == "ende" && endet {
			setTimer.Call(fenster, uhrEnde, 1, 0) // nicht mitten im Rückruf schließen
		} else if text == "geraet" && !endet {
			geraetAnfrage()
		} else if daten, ja := strings.CutPrefix(text, "foto:"); ja && !endet {
			foto(daten)
		}
	}
	c.WebResourceRequestedCallback = func(anfrage *edge.ICoreWebView2WebResourceRequest, a *edge.ICoreWebView2WebResourceRequestedEventArgs) {
		inhalt, status, wort, kopf := []byte(nil), 404, "Not Found", "Content-Type: text/plain"
		if ort, err := anfrage.GetUri(); err == nil && ort == adresse {
			inhalt, status, wort, kopf = seite, 200, "OK", "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store"
		}
		if antwort, err := c.Environment().CreateWebResourceResponse(nil, status, wort, kopf); err == nil {
			if len(inhalt) > 0 {
				if f := strom(inhalt); f != nil {
					antwort.PutContent(f)
					f.Release()
				}
			}
			a.PutResponse(antwort)
			antwort.Release()
		}
	}
	c.ProcessFailedCallback = func(_ *edge.ICoreWebView2, a *edge.ICoreWebView2ProcessFailedEventArgs) {
		if art, err := a.GetProcessFailedKind(); err == nil && !endet && (art == edge.COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED || art == edge.COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) {
			abbruch("Das Spiel wurde unerwartet beendet. Die Welt ist bis zum letzten automatischen Speichern erhalten. Bitte Quadrat-Land neu starten.")
		}
	}
	c.Embed(fenster)
	ansicht = c
	c.SetBackgroundColour(0x8F, 0xB6, 0xD4, 255)
	if s, err := c.GetSettings(); err == nil {
		s.PutAreDevToolsEnabled(false)
		s.PutAreDefaultContextMenusEnabled(false)
		s.PutIsStatusBarEnabled(false)
		s.PutIsZoomControlEnabled(false)
		s.PutAreBrowserAcceleratorKeysEnabled(false)
		s.PutIsPinchZoomEnabled(false)
	}
	c.PutIsSwipeNavigationEnabled(false)
	c.PutIsGeneralAutofillEnabled(false)
	c.AllowExternalDrag(false)
	c.AddWebResourceRequestedFilter(adresse+"*", edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)
	bereit = true
	c.Resize()
	c.Navigate(adresse)
	c.Show()
	c.Focus()
	schleife()
	runtime.KeepAlive(c)
}
