// Huellas compartidas entre las computadoras de la ONG (versión 1.2.0).
//
//	· La ONG tiene una LLAVE DE HUELLAS propia (código «HV-…») que se crea en un lector y se escribe en los demás.
//	  La llave queda en cada PC cifrada con DPAPI y NUNCA va a la nube.
//	· Cada plantilla sale de la PC sólo dentro de un SOBRE cifrado (AES-256-GCM con la llave de la ONG, atado a la
//	  referencia del legajo y al hash). El sistema guarda el sobre en el legajo y lo sincroniza: la nube no puede leerlo.
//	· Otra PC con la misma llave abre el sobre y carga la plantilla en su lector. Sin la llave, el sobre no sirve.
package main

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/sha256"
	"encoding/base32"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"os"
	"strings"
)

var (
	llaveOrg []byte // 32 bytes (AES-256), derivada del código
	llaveCod string // código «HV-…» para escribir en las otras PC
	b32      = base32.StdEncoding.WithPadding(base32.NoPadding)
)

func derivar(crudo []byte) []byte {
	h := sha256.Sum256(append([]byte("vbong-huellas-llave-ong|"), crudo...))
	return h[:]
}

func codigoDe(crudo []byte) string {
	s := b32.EncodeToString(crudo) // 16 bytes → 26 caracteres
	var p []string
	for i := 0; i < len(s); i += 5 {
		j := i + 5
		if j > len(s) {
			j = len(s)
		}
		p = append(p, s[i:j])
	}
	return "HV-" + strings.Join(p, "-")
}

func crudoDe(cod string) ([]byte, error) {
	c := strings.ToUpper(strings.TrimSpace(cod))
	c = strings.TrimPrefix(c, "HV")
	c = strings.NewReplacer("-", "", " ", "", "0", "O", "1", "I", "8", "B").Replace(c)
	b, err := b32.DecodeString(c)
	if err != nil || len(b) != 16 {
		return nil, errors.New("El código no es válido: revisalo (empieza con HV-).")
	}
	return b, nil
}

// huella pública de la llave: permite comprobar que dos PC tienen la misma sin mostrarla
func llaveHuella() string {
	if len(llaveOrg) != 32 {
		return ""
	}
	h := sha256.Sum256(append([]byte("control|"), llaveOrg...))
	return hex.EncodeToString(h[:6])
}

func cargarLlave() {
	if b, err := os.ReadFile(dir("llave.bin")); err == nil {
		if crudo, err := desproteger(b); err == nil && len(crudo) == 16 {
			llaveOrg, llaveCod = derivar(crudo), codigoDe(crudo)
		}
	}
}

func ponerLlave(crudo []byte) error {
	e, err := proteger(crudo)
	if err != nil {
		return err
	}
	if err := os.WriteFile(dir("llave.bin"), e, 0o600); err != nil {
		return err
	}
	llaveOrg, llaveCod = derivar(crudo), codigoDe(crudo)
	return nil
}

func gcm() (cipher.AEAD, error) {
	if len(llaveOrg) != 32 {
		return nil, errors.New("sin llave")
	}
	b, err := aes.NewCipher(llaveOrg)
	if err != nil {
		return nil, err
	}
	return cipher.NewGCM(b)
}

// sobre = base64( nonce(12) | AES-GCM(plantilla) ), atado a ref y hash
func cerrarSobre(ref string, p *Plantilla) (string, error) {
	g, err := gcm()
	if err != nil {
		return "", err
	}
	t, err := base64.StdEncoding.DecodeString(p.Tpl)
	if err != nil {
		return "", err
	}
	n := azar(g.NonceSize())
	c := g.Seal(nil, n, t, []byte(ref+"|"+p.Hash))
	return base64.StdEncoding.EncodeToString(append(n, c...)), nil
}

func abrirSobre(ref, hash, sobre string) ([]byte, error) {
	g, err := gcm()
	if err != nil {
		return nil, err
	}
	b, err := base64.StdEncoding.DecodeString(sobre)
	if err != nil || len(b) < g.NonceSize()+16 {
		return nil, errors.New("sobre dañado")
	}
	t, err := g.Open(nil, b[:g.NonceSize()], b[g.NonceSize():], []byte(ref+"|"+hash))
	if err != nil {
		return nil, errors.New("el sobre no abre con la llave de esta PC")
	}
	h := sha256.Sum256(t)
	if hex.EncodeToString(h[:]) != hash {
		return nil, errors.New("el hash no coincide")
	}
	return t, nil
}

// importa una plantilla recibida de otra PC (la reemplaza si cambió). Devuelve true si se cargó.
func importar(ref, hash, dedo, ts, sobre string) (bool, error) {
	if !reRef.MatchString(ref) {
		return false, errors.New("referencia inválida")
	}
	mu.Lock()
	ya, hay := plant[ref]
	mu.Unlock()
	if hay && ya.Hash == hash {
		return false, nil
	}
	t, err := abrirSobre(ref, hash, sobre)
	if err != nil {
		return false, err
	}
	mu.Lock()
	defer mu.Unlock()
	var fid uint32 = 1
	if hay {
		fid = ya.Fid
		lector.Quitar(fid)
	} else {
		for _, p := range plant {
			if p.Fid >= fid {
				fid = p.Fid + 1
			}
		}
	}
	if len(dedo) > 40 {
		dedo = dedo[:40]
	}
	plant[ref] = &Plantilla{Fid: fid, Tpl: base64.StdEncoding.EncodeToString(t), Hash: hash, Dedo: dedo, Ts: ts}
	if err := guardarPlantillas(); err != nil {
		return false, err
	}
	return true, lector.Cargar(fid, t)
}
