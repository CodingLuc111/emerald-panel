package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"unsafe"
)

type systemInfo struct {
	OS       string
	CPU      string
	GPU      string
	RAM      string
	Screens  int
	Browsers string
}

func collectSystem() systemInfo {
	host, _ := os.Hostname()
	osName := "Windows"
	if out, err := exec.Command("cmd", "/C", "ver").Output(); err == nil {
		if line := strings.TrimSpace(string(out)); line != "" {
			osName = strings.TrimSpace(strings.Split(line, "\n")[0])
		}
	}
	if host != "" {
		osName += " · " + host
	}
	cpu := os.Getenv("PROCESSOR_IDENTIFIER")
	if cpu == "" {
		cpu = runtime.GOARCH
	}
	gpu := ""
	ps := `[Console]::OutputEncoding=[Text.Encoding]::UTF8; (Get-CimInstance Win32_VideoController | Select-Object -First 1 -ExpandProperty Name)`
	cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", ps)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if out, err := cmd.Output(); err == nil {
		gpu = strings.TrimSpace(string(out))
	}
	ram := ""
	var mem struct {
		Length     uint32
		MemoryLoad uint32
		Total      uint64
		Avail      uint64
	}
	mem.Length = uint32(unsafe.Sizeof(mem))
	kernel32 := syscall.NewLazyDLL("kernel32.dll")
	global := kernel32.NewProc("GlobalMemoryStatusEx")
	if ret, _, _ := global.Call(uintptr(unsafe.Pointer(&mem))); ret != 0 {
		ram = strconv.FormatUint(mem.Total/1024/1024/1024, 10) + " GB"
	}
	screens := int(getMetric(80))
	if screens < 1 {
		screens = 1
	}
	browsers := []string{}
	for _, b := range []string{
		`C:\Program Files\Google\Chrome\Application\chrome.exe`,
		`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
		`C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe`,
		`C:\Program Files\Mozilla Firefox\firefox.exe`,
	} {
		if _, err := os.Stat(b); err == nil {
			browsers = append(browsers, strings.TrimSuffix(filepath.Base(b), ".exe")+" "+fileVersion(b))
		}
	}
	return systemInfo{
		OS:       osName + " (" + os.Getenv("PROCESSOR_ARCHITECTURE") + ")",
		CPU:      cpu,
		GPU:      gpu,
		RAM:      ram,
		Screens:  screens,
		Browsers: strings.Join(browsers, " · "),
	}
}

func fileVersion(path string) string {
	info, err := os.Stat(path)
	if err != nil {
		return ""
	}
	_ = info
	return "installed"
}
