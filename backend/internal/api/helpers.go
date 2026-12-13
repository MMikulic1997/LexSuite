package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// ── JSON responses ────────────────────────────────────────────────────────────

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

// serverErr logs the real error and returns a generic 500.
func serverErr(w http.ResponseWriter, err error) {
	log.Printf("ERROR: %v", err)
	writeErr(w, http.StatusInternalServerError, "Greška na serveru.")
}

var ok = map[string]bool{"ok": true}

// ── Request bodies ────────────────────────────────────────────────────────────

// body is a decoded JSON object whose fields keep their raw form, so handlers
// can mirror the Node backend's JS semantics (`!== undefined`, truthiness).
type body map[string]json.RawMessage

func readBody(r *http.Request) body {
	b := body{}
	if r.Body == nil {
		return b
	}
	dec := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 10<<20))
	_ = dec.Decode(&b) // like express.json(): invalid/missing body => {}
	return b
}

// has reports whether the field is present and not null (JS: `!== undefined`,
// treating null as absent since every such column is NOT NULL).
func (b body) has(k string) bool {
	v, ok := b[k]
	return ok && !bytes.Equal(bytes.TrimSpace(v), []byte("null"))
}

// isNull reports whether the field is explicitly null.
func (b body) isNull(k string) bool {
	v, ok := b[k]
	return ok && bytes.Equal(bytes.TrimSpace(v), []byte("null"))
}

// str returns the field as a string ("" when absent, null or not a string;
// numbers are stringified like JS would).
func (b body) str(k string) string {
	v, ok := b[k]
	if !ok {
		return ""
	}
	var s string
	if json.Unmarshal(v, &s) == nil {
		return s
	}
	var n json.Number
	if json.Unmarshal(v, &n) == nil {
		return n.String()
	}
	return ""
}

// strOr returns the field if present, otherwise def.
func (b body) strOr(k, def string) string {
	if b.has(k) {
		return b.str(k)
	}
	return def
}

// truthy mirrors JS truthiness for a JSON value.
func (b body) truthy(k string) bool {
	v, ok := b[k]
	if !ok {
		return false
	}
	var x any
	if json.Unmarshal(v, &x) != nil {
		return false
	}
	switch t := x.(type) {
	case nil:
		return false
	case bool:
		return t
	case float64:
		return t != 0
	case string:
		return t != ""
	default:
		return true // objects, arrays
	}
}

// boolOr returns truthiness of the field if present, otherwise def.
func (b body) boolOr(k string, def bool) bool {
	if b.has(k) {
		return b.truthy(k)
	}
	return def
}

// number mirrors JS Number(x) for numbers and numeric strings.
func (b body) number(k string) (float64, bool) {
	v, ok := b[k]
	if !ok {
		return 0, false
	}
	var f float64
	if json.Unmarshal(v, &f) == nil {
		return f, true
	}
	var s string
	if json.Unmarshal(v, &s) == nil {
		s = strings.TrimSpace(s)
		if s == "" {
			return 0, true // Number("") === 0
		}
		if f, err := strconv.ParseFloat(s, 64); err == nil {
			return f, true
		}
	}
	if string(bytes.TrimSpace(v)) == "true" {
		return 1, true
	}
	if string(bytes.TrimSpace(v)) == "false" {
		return 0, true
	}
	return 0, false
}

// obj returns a nested object field.
func (b body) obj(k string) body {
	out := body{}
	if v, ok := b[k]; ok {
		_ = json.Unmarshal(v, &out)
	}
	return out
}

func (b body) isBool(k string) (bool, bool) {
	var v bool
	raw, ok := b[k]
	if !ok {
		return false, false
	}
	if err := json.Unmarshal(raw, &v); err != nil {
		return false, false
	}
	return v, true
}

// orDefault mirrors JS `s || def`.
func orDefault(s, def string) string {
	if s == "" {
		return def
	}
	return s
}

// ── Time ──────────────────────────────────────────────────────────────────────

// isoTime formats like JS Date.prototype.toISOString().
func isoTime(t time.Time) string {
	return t.UTC().Format("2006-01-02T15:04:05.000Z")
}

func nowMs() time.Time {
	return time.Now().UTC().Truncate(time.Millisecond)
}

var errNotFound = errors.New("not found")
