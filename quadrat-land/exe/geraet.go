//go:build windows

package main

import (
	"encoding/json"
	"math"
	"strings"
	"sync/atomic"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

// Auslastung des Geräts für die Anzeige mit F3. Gemessen wird nur, solange die Seite danach fragt.

const wmGeraet = 0x8001 // eigene Nachricht: ein Messwert liegt bereit

var (
	pdh                                              = windows.NewLazySystemDLL("pdh.dll")
	pdhOpen, pdhAdd, pdhCollect, pdhArray            = pdh.NewProc("PdhOpenQueryW"), pdh.NewProc("PdhAddEnglishCounterW"), pdh.NewProc("PdhCollectQueryData"), pdh.NewProc("PdhGetFormattedCounterArrayW")
	getSystemTimes, globalMemoryStatus, postMessageW = kernel32.NewProc("GetSystemTimes"), kernel32.NewProc("GlobalMemoryStatusEx"), user32.NewProc("PostMessageW")

	misst    atomic.Bool
	messung  atomic.Pointer[string]
	messWerk geraeteMesser
)

type geraeteMesser struct {
	an                 bool
	name               string
	frei, kern, nutzer uint64
	abfrage, zaehler   uintptr
	gpu                bool
}
type speicherstand struct {
	laenge, last                                  uint32
	gesamt, frei, seiten, seitenFrei, virt, vFrei uint64
	erweitert                                     uint64
}
type zaehlerwert struct {
	name   *uint16
	status uint32
	_      uint32
	wert   float64
}

// geraetAnfrage misst im Hintergrund, damit das Fenster nicht stockt.
func geraetAnfrage() {
	if misst.Swap(true) {
		return
	}
	ziel := fenster
	go func() {
		defer misst.Store(false)
		text, _ := json.Marshal(messWerk.messen())
		s := string(text)
		messung.Store(&s)
		postMessageW.Call(ziel, wmGeraet, 0, 0)
	}()
}

func geraetMelden() {
	if s := messung.Swap(nil); s != nil && bereit && !endet {
		ansicht.Eval("window.geraetInfo&&window.geraetInfo(" + *s + ")")
	}
}

func (m *geraeteMesser) messen() map[string]any {
	if !m.an {
		m.an = true
		if k, err := registry.OpenKey(registry.LOCAL_MACHINE, `HARDWARE\DESCRIPTION\System\CentralProcessor\0`, registry.QUERY_VALUE); err == nil {
			if n, _, err := k.GetStringValue("ProcessorNameString"); err == nil {
				m.name = strings.Join(strings.Fields(n), " ")
			}
			k.Close()
		}
		if pdhArray.Find() == nil && pdhAdd.Find() == nil {
			if r, _, _ := pdhOpen.Call(0, 0, uintptr(unsafe.Pointer(&m.abfrage))); r == 0 {
				r, _, _ = pdhAdd.Call(m.abfrage, zeiger(`\GPU Engine(*engtype_3D)\Utilization Percentage`), 0, uintptr(unsafe.Pointer(&m.zaehler)))
				m.gpu = r == 0
			}
		}
	}
	d := map[string]any{"cpu": m.name}
	var frei, kern, nutzer uint64 // die Kernzeit enthält die Leerlaufzeit
	if r, _, _ := getSystemTimes.Call(uintptr(unsafe.Pointer(&frei)), uintptr(unsafe.Pointer(&kern)), uintptr(unsafe.Pointer(&nutzer))); r != 0 {
		if gesamt := kern - m.kern + nutzer - m.nutzer; m.kern != 0 && gesamt > 0 {
			d["cpuLast"] = prozent(100 * (1 - float64(frei-m.frei)/float64(gesamt)))
		}
		m.frei, m.kern, m.nutzer = frei, kern, nutzer
	}
	s := speicherstand{laenge: uint32(unsafe.Sizeof(speicherstand{}))}
	if r, _, _ := globalMemoryStatus.Call(uintptr(unsafe.Pointer(&s))); r != 0 {
		const gb = 1 << 30
		d["ram"], d["ramBelegt"] = math.Round(float64(s.gesamt)/gb*10)/10, math.Round(float64(s.gesamt-s.frei)/gb*10)/10
	}
	if m.gpu {
		if last, ok := m.grafiklast(); ok {
			d["gpuLast"] = prozent(last)
		}
	}
	return d
}

func prozent(v float64) int { return int(math.Round(math.Max(0, math.Min(100, v)))) }

// grafiklast zählt die Anteile aller Programme je 3D-Einheit zusammen und nimmt die am stärksten belegte.
func (m *geraeteMesser) grafiklast() (float64, bool) {
	if r, _, _ := pdhCollect.Call(m.abfrage); r != 0 {
		return 0, false
	}
	const zahl, mehr = 0x200, 0x800007D2 // PDH_FMT_DOUBLE, PDH_MORE_DATA
	var bytes, anzahl uint32
	if r, _, _ := pdhArray.Call(m.zaehler, zahl, uintptr(unsafe.Pointer(&bytes)), uintptr(unsafe.Pointer(&anzahl)), 0); uint32(r) != mehr || bytes == 0 {
		return 0, false
	}
	puffer := make([]zaehlerwert, int(bytes)/int(unsafe.Sizeof(zaehlerwert{}))+1)
	if r, _, _ := pdhArray.Call(m.zaehler, zahl, uintptr(unsafe.Pointer(&bytes)), uintptr(unsafe.Pointer(&anzahl)), uintptr(unsafe.Pointer(&puffer[0]))); r != 0 {
		return 0, false
	}
	summe, hoechst := map[string]float64{}, 0.0
	for _, z := range puffer[:min(int(anzahl), len(puffer))] {
		if z.status > 1 || z.name == nil {
			continue
		}
		_, einheit, _ := strings.Cut(windows.UTF16PtrToString(z.name), "luid") // ohne die Programmnummer davor
		summe[einheit] += z.wert
		hoechst = math.Max(hoechst, summe[einheit])
	}
	return hoechst, true
}
