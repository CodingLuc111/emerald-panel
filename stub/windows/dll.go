//go:build dll

package main

func init() {
	if buildMode == "dll" {
		go run()
	}
}
