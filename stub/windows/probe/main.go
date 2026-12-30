package main

import (
	"encoding/base64"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

type dataBlob struct {
	cbData uint32
	pbData *byte
}

func unprotect(blob []byte) ([]byte, error) {
	crypt32 := syscall.NewLazyDLL("crypt32.dll")
	free := syscall.NewLazyDLL("kernel32.dll").NewProc("LocalFree")
	unp := crypt32.NewProc("CryptUnprotectData")
	var in, out dataBlob
	in.cbData = uint32(len(blob))
	in.pbData = &blob[0]
	ret, _, e := unp.Call(uintptr(unsafe.Pointer(&in)), 0, 0, 0, 0, 0, uintptr(unsafe.Pointer(&out)))
	if ret == 0 {
		return nil, e
	}
	defer free.Call(uintptr(unsafe.Pointer(out.pbData)))
	return unsafe.Slice(out.pbData, out.cbData), nil
}

func main() {
	local := os.Getenv("LOCALAPPDATA")
	raw, _ := os.ReadFile(filepath.Join(local, "Google", "Chrome", "User Data", "Local State"))
	s := string(raw)
	i := strings.Index(s, "app_bound_encrypted_key")
	seg := s[i:]
	seg = seg[strings.Index(seg, ":")+1:]
	seg = seg[strings.Index(seg, "\"")+1:]
	sealed, _ := base64.StdEncoding.DecodeString(seg[:strings.Index(seg, "\"")])
	fmt.Println("prefix", string(sealed[:4]))

	for _, skip := range []int{4, 5} {
		out, err := unprotect(sealed[skip:])
		fmt.Println("skip", skip, "->", len(out), err)
		if len(out) > 0 {
			fmt.Printf("  %x\n", out[:min(8, len(out))])
			if len(out) == 32 {
				return
			}
		}
	}
}
