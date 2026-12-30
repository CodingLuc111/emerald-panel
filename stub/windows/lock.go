package main

import (
	"os"
	"syscall"
	"unsafe"
)

var procLockFileEx = syscall.NewLazyDLL("kernel32.dll").NewProc("LockFileEx")

// lockFile takes an exclusive, non-blocking lock on the handle. It fails when another process holds
// it, which is how the watchdog detects a live sibling.
func lockFile(f *os.File) error {
	var ol syscall.Overlapped
	const lockfileExclusiveLock = 0x2
	const lockfileFailImmediately = 0x1
	r, _, err := procLockFileEx.Call(
		f.Fd(),
		lockfileExclusiveLock|lockfileFailImmediately,
		0,
		1,
		0,
		uintptr(unsafe.Pointer(&ol)),
	)
	if r == 0 {
		return err
	}
	return nil
}
