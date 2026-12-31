// Emerald Joiner — standalone Discord mass joiner.
//
// Reads a token file, pushes every token into one invite with a worker pool, prints a live
// progress line and writes joined/failed reports next to the exe. No dependencies, no install.
package main

import (
	"bufio"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"math"
	"math/rand"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
	"unsafe"
)

const defaultAPI = "https://discord.com/api/v9"

var apiBase = defaultAPI

const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

type color func(string) string

var (
	green  color = func(s string) string { return "\x1b[38;5;48m" + s + "\x1b[0m" }
	red    color = func(s string) string { return "\x1b[38;5;203m" + s + "\x1b[0m" }
	yellow color = func(s string) string { return "\x1b[38;5;221m" + s + "\x1b[0m" }
	gray   color = func(s string) string { return "\x1b[38;5;245m" + s + "\x1b[0m" }
	white  color = func(s string) string { return "\x1b[97m" + s + "\x1b[0m" }
	bold   color = func(s string) string { return "\x1b[1m" + s + "\x1b[0m" }
	dim    color = func(s string) string { return "\x1b[2m" + s + "\x1b[0m" }
)

const clearLn = "\r\x1b[2K"

var tokenRe = regexp.MustCompile(`[A-Za-z0-9_.\-]{20,120}`)

type counters struct {
	joined, already, invalid, failed, ratelimit, boosted, limit, captcha, done, tries int64
}

type reporter struct {
	mu    sync.Mutex
	join  *bufio.Writer
	fail  *bufio.Writer
	retry *bufio.Writer
	limit *bufio.Writer
	csv   *bufio.Writer
}

func enableAnsi() {
	h := syscall.Handle(os.Stdout.Fd())
	var mode uint32
	if err := syscall.GetConsoleMode(h, &mode); err != nil {
		return
	}
	k := syscall.NewLazyDLL("kernel32.dll")
	set := k.NewProc("SetConsoleMode")
	set.Call(uintptr(h), uintptr(mode|0x0004|0x0008))
}

func setTitle(s string) {
	p, err := syscall.UTF16PtrFromString(s)
	if err != nil {
		return
	}
	k := syscall.NewLazyDLL("kernel32.dll")
	proc := k.NewProc("SetConsoleTitleW")
	proc.Call(uintptr(unsafe.Pointer(p)))
}

func banner() {
	fmt.Print("\n")
	fmt.Println("  " + green("▄▄▄") + "  " + bold(white("EMERALD JOINER")) + "  " + dim("v1.2"))
	fmt.Println("  " + gray("Tokens → Server, parallel & schnell") + "  " + dim("· mrcodingguy.de"))
	fmt.Println("  " + gray(strings.Repeat("─", 52)))
	fmt.Println("  " + dim("429er werden zurückgestellt statt verbraten, Captcha & 100-Server-Limit in eigenen Listen"))
	fmt.Println("  " + dim("schneller ohne Namen: -nonames   ·   mehr Druck: -c 20 -delay 30"))
}

func readTokens(path string) ([]string, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	seen := map[string]bool{}
	var out []string
	for _, line := range strings.Fields(string(raw)) {
		line = strings.Trim(line, "\"'`,;")
		line = strings.TrimPrefix(line, "Bearer ")
		if !tokenRe.MatchString(line) || seen[line] {
			continue
		}
		seen[line] = true
		out = append(out, line)
	}
	return out, nil
}

func inviteCode(input string) string {
	input = strings.TrimSpace(input)
	for _, marker := range []string{"discord.gg/", "discord.com/invite/", "discordapp.com/invite/"} {
		if i := strings.Index(input, marker); i >= 0 {
			input = input[i+len(marker):]
			break
		}
	}
	if i := strings.IndexAny(input, "?#"); i >= 0 {
		input = input[:i]
	}
	return strings.Trim(input, "/ ")
}

func prompt(label string) string {
	fmt.Print("  " + gray(label) + " ")
	sc := bufio.NewScanner(os.Stdin)
	if !sc.Scan() {
		return ""
	}
	return strings.TrimSpace(strings.Trim(sc.Text(), "\"'"))
}

