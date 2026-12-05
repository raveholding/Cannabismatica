//go:build windows

package main

// Lector ZKTeco (ZK9500, ZK4500, SLK20R, Live20R…) con la biblioteca oficial libzkfp.dll del «ZKFinger SDK for Windows».
// La DLL la instala el SDK/driver de ZKTeco (no se distribuye con este agente). Firmas tomadas del envoltorio oficial
// libzkfpcsharp.dll (P/Invoke): ZKFPM_Init, ZKFPM_GetDeviceCount, ZKFPM_OpenDevice, ZKFPM_GetCaptureParamsEx,
// ZKFPM_AcquireFingerprint, ZKFPM_CreateDBCache, ZKFPM_GenRegTemplate, ZKFPM_AddRegTemplateToDBCache,
// ZKFPM_DelRegTemplateFromDBCache, ZKFPM_Identify, ZKFPM_MatchFinger, ZKFPM_SetParameters. Retorno 0 = bien; -8 = sin dedo.
// [VERIFICAR con el lector físico]: probado sólo al compilar; falta la prueba con el ZK9500 real.

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

const tplMax = 2048

type lectorZK struct {
	mu                                                                                             sync.Mutex
	dll                                                                                            syscall.Handle
	fInit, fCount, fOpen, fClose, fParams, fAcq, fCreateDB, fGen, fAdd, fDel, fIdent, fMatch, fSet *zproc
	muSDK                                                                                          sync.Mutex
	ruta, detalle                                                                                  string
	ultBusq                                                                                        time.Time
	iniciado                                                                                       bool
	dev, db                                                                                        uintptr
	ancho, alto, dpi                                                                               int32
	cargadas                                                                                       map[uint32][]byte
}

// zproc: una función de libzkfp.dll ya ubicada en memoria (misma convención de llamada que syscall.LazyProc).
type zproc struct {
	nombre string
	addr   uintptr
}

func (p *zproc) Find() error {
	if p == nil || p.addr == 0 {
		return ErrSinSDK
	}
	return nil
}
func (p *zproc) Call(a ...uintptr) (uintptr, uintptr, error) {
	if p == nil || p.addr == 0 {
		return ^uintptr(0), 0, ErrSinSDK
	}
	return syscall.SyscallN(p.addr, a...)
}

var pLoadLibEx = syscall.NewLazyDLL("kernel32.dll").NewProc("LoadLibraryExW")

const bitsAgente = int(unsafe.Sizeof(uintptr(0)) * 8)

func nuevoLector() Lector {
	l := &lectorZK{cargadas: map[uint32][]byte{}}
	_ = l.Reconectar()
	return l
}

// abrir intenta cargar una libzkfp.dll; con ruta completa, sus DLL compañeras se buscan en su misma carpeta.
func abrir(ruta string) (syscall.Handle, error) {
	p, err := syscall.UTF16PtrFromString(ruta)
	if err != nil {
		return 0, err
	}
	fl := uintptr(0)
	if filepath.IsAbs(ruta) {
		fl = 0x8 // LOAD_WITH_ALTERED_SEARCH_PATH
	}
	h, _, e := pLoadLibEx.Call(uintptr(unsafe.Pointer(p)), 0, fl)
	if h == 0 {
		return 0, e
	}
	return syscall.Handle(h), nil
}

