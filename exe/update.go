package main

// One-click updates from the public GitHub repo's Releases page.
//
// The advisor asks GitHub for the latest release. If it's newer, the page offers an Update
// button. Clicking it downloads the release zip, checks its SHA-256 against the one GitHub
// lists for the file, and puts the new exe in place of this one under the same name
// ("Spire Run Advisor.exe", so shortcuts keep working). Windows lets a running exe be renamed
// but not overwritten, so this one steps aside as "….old.exe" first. The new copy then starts,
// asks this one to close, and deletes the .old file. Settings and the co-op link live in
// %AppData%, so nothing is lost.

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

const updateRepo = "fnooah/spire-run-advisor"

var upd = struct {
	sync.Mutex
	checked time.Time
	latest  string
	zipURL  string
	zipName string
	sha     string
	notes   string
	err     string
	busy    bool
	state   string // "", "downloading", "starting", "error"
}{}

var reVer = regexp.MustCompile(`(\d+)\.(\d+)`)
var reSHA = regexp.MustCompile(`(?i)sha-?256:?\s*([0-9a-f]{64})`)

func verParts(v string) (int, int) {
	m := reVer.FindStringSubmatch(v)
	if m == nil {
		return 0, 0
	}
	a, _ := strconv.Atoi(m[1])
	b, _ := strconv.Atoi(m[2])
	return a, b
}
func newerVer(a, b string) bool { // is a newer than b?
	a1, a2 := verParts(a)
	b1, b2 := verParts(b)
	return a1 > b1 || (a1 == b1 && a2 > b2)
}

func updateAPI() string {
	if u := os.Getenv("ADVISOR_UPDATE_API"); u != "" {
		return u
	}
	return "https://api.github.com/repos/" + updateRepo + "/releases/latest"
}

// Only files from this repo's releases are downloaded.
func allowedAsset(u string) bool {
	if os.Getenv("ADVISOR_UPDATE_API") != "" {
		return true // tests
	}
	return strings.HasPrefix(u, "https://github.com/"+updateRepo+"/releases/download/")
}

func checkUpdate(force bool) {
	upd.Lock()
	if !force && time.Since(upd.checked) < 3*time.Hour && upd.err == "" && !upd.checked.IsZero() {
		upd.Unlock()
		return
	}
	upd.Unlock()
	req, _ := http.NewRequest("GET", updateAPI(), nil)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "SpireRunAdvisor/"+version)
	resp, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)
	var rel struct {
		Tag    string `json:"tag_name"`
		Body   string `json:"body"`
		Assets []struct {
			Name   string `json:"name"`
			URL    string `json:"browser_download_url"`
			Digest string `json:"digest"`
		} `json:"assets"`
	}
	msg := ""
	if err != nil {
		msg = "Couldn't reach GitHub to check for updates."
	} else {
		defer resp.Body.Close()
		if resp.StatusCode == 404 {
			msg = "No releases found (is the GitHub repo public?)."
		} else if resp.StatusCode != 200 {
			msg = "GitHub answered " + resp.Status + " when checking for updates."
		} else if json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&rel) != nil {
			msg = "Couldn't read GitHub's answer."
		}
	}
	upd.Lock()
	defer upd.Unlock()
	upd.checked, upd.err = time.Now(), msg
	if msg != "" {
		return
	}
	upd.latest, upd.notes, upd.zipURL, upd.zipName, upd.sha = strings.TrimPrefix(rel.Tag, "v"), rel.Body, "", "", ""
	for _, a := range rel.Assets {
		// GitHub swaps the spaces in a file name for dots ("Spire.Run.Advisor.v1.14.zip")
		norm := strings.ToLower(strings.NewReplacer(".", " ", "_", " ", "-", " ").Replace(a.Name))
		if strings.HasSuffix(strings.ToLower(a.Name), ".zip") && strings.Contains(norm, "spire run advisor") {
			upd.zipURL, upd.zipName = a.URL, a.Name
			if strings.HasPrefix(a.Digest, "sha256:") {
				upd.sha = strings.ToLower(strings.TrimPrefix(a.Digest, "sha256:"))
			}
		}
	}
	if upd.sha == "" { // older releases: the push script writes it into the notes
		if m := reSHA.FindStringSubmatch(rel.Body); m != nil {
			upd.sha = strings.ToLower(m[1])
		}
	}
}

// GET /api/update?force=1
func handleUpdateStatus(w http.ResponseWriter, r *http.Request) {
	checkUpdate(r.URL.Query().Get("force") == "1")
	upd.Lock()
	defer upd.Unlock()
	writeJSON(w, 200, map[string]any{"current": version, "latest": upd.latest, "newer": upd.latest != "" && newerVer(upd.latest, version) && upd.zipURL != "",
		"err": upd.err, "state": upd.state, "canVerify": upd.sha != ""})
}