func headers(token string) map[string]string {
	super := base64.StdEncoding.EncodeToString([]byte(`{"os":"Windows","browser":"Chrome","device":""}`))
	h := map[string]string{
		"content-type":         "application/json",
		"user-agent":           ua,
		"x-super-properties":   super,
		"x-context-properties": "e30=",
	}
	if token != "" {
		h["authorization"] = token
	}
	return h
}

var client = &http.Client{Timeout: 25 * time.Second}

// gate holds the unix-ms timestamp the whole pool has to wait for. One 429 slows everyone down
// instead of letting the rest of the workers hammer the same bucket.
var gate atomic.Int64

func closeGate(seconds float64) {
	until := time.Now().UnixMilli() + int64(seconds*1000) + 80
	for {
		cur := gate.Load()
		if cur >= until || gate.CompareAndSwap(cur, until) {
			return
		}
	}
}

func waitGate() {
	for {
		left := gate.Load() - time.Now().UnixMilli()
		if left <= 0 {
			return
		}
		time.Sleep(time.Duration(left) * time.Millisecond)
	}
}

// waitText describes the remaining cooldown for the status line.
func waitText() string {
	left := gate.Load() - time.Now().UnixMilli()
	if left <= 0 {
		return "-"
	}
	return fmt.Sprintf("warte %ds", left/1000+1)
}

type answer struct {
	status     int
	body       map[string]any
	retryAfter float64
	message    string
	captcha    bool
	code       int
}

// describe returns a short human readable reason for a non-success answer.
func (a answer) describe() string {
	if a.message != "" {
		return a.message
	}
	if a.status == 0 {
		return "Netzwerk/Timeout"
	}
	if a.captcha {
		return "Captcha verlangt"
	}
	if a.code != 0 {
		return fmt.Sprintf("HTTP %d · code %d", a.status, a.code)
	}
	return fmt.Sprint("HTTP ", a.status)
}

func call(token, path, method, payload string) answer {
	var body io.Reader
	if payload != "" {
		body = strings.NewReader(payload)
	}
	req, err := http.NewRequest(method, apiBase+path, body)
	if err != nil {
		return answer{status: 0}
	}
	for k, v := range headers(token) {
		req.Header.Set(k, v)
	}
	res, err := client.Do(req)
	if err != nil {
		return answer{status: 0}
	}
	defer res.Body.Close()
	buf, _ := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	out := answer{status: res.StatusCode, retryAfter: 2}
	if v := res.Header.Get("retry-after"); v != "" {
		fmt.Sscanf(v, "%f", &out.retryAfter)
	}
	if len(buf) > 0 {
		var parsed map[string]any
		if json.Unmarshal(buf, &parsed) == nil {
			out.body = parsed
			if f, ok := parsed["retry_after"].(float64); ok && f > 0 {
				out.retryAfter = f
			}
			if m, ok := parsed["message"].(string); ok && m != "" {
				out.message = m
			}
			if c, ok := parsed["code"].(float64); ok {
				out.code = int(c)
			}
			if _, ok := parsed["captcha_key"]; ok {
				out.captcha = true
			}
			if _, ok := parsed["captcha_sitekey"]; ok {
				out.captcha = true
			}
		}
	}
	return out
}

func whoami(token string) string {
	a := call(token, "/users/@me", http.MethodGet, "")
	if a.status != 200 || a.body == nil {
		return ""
	}
	name, _ := a.body["username"].(string)
	if disc, _ := a.body["discriminator"].(string); disc != "" && disc != "0" {
		return name + "#" + disc
	}
	return name
}

func mask(t string) string {
	if len(t) <= 12 {
		return t
	}
	return t[:6] + "…" + t[len(t)-4:]
}