// candidatas: dónde puede haber quedado libzkfp.dll según cómo se haya instalado el software de ZKTeco.
func candidatas() []string {
	vistas := map[string]bool{}
	out := []string{}
	add := func(r string) {
		k := strings.ToLower(r)
		if !vistas[k] {
			vistas[k] = true
			out = append(out, r)
		}
	}
	if exe, err := os.Executable(); err == nil {
		add(filepath.Join(filepath.Dir(exe), "libzkfp.dll"))
	}
	add(filepath.Join(carpetaDatos(), "libzkfp.dll"))
	win := os.Getenv("SystemRoot")
	if win == "" {
		win = `C:\Windows`
	}
	add(filepath.Join(win, "System32", "libzkfp.dll"))
	add(filepath.Join(win, "SysWOW64", "libzkfp.dll"))
	// carpetas de programas: sólo las que tienen «zk» en el nombre (ZKTeco, ZKFinger SDK, ZKFingerReader…)
	raices := []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramW6432"), `C:\ZKTeco`, `C:\ZKFinger SDK`}
	for _, r := range raices {
		if r == "" {
			continue
		}
		ents, err := os.ReadDir(r)
		if err != nil {
			continue
		}
		if strings.Contains(strings.ToLower(filepath.Base(r)), "zk") {
			buscar(r, 6, add)
			continue
		}
		for _, e := range ents {
			if e.IsDir() && strings.Contains(strings.ToLower(e.Name()), "zk") {
				buscar(filepath.Join(r, e.Name()), 6, add)
			}
		}
	}
	// si se descomprimió el SDK sin instalarlo: Escritorio, Descargas y Documentos
	if u := os.Getenv("USERPROFILE"); u != "" {
		for _, c := range []string{"Desktop", "Downloads", "Documents", "Escritorio", "Descargas", "Documentos", `OneDrive\Desktop`, `OneDrive\Escritorio`} {
			buscar(filepath.Join(u, c), 6, add)
		}
	}
	return out
}

func buscar(raiz string, prof int, add func(string)) {
	n := 0
	base := strings.Count(raiz, string(os.PathSeparator))
	filepath.WalkDir(raiz, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			if d != nil && d.IsDir() {
				return fs.SkipDir
			}
			return nil
		}
		n++
		if n > 40000 {
			return fs.SkipAll
		}
		if d.IsDir() {
			if strings.Count(p, string(os.PathSeparator))-base >= prof {
				return fs.SkipDir
			}
			return nil
		}
		if strings.EqualFold(d.Name(), "libzkfp.dll") {
			add(p)
		}
		return nil
	})
}

// cargarSDK busca y abre libzkfp.dll (como mucho cada 20 s); deja anotado por qué no se pudo, para mostrarlo en el sistema.
func (l *lectorZK) cargarSDK() bool {
	l.muSDK.Lock()
	defer l.muSDK.Unlock()
	if l.dll != 0 {
		return true
	}
	if !l.ultBusq.IsZero() && time.Since(l.ultBusq) < 30*time.Second {
		return false
	}
	l.ultBusq = time.Now()
	otraArq, fallo := "", ""
	try := func(r string) bool {
		h, err := abrir(r)
		if err != nil {
			if en, ok := err.(syscall.Errno); ok && en == 193 { // ERROR_BAD_EXE_FORMAT: es de la otra arquitectura
				if otraArq == "" {
					otraArq = r
				}
			} else if filepath.IsAbs(r) && fallo == "" {
				if _, e2 := os.Stat(r); e2 == nil {
					fallo = r + " (" + err.Error() + ")"
				}
			}
			return false
		}
		if a, e := syscall.GetProcAddress(h, "ZKFPM_Init"); e != nil || a == 0 {
			syscall.FreeLibrary(h)
			if fallo == "" {
				fallo = r + " (no es la biblioteca del ZKFinger SDK)"
			}
			return false
		}
		l.dll, l.ruta = h, r
		return true
	}
	ok := try("libzkfp.dll")
	if !ok {
		for _, c := range candidatas() {
			if try(c) {
				ok = true
				break
			}
		}
	}
	if !ok {
		switch {
		case otraArq != "":
			otro := 32
			if bitsAgente == 32 {
				otro = 64
			}
			l.detalle = fmt.Sprintf("El software de ZKTeco que está instalado es de %d bits (%s) y este agente es de %d bits: descargá e instalá el agente de %d bits.", otro, otraArq, bitsAgente, otro)
		case fallo != "":
			l.detalle = "Se encontró el software de ZKTeco pero Windows no lo pudo abrir: " + fallo + ". Reinstalá «ZKFinger SDK for Windows» y reiniciá la PC."
		default:
			l.detalle = "No se encuentra libzkfp.dll en esta PC. Hace falta «ZKFinger SDK for Windows» (el driver solo no alcanza). Instalalo y tocá «Buscar el lector ahora»."
		}
		return false
	}
	p := func(n string) *zproc {
		a, _ := syscall.GetProcAddress(l.dll, n)
		return &zproc{nombre: n, addr: a}
	}
	l.fInit, l.fCount, l.fOpen, l.fClose = p("ZKFPM_Init"), p("ZKFPM_GetDeviceCount"), p("ZKFPM_OpenDevice"), p("ZKFPM_CloseDevice")
	l.fParams, l.fAcq, l.fCreateDB, l.fGen = p("ZKFPM_GetCaptureParamsEx"), p("ZKFPM_AcquireFingerprint"), p("ZKFPM_CreateDBCache"), p("ZKFPM_GenRegTemplate")
	l.fAdd, l.fDel, l.fIdent, l.fMatch, l.fSet = p("ZKFPM_AddRegTemplateToDBCache"), p("ZKFPM_DelRegTemplateFromDBCache"), p("ZKFPM_Identify"), p("ZKFPM_MatchFinger"), p("ZKFPM_SetParameters")
	l.detalle = ""
	return true
}