// POST /api/update: download, check, unpack, start the new copy.
func handleUpdateRun(w http.ResponseWriter, r *http.Request) {
	upd.Lock()
	if upd.busy {
		upd.Unlock()
		fail(w, 409, "busy", "Already updating.")
		return
	}
	latest, zurl, sha := upd.latest, upd.zipURL, upd.sha
	if latest == "" || !newerVer(latest, version) || zurl == "" {
		upd.Unlock()
		fail(w, 400, "invalid_request", "There's no newer version to install.")
		return
	}
	if sha == "" {
		upd.Unlock()
		fail(w, 400, "invalid_request", "GitHub didn't list a checksum for this release, so it can't be checked. Download it from the Releases page instead.")
		return
	}
	upd.busy, upd.state = true, "downloading"
	upd.Unlock()
	newExe, err := installUpdate(latest, zurl, sha)
	upd.Lock()
	upd.busy = false
	if err != nil {
		upd.state, upd.err = "error", err.Error()
		upd.Unlock()
		fail(w, 500, "upstream_error", "Update failed: "+err.Error()+" You're still on v"+version+".")
		return
	}
	upd.state = "starting"
	upd.Unlock()
	writeJSON(w, 200, map[string]any{"ok": true, "version": latest, "exe": filepath.Base(newExe)})
	go func() {
		time.Sleep(600 * time.Millisecond)
		if err := startDetached(newExe); err != nil {
			upd.Lock()
			upd.state, upd.err = "error", "Couldn't start the new version: "+err.Error()
			upd.Unlock()
		}
	}()
}

func installUpdate(latest, zurl, sha string) (string, error) {
	if !allowedAsset(zurl) {
		return "", errors.New("the download isn't from the advisor's GitHub releases")
	}
	resp, err := (&http.Client{Timeout: 3 * time.Minute}).Get(zurl)
	if err != nil {
		return "", errors.New("couldn't download it (" + err.Error() + ").")
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return "", errors.New("the download answered " + resp.Status + ".")
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 80<<20))
	if err != nil {
		return "", errors.New("the download was cut off.")
	}
	sum := sha256.Sum256(data)
	if hex.EncodeToString(sum[:]) != sha {
		return "", errors.New("the download didn't match its checksum, so it wasn't installed.")
	}
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return "", errors.New("the zip is damaged.")
	}
	self, err := os.Executable()
	if err != nil {
		return "", err
	}
	dir := filepath.Dir(self)
	target := filepath.Join(dir, "Spire Run Advisor.exe")
	var exeData []byte
	extras := map[string][]byte{}
	for _, f := range zr.File {
		base := filepath.Base(f.Name)
		low := strings.ToLower(base)
		if f.FileInfo().IsDir() || strings.Contains(base, "..") {
			continue
		}
		isExe := strings.HasSuffix(low, ".exe") && strings.HasPrefix(base, "Spire Run Advisor")
		if !isExe && low != "readme.txt" && low != "setup-with-claude-code.md" {
			continue
		}
		rc, err := f.Open()
		if err != nil {
			return "", err
		}
		b, err := io.ReadAll(io.LimitReader(rc, 80<<20))
		rc.Close()
		if err != nil {
			return "", err
		}
		if isExe {
			exeData = b
		} else {
			extras[base] = b
		}
	}
	if exeData == nil {
		return "", errors.New("the zip had no exe in it.")
	}
	part := target + ".part"
	if err := os.WriteFile(part, exeData, 0o755); err != nil {
		return "", errors.New("couldn't write to the advisor's folder (" + err.Error() + ").")
	}
	if strings.EqualFold(self, target) { // step aside: a running exe can be renamed, not replaced
		old := strings.TrimSuffix(target, ".exe") + ".old.exe"
		_ = os.Remove(old)
		if err := os.Rename(self, old); err != nil {
			_ = os.Remove(part)
			return "", errors.New("couldn't move the old version aside (" + err.Error() + ").")
		}
		if err := os.Rename(part, target); err != nil {
			_ = os.Rename(old, self) // put it back
			_ = os.Remove(part)
			return "", err
		}
	} else {
		_ = os.Remove(target)
		if err := os.Rename(part, target); err != nil {
			return "", err
		}
	}
	for name, b := range extras {
		_ = os.WriteFile(filepath.Join(dir, name), b, 0o644)
	}
	newExe := target
	return newExe, nil
}

// After an update: remove older "Spire Run Advisor vX.exe" files next to this one.
func cleanOldExes() {
	self, err := os.Executable()
	if err != nil {
		return
	}
	dir := filepath.Dir(self)
	matches, _ := filepath.Glob(filepath.Join(dir, "Spire Run Advisor v*.exe"))
	matches = append(matches, filepath.Join(dir, "Spire Run Advisor.old.exe"))
	for i := 0; i < 20; i++ { // the old copy may still be closing
		left := 0
		for _, m := range matches {
			if strings.EqualFold(m, self) {
				continue
			}
			if !strings.HasSuffix(m, ".old.exe") && !newerVer(version, filepath.Base(m)) {
				continue
			}
			if _, err := os.Stat(m); err != nil {
				continue
			}
			if os.Remove(m) != nil {
				left++
			}
		}
		if left == 0 {
			return
		}
		time.Sleep(time.Second)
	}
	fmt.Println("Couldn't remove the old version's exe; you can delete it yourself.")
}