func main() {
	enableAnsi()
	setTitle("Emerald Joiner")
	banner()

	inviteFlag := flag.String("invite", "", "Invite-Link oder Code")
	tokensFlag := flag.String("tokens", "", "Pfad zur Token-Datei")
	workers := flag.Int("c", 12, "gleichzeitige Verbindungen")
	delayMs := flag.Int("delay", 60, "Pause zwischen Starts in ms")
	boostFlag := flag.Bool("boost", false, "danach freie Boost-Slots nutzen")
	outFlag := flag.String("out", "", "Zielordner für Reports")
	noNames := flag.Bool("nonames", false, "keine Accountnamen abrufen (schneller)")
	apiFlag := flag.String("api", defaultAPI, "API-Basis (Test)")
	flag.Parse()
	apiBase = strings.TrimRight(*apiFlag, "/")

	invite := inviteCode(*inviteFlag)
	if invite == "" {
		invite = inviteCode(prompt("Invite ›"))
	}
	if invite == "" {
		fmt.Println("\n  " + red("Kein Invite angegeben."))
		pause()
		return
	}

	path := *tokensFlag
	if path == "" {
		path = prompt("Token-Datei (reinziehen) ›")
	}
	path = strings.Trim(path, "\"' ")
	tokens, err := readTokens(path)
	if err != nil || len(tokens) == 0 {
		fmt.Println("\n  " + red("Keine Tokens gelesen: "+path))
		pause()
		return
	}
	if *workers < 1 {
		*workers = 1
	}
	if *workers > 100 {
		*workers = 100
	}
	if *delayMs < 0 {
		*delayMs = 0
	}

	probe := call("", "/invites/"+invite+"?with_counts=true", http.MethodGet, "")
	for try := 0; try < 3 && probe.status == 429; try++ {
		time.Sleep(time.Duration(1500*(try+1)) * time.Millisecond)
		probe = call("", "/invites/"+invite+"?with_counts=true", http.MethodGet, "")
	}
	if probe.status == 404 {
		fmt.Println("\n  " + red("Invite ungültig oder abgelaufen."))
		pause()
		return
	}
	if probe.status != 200 {
		fmt.Println("  " + yellow(fmt.Sprintf("Vorschau nicht ladbar (HTTP %d) — wird trotzdem versucht.", probe.status)))
		if probe.status == 429 {
			closeGate(math.Max(5, probe.retryAfter))
		}
	}
	guild, channel, guildID := "Unbekannt", "", ""
	if probe.body != nil {
		if g, ok := probe.body["guild"].(map[string]any); ok {
			guild, _ = g["name"].(string)
			guildID, _ = g["id"].(string)
		}
		if c, ok := probe.body["channel"].(map[string]any); ok {
			channel, _ = c["name"].(string)
		}
	}
	if guild == "" {
		guild = "Unbekannt"
	}

	dir := *outFlag
	if dir == "" {
		dir = "joiner-report-" + time.Now().Format("20060102-150405")
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		fmt.Println("\n  " + red("Report-Ordner nicht schreibbar: "+err.Error()))
		pause()
		return
	}
	rep, err := newReporter(dir)
	if err != nil {
		fmt.Println("\n  " + red("Report-Dateien nicht schreibbar: "+err.Error()))
		pause()
		return
	}

	fmt.Println("  " + gray("Server  ") + white(guild) + gray("  #"+channel))
	fmt.Printf("  %s %s   %s %s   %s %s\n", gray("Tokens"), white(fmt.Sprint(len(tokens))), gray("parallel"), white(fmt.Sprint(*workers)), gray("pause"), white(fmt.Sprint(*delayMs)+"ms"))
	fmt.Println("  " + gray(strings.Repeat("─", 52)) + "\n")

	var stats counters
	var stop atomic.Bool
	var gap atomic.Int64
	gap.Store(int64(*delayMs))
	floor := int64(*delayMs)
	if floor < 20 {
		floor = 20
	}
	// Cloudflare throttles the invite endpoint per IP: grow the spacing on 429 and creep back on
	// success so the pool floats just under the limit instead of bouncing off it.
	grow := func() {
		next := gap.Load() * 3 / 2
		if next < 120 {
			next = 120
		}
		if next > 1500 {
			next = 1500
		}
		gap.Store(next)
	}
	ease := func() {
		cur := gap.Load()
		if cur <= floor {
			return
		}
		next := cur * 93 / 100
		if next < floor {
			next = floor
		}
		gap.Store(next)
	}
	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt)
	go func() {
		<-sig
		stop.Store(true)
		fmt.Println(clearLn + "  " + yellow("Abbruch — warte auf offene Requests …"))
	}()

	started := time.Now()
	var printMu sync.Mutex

	reportLine := func(icon string, tone color, token, name, note string) {
		printMu.Lock()
		defer printMu.Unlock()
		label := mask(token)
		if name != "" {
			label = name
		}
		fmt.Print(clearLn + "  " + tone(icon) + " " + white(pad(label, 26)) + " " + gray(note) + "\n")
	}

	statusLine := func() {
		total := len(tokens)
		doneN := atomic.LoadInt64(&stats.done)
		if doneN > int64(total) {
			doneN = int64(total)
		}
		open := atomic.LoadInt64(&stats.tries) - doneN
		pct := 0
		if total > 0 {
			pct = int(doneN) * 100 / total
		}
		counter := fmt.Sprintf("%d/%d", doneN, total)
		if open > 0 {
			counter += fmt.Sprintf(" +%d", open)
		}
		rate := 0.0
		if elapsed := time.Since(started).Seconds(); elapsed > 0.05 {
			rate = float64(doneN) / elapsed
		}
		eta := "0s"
		if rate > 0.2 {
			eta = (time.Duration(float64(total-int(doneN))/rate) * time.Second).Round(time.Second).String()
		}
		filled := pct / 4
		if filled > 25 {
			filled = 25
		}
		bar := green(strings.Repeat("█", filled)) + dim(strings.Repeat("░", 25-filled))
		printMu.Lock()
		defer printMu.Unlock()
		fmt.Printf(clearLn+"  %s %3d%%  %s  "+green("join %d")+" · "+gray("drin %d")+" · "+yellow("limit %d")+" · "+yellow("captcha %d")+" · "+red("fail %d")+" · "+yellow("%.1f/s")+" · "+gray("gap %dms")+" · "+yellow("%s")+" · ETA %s",
			bar, pct, counter, atomic.LoadInt64(&stats.joined), atomic.LoadInt64(&stats.already),
			atomic.LoadInt64(&stats.limit), atomic.LoadInt64(&stats.captcha),
			atomic.LoadInt64(&stats.failed)+atomic.LoadInt64(&stats.invalid), rate,
			gap.Load(), waitText(), eta)
	}

	go func() {
		for !stop.Load() {
			statusLine()
			time.Sleep(220 * time.Millisecond)
		}
	}()

	type job struct {
		token string
		round int
	}
	const maxRounds = 4
	var queueMu sync.Mutex
	var retryQueue []job

	requeue := func(j job) {
		queueMu.Lock()
		retryQueue = append(retryQueue, j)
		queueMu.Unlock()
	}
	drain := func() []job {
		queueMu.Lock()
		defer queueMu.Unlock()
		out := retryQueue
		retryQueue = nil
		return out
	}
	waiting := func() int {
		queueMu.Lock()
		defer queueMu.Unlock()
		return len(retryQueue)
	}

	// cooldown pauses the whole pool; Cloudflare 1015 blocks are per IP, not per token.
	cooldown := func(seconds float64) {
		if seconds < 0.5 {
			seconds = 0.5
		}
		if seconds > 60 {
			seconds = 60
		}
		closeGate(seconds)
		if seconds >= 3 {
			fmt.Print(clearLn + "  " + yellow(fmt.Sprintf("IP-/API-Limit — warte %ds, offen %d", int(seconds), waiting())) + "\n")
		}
	}

	run := func(j job) bool {
		waitGate()
		a := call(j.token, "/invites/"+invite, http.MethodPost, "{}")

		// 429 / 5xx / network: put the token back instead of blocking this worker.
		if a.status == 429 || a.status == 0 || a.status >= 500 {
			if a.status == 429 {
				grow()
			}
			if j.round+1 < maxRounds {
				requeue(job{token: j.token, round: j.round + 1})
				if a.status == 429 {
					cooldown(a.retryAfter + rand.Float64()*1.2)
				}
				return false
			}
			if a.status == 429 {
				atomic.AddInt64(&stats.ratelimit, 1)
				rep.write(j.token, "ratelimit", "", a.describe())
				reportLine("!", yellow, j.token, "", "Rate Limit")
				return true
			}
		}

		if a.status == 200 || a.status == 204 {
			ease()
		}
		// Captcha checks are often flaky on cold sessions — one calm retry saves a lot of tokens.
		if a.captcha || a.status == 400 {
			time.Sleep(time.Duration(1200+rand.Intn(800)) * time.Millisecond)
			retry := call(j.token, "/invites/"+invite, http.MethodPost, "{}")
			if retry.status == 200 || retry.status == 204 || retry.status == 429 || retry.status == 401 {
				a = retry
			} else if !retry.captcha && retry.status != 400 {
				a = retry
			}
		}

		low := strings.ToLower(a.message)
		switch {
		case a.status == 200 || a.status == 204:
			name := ""
			if !*noNames {
				name = whoami(j.token)
			}
			if len(a.body) == 0 {
				atomic.AddInt64(&stats.already, 1)
				rep.write(j.token, "already", name, "bereits Mitglied")
				reportLine("✔", gray, j.token, name, "schon drin")
			} else {
				atomic.AddInt64(&stats.joined, 1)
				rep.write(j.token, "joined", name, "beigetreten")
				reportLine("✔", green, j.token, name, "beigetreten")
			}
			if *boostFlag && guildID != "" && name != "" {
				boost(j.token, guildID, &stats, reportLine, rep)
			}
		case a.status == 401 || a.status == 403:
			atomic.AddInt64(&stats.invalid, 1)
			rep.write(j.token, "invalid", "", a.describe())
			reportLine("✖", red, j.token, "", "Token ungültig")
		case a.captcha:
			atomic.AddInt64(&stats.captcha, 1)
			rep.write(j.token, "captcha", "", "Captcha verlangt — manuell im Browser joinen")
			reportLine("⚑", yellow, j.token, "", "Captcha verlangt")
		case strings.Contains(low, "100 server") || strings.Contains(low, "100 serveurs") || strings.Contains(low, "limite de 100") || a.code == 30001:
			atomic.AddInt64(&stats.limit, 1)
			rep.write(j.token, "limit", "", a.describe())
			reportLine("◦", gray, j.token, "", "100-Server-Limit erreicht")
		default:
			atomic.AddInt64(&stats.failed, 1)
			rep.write(j.token, "failed", "", a.describe())
			reportLine("✖", red, j.token, "", a.describe())
		}
		return true
	}

	backlog := make([]job, 0, len(tokens))
	for _, token := range tokens {
		backlog = append(backlog, job{token: token})
	}

	for round := 1; round <= maxRounds && len(backlog) > 0 && !stop.Load(); round++ {
		if round > 1 {
			fmt.Print(clearLn + "  " + gray(fmt.Sprintf("Runde %d — %d offene Token", round, len(backlog))) + "\n")
			cooldown(math.Max(6, float64(gap.Load())/200))
			waitGate()
		}
		sem := make(chan struct{}, *workers)
		var wg sync.WaitGroup
		for _, j := range backlog {
			if stop.Load() {
				break
			}
			waitGate()
			sem <- struct{}{}
			wg.Add(1)
			go func(j job) {
				defer wg.Done()
				atomic.AddInt64(&stats.tries, 1)
				if run(j) {
					atomic.AddInt64(&stats.done, 1)
				}
				<-sem
			}(j)
			if g := gap.Load(); g > 0 {
				time.Sleep(time.Duration(g) * time.Millisecond)
			}
		}
		wg.Wait()
		backlog = drain()
	}

	stop.Store(true)
	time.Sleep(260 * time.Millisecond)
	rep.close()

	statusLine()
	fmt.Print("\n\n")
	fmt.Println("  " + gray(strings.Repeat("─", 52)))
	fmt.Printf("  %s  %s · %s · %s\n",
		bold("Fertig"),
		green(fmt.Sprintf("joined %d", stats.joined)),
		gray(fmt.Sprintf("schon drin %d", stats.already)),
		red(fmt.Sprintf("fail %d", stats.failed+stats.invalid)))
	if stats.limit > 0 || stats.captcha > 0 || stats.ratelimit > 0 {
		fmt.Println("  " + yellow(fmt.Sprintf("limit %d · captcha %d · ratelimit %d", stats.limit, stats.captcha, stats.ratelimit)))
	}
	if stats.boosted > 0 {
		fmt.Println("  " + yellow(fmt.Sprintf("boosts %d", stats.boosted)))
	}
	fmt.Println("  " + gray("Reports: ") + dim(dir))
	fmt.Println("  " + dim("joined.txt · failed.txt · retry.txt · limit.txt · report.csv"))
	fmt.Println()
	pause()
}