// Detalle: qué biblioteca se cargó o por qué no (sin datos de personas).
func (l *lectorZK) Detalle() map[string]interface{} {
	if !l.muSDK.TryLock() { // está buscando: no se hace esperar al navegador
		return map[string]interface{}{"sdkRuta": "", "sdkDetalle": "Buscando el software de ZKTeco en esta PC…", "bits": bitsAgente}
	}
	defer l.muSDK.Unlock()
	return map[string]interface{}{"sdkRuta": l.ruta, "sdkDetalle": l.detalle, "bits": bitsAgente}
}

func (l *lectorZK) Nombre() string  { return "ZKTeco (libzkfp.dll)" }
func (l *lectorZK) SDK() bool       { return l.dll != 0 && l.fInit.Find() == nil }
func (l *lectorZK) Conectado() bool { l.mu.Lock(); defer l.mu.Unlock(); return l.dev != 0 }
func (l *lectorZK) Info() map[string]interface{} {
	l.mu.Lock()
	defer l.mu.Unlock()
	return map[string]interface{}{"modelo": "ZKTeco", "ancho": l.ancho, "alto": l.alto, "dpi": l.dpi}
}

func (l *lectorZK) Reconectar() error {
	if !l.cargarSDK() { // la búsqueda va fuera del candado del lector: el estado sigue respondiendo mientras busca
		return ErrSinSDK
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.dev != 0 { // ¿sigue enchufado?
		n, _, _ := l.fCount.Call()
		if int32(n) > 0 {
			return nil
		}
		l.fClose.Call(l.dev)
		l.dev = 0
	}
	if !l.iniciado {
		r, _, _ := l.fInit.Call()
		if int32(r) != 0 && int32(r) != 1 { // 1 = ya iniciado
			return fmt.Errorf("init %d", int32(r))
		}
		l.iniciado = true
	}
	n, _, _ := l.fCount.Call()
	if int32(n) <= 0 {
		return ErrSinLector
	}
	h, _, _ := l.fOpen.Call(0)
	if h == 0 {
		return ErrSinLector
	}
	l.dev = h
	l.fParams.Call(h, uintptr(unsafe.Pointer(&l.ancho)), uintptr(unsafe.Pointer(&l.alto)), uintptr(unsafe.Pointer(&l.dpi)))
	if l.db == 0 {
		l.db, _, _ = l.fCreateDB.Call()
	}
	for f, t := range l.cargadas { // al reconectar, el caché del algoritmo se vuelve a cargar
		l.fAdd.Call(l.db, uintptr(f), uintptr(unsafe.Pointer(&t[0])), uintptr(len(t)))
	}
	return nil
}

func (l *lectorZK) Capturar(cancel <-chan struct{}) ([]byte, error) {
	if l.dev == 0 {
		if err := l.Reconectar(); err != nil {
			return nil, err
		}
	}
	tam := int(l.ancho) * int(l.alto)
	if tam <= 0 || tam > 4<<20 {
		tam = 1 << 20
	}
	img := make([]byte, tam)
	defer func() {
		for i := range img {
			img[i] = 0
		}
	}() // la imagen nunca sale de acá
	tpl := make([]byte, tplMax)
	limite := time.Now().Add(20 * time.Second)
	for time.Now().Before(limite) {
		select {
		case <-cancel:
			return nil, ErrCancelado
		default:
		}
		cb := int32(tplMax)
		l.mu.Lock()
		r, _, _ := l.fAcq.Call(l.dev, uintptr(unsafe.Pointer(&img[0])), uintptr(tam), uintptr(unsafe.Pointer(&tpl[0])), uintptr(unsafe.Pointer(&cb)))
		l.mu.Unlock()
		if int32(r) == 0 && cb > 0 && cb <= tplMax {
			return append([]byte{}, tpl[:cb]...), nil
		}
		if int32(r) == -3 || int32(r) == -7 { // sin lector / manija inválida: se desenchufó
			l.mu.Lock()
			l.dev = 0
			l.mu.Unlock()
			return nil, ErrSinLector
		}
		time.Sleep(120 * time.Millisecond)
	}
	return nil, ErrSinDedo
}

func (l *lectorZK) Fusionar(a, b, c []byte) ([]byte, error) {
	if len(a) == 0 || len(b) == 0 || len(c) == 0 {
		return nil, ErrFusion
	}
	reg := make([]byte, tplMax)
	cb := int32(tplMax)
	l.mu.Lock()
	r, _, _ := l.fGen.Call(l.db, uintptr(unsafe.Pointer(&a[0])), uintptr(unsafe.Pointer(&b[0])), uintptr(unsafe.Pointer(&c[0])), uintptr(unsafe.Pointer(&reg[0])), uintptr(unsafe.Pointer(&cb)))
	l.mu.Unlock()
	if int32(r) != 0 || cb <= 0 || cb > tplMax {
		return nil, ErrFusion
	}
	return append([]byte{}, reg[:cb]...), nil
}

func (l *lectorZK) Cargar(fid uint32, t []byte) error {
	if len(t) == 0 {
		return errors.New("plantilla vacía")
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	l.cargadas[fid] = t
	if l.db == 0 {
		if !l.SDK() {
			return ErrSinSDK
		}
		if !l.iniciado {
			l.fInit.Call()
			l.iniciado = true
		}
		l.db, _, _ = l.fCreateDB.Call()
	}
	r, _, _ := l.fAdd.Call(l.db, uintptr(fid), uintptr(unsafe.Pointer(&t[0])), uintptr(len(t)))
	if int32(r) != 0 {
		return fmt.Errorf("agregar %d", int32(r))
	}
	return nil
}

func (l *lectorZK) Quitar(fid uint32) error {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.cargadas, fid)
	if l.db != 0 {
		l.fDel.Call(l.db, uintptr(fid))
	}
	return nil
}

func (l *lectorZK) Identificar(t []byte) (uint32, int, error) {
	if len(t) == 0 || l.db == 0 {
		return 0, 0, ErrSinCoinc
	}
	var fid, score int32
	l.mu.Lock()
	r, _, _ := l.fIdent.Call(l.db, uintptr(unsafe.Pointer(&t[0])), uintptr(len(t)), uintptr(unsafe.Pointer(&fid)), uintptr(unsafe.Pointer(&score)))
	l.mu.Unlock()
	if int32(r) != 0 || fid <= 0 {
		return 0, 0, ErrSinCoinc
	}
	return uint32(fid), int(score), nil
}

func (l *lectorZK) Comparar(a, b []byte) int {
	if len(a) == 0 || len(b) == 0 || l.db == 0 {
		return 0
	}
	l.mu.Lock()
	r, _, _ := l.fMatch.Call(l.db, uintptr(unsafe.Pointer(&a[0])), uintptr(len(a)), uintptr(unsafe.Pointer(&b[0])), uintptr(len(b)))
	l.mu.Unlock()
	return int(int32(r))
}

// luz verde / roja del lector (códigos 102/103 del SDK; si el modelo no la tiene, no pasa nada)
func (l *lectorZK) Luz(verde bool) {
	if l.dev == 0 || l.fSet.Find() != nil {
		return
	}
	code := uintptr(103)
	if verde {
		code = 102
	}
	v := []byte{1, 0, 0, 0}
	l.fSet.Call(l.dev, code, uintptr(unsafe.Pointer(&v[0])), 4)
	go func() {
		time.Sleep(600 * time.Millisecond)
		z := []byte{0, 0, 0, 0}
		l.mu.Lock()
		if l.dev != 0 {
			l.fSet.Call(l.dev, code, uintptr(unsafe.Pointer(&z[0])), 4)
		}
		l.mu.Unlock()
	}()
}