func boost(token, guildID string, stats *counters, line func(icon string, tone color, token, name, note string), rep *reporter) {
	slots, err := fetchSlots(token)
	if err != nil {
		return
	}
	for _, slot := range slots {
		if slot["premium_guild_subscription"] != nil {
			continue
		}
		id, _ := slot["id"].(string)
		if id == "" {
			continue
		}
		body := fmt.Sprintf(`{"user_premium_guild_subscription_slot_ids":["%s"]}`, id)
		req, err := http.NewRequest(http.MethodPut, apiBase+"/guilds/"+guildID+"/premium/subscriptions", strings.NewReader(body))
		if err != nil {
			return
		}
		for k, v := range headers(token) {
			req.Header.Set(k, v)
		}
		res, err := client.Do(req)
		if err != nil {
			return
		}
		io.Copy(io.Discard, res.Body)
		res.Body.Close()
		if res.StatusCode == 200 || res.StatusCode == 204 {
			atomic.AddInt64(&stats.boosted, 1)
			rep.write(token, "boost", whoami(token), "geboostet")
			line("★", yellow, token, "", "geboostet")
		}
		return
	}
}

func fetchSlots(token string) ([]map[string]any, error) {
	req, err := http.NewRequest(http.MethodGet, apiBase+"/users/@me/guilds/premium/subscription-slots", nil)
	if err != nil {
		return nil, err
	}
	for k, v := range headers(token) {
		req.Header.Set(k, v)
	}
	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	var out []map[string]any
	err = json.NewDecoder(res.Body).Decode(&out)
	return out, err
}

func newReporter(dir string) (*reporter, error) {
	join, err := os.Create(filepath.Join(dir, "joined.txt"))
	if err != nil {
		return nil, err
	}
	fail, err := os.Create(filepath.Join(dir, "failed.txt"))
	if err != nil {
		return nil, err
	}
	retry, err := os.Create(filepath.Join(dir, "retry.txt"))
	if err != nil {
		return nil, err
	}
	limit, err := os.Create(filepath.Join(dir, "limit.txt"))
	if err != nil {
		return nil, err
	}
	csv, err := os.Create(filepath.Join(dir, "report.csv"))
	if err != nil {
		return nil, err
	}
	r := &reporter{
		join:  bufio.NewWriter(join),
		fail:  bufio.NewWriter(fail),
		retry: bufio.NewWriter(retry),
		limit: bufio.NewWriter(limit),
		csv:   bufio.NewWriter(csv),
	}
	r.csv.WriteString("\ufefftoken;status;account;grund\r\n")
	return r, nil
}

func (r *reporter) write(token, status, name, reason string) {
	r.mu.Lock()
	defer r.mu.Unlock()
	switch status {
	case "joined", "already", "boost":
		fmt.Fprintf(r.join, "%s|%s|%s\n", token, status, name)
	case "captcha", "ratelimit":
		fmt.Fprintln(r.retry, token)
	case "limit":
		fmt.Fprintln(r.limit, token)
	default:
		fmt.Fprintln(r.fail, token)
	}
	fmt.Fprintf(r.csv, "%s;%s;%s;%s\r\n", token, status, name, reason)
}

func (r *reporter) close() {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.join.Flush()
	r.fail.Flush()
	r.retry.Flush()
	r.limit.Flush()
	r.csv.Flush()
}

func pad(s string, n int) string {
	if len(s) >= n {
		return s
	}
	return s + strings.Repeat(" ", n-len(s))
}

func pause() {
	fmt.Print("  " + dim("Enter zum Schließen …"))
	bufio.NewReader(os.Stdin).ReadString('\n')
}
