// Command sqlite2pg converts the legacy LexSuite SQLite database into a
// PostgreSQL SQL dump that can be imported with psql:
//
//	sqlite2pg -o lexsuite.sql /path/to/lexsuite.db
//	psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lexsuite.sql
//
// The dump contains the schema (unless -data-only) plus all data, wrapped in
// a single transaction. Import into an empty database.
package main

import (
	"database/sql"
	"flag"
	"fmt"
	"io"
	"log"
	"math"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	_ "modernc.org/sqlite"

	"lexsuite/internal/db"
)

type kind int

const (
	kText     kind = iota // TEXT NOT NULL
	kTextNull             // TEXT, nullable
	kBool
	kInt
	kFloat
	kTime
)

type column struct {
	name string
	kind kind
}

type table struct {
	name string
	cols []column
}

func cols(spec string) []column {
	var out []column
	for _, f := range strings.Fields(spec) {
		name, k, _ := strings.Cut(f, ":")
		c := column{name: name}
		switch k {
		case "", "text":
			c.kind = kText
		case "textnull":
			c.kind = kTextNull
		case "bool":
			c.kind = kBool
		case "int":
			c.kind = kInt
		case "float":
			c.kind = kFloat
		case "time":
			c.kind = kTime
		default:
			panic(k)
		}
		out = append(out, c)
	}
	return out
}

// Insert order respects foreign keys.
var tables = []table{
	{"counters", cols("key value:int")},
	{"users", cols("id office_id name email password_hash role is_active:bool is_owner:bool created_at:time")},
	{"klijenti", cols("id office_id naziv oib tip email telefon adresa biljeske created_at:time")},
	{"predmeti", cols(`id office_id oznaka vrsta naziv_predmeta stranka_ime stranka_oib stranka_uloga
		protustranka_ime protustranka_oib poslovni_broj vps klijent_id:textnull sud sudac opis uloga_klijenta
		strana_umjesaca status datum_otvaranja:time`)},
	{"rokovi", cols(`id predmet_id naziv datum napomena dovrseno:bool tip_pristupa vrsta_roka vrijeme lokacija
		sudac_roka dvorana zaduzena_osoba`)},
	{"dokumenti", cols("id predmet_id naziv vrsta opis datum_dodavanja:time putanja velicina:int mime_tip")},
	{"tijek", cols("id predmet_id datum tekst created_at:time")},
	{"zadaci", cols(`id predmet_id naziv opis rok zaduzena_osoba prioritet status procesni_rok:bool
		created_at:time`)},
	{"troskovnik_stavke", cols("id predmet_id opis datum iznos:float pdv:bool napomena created_at:time")},
}

var childTables = map[string]bool{"rokovi": true, "dokumenti": true, "tijek": true, "zadaci": true, "troskovnik_stavke": true}

func main() {
	out := flag.String("o", "", "output file (default stdout)")
	dataOnly := flag.Bool("data-only", false, "omit CREATE TABLE statements")
	flag.Usage = func() {
		fmt.Fprintf(os.Stderr, "usage: sqlite2pg [-o dump.sql] [-data-only] lexsuite.db\n")
		flag.PrintDefaults()
	}
	flag.Parse()
	if flag.NArg() != 1 {
		flag.Usage()
		os.Exit(2)
	}
	log.SetFlags(0)
	log.SetPrefix("sqlite2pg: ")

	src := flag.Arg(0)
	if _, err := os.Stat(src); err != nil {
		log.Fatal(err)
	}
	abs, _ := filepath.Abs(src)
	conn, err := sql.Open("sqlite", "file:"+(&url.URL{Path: abs}).EscapedPath()+"?mode=ro&_pragma=busy_timeout(5000)")
	if err != nil {
		log.Fatal(err)
	}
	defer conn.Close()

	var w io.Writer = os.Stdout
	if *out != "" {
		f, err := os.Create(*out)
		if err != nil {
			log.Fatal(err)
		}
		defer f.Close()
		w = f
	}
	if err := dump(conn, w, !*dataOnly); err != nil {
		if *out != "" {
			os.Remove(*out)
		}
		log.Fatal(err)
	}
}

func dump(conn *sql.DB, w io.Writer, withSchema bool) error {
	// Read everything inside one read transaction for a consistent snapshot.
	tx, err := conn.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	present, err := existingTables(tx)
	if err != nil {
		return err
	}
	if !present["predmeti"] || !present["users"] {
		return fmt.Errorf("this does not look like a LexSuite database (no users/predmeti tables)")
	}

	if err := checkUniqueEmails(tx); err != nil {
		return err
	}
	klijentIDs, err := ids(tx, "klijenti", present)
	if err != nil {
		return err
	}
	predmetIDs, err := ids(tx, "predmeti", present)
	if err != nil {
		return err
	}

	fmt.Fprintf(w, "-- LexSuite PostgreSQL dump, converted from SQLite on %s\n", time.Now().UTC().Format(time.RFC3339))
	fmt.Fprintln(w, "-- Import into an EMPTY database:  psql \"$DATABASE_URL\" -v ON_ERROR_STOP=1 -f <this file>")
	fmt.Fprintln(w)
	fmt.Fprintln(w, "SET client_encoding = 'UTF8';")
	fmt.Fprintln(w, "SET standard_conforming_strings = on;")
	fmt.Fprintln(w, "BEGIN;")
	fmt.Fprintln(w)
	if withSchema {
		fmt.Fprintln(w, db.Schema)
	}

	for _, t := range tables {
		if !present[t.name] {
			log.Printf("%s: table missing in SQLite, skipped", t.name)
			continue
		}
		n, err := dumpTable(tx, w, t, klijentIDs, predmetIDs)
		if err != nil {
			return fmt.Errorf("%s: %w", t.name, err)
		}
		log.Printf("%-18s %d rows", t.name, n)
	}

	fmt.Fprintln(w, "COMMIT;")
	return nil
}

func existingTables(tx *sql.Tx) (map[string]bool, error) {
	rows, err := tx.Query("SELECT name FROM sqlite_master WHERE type = 'table'")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	m := map[string]bool{}
	for rows.Next() {
		var n string
		if err := rows.Scan(&n); err != nil {
			return nil, err
		}
		m[n] = true
	}
	return m, rows.Err()
}

func sourceColumns(tx *sql.Tx, name string) (map[string]bool, error) {
	rows, err := tx.Query(fmt.Sprintf("PRAGMA table_info(%q)", name))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	m := map[string]bool{}
	for rows.Next() {
		var cid, notnull, pk int
		var cname, ctype string
		var dflt sql.NullString
		if err := rows.Scan(&cid, &cname, &ctype, &notnull, &dflt, &pk); err != nil {
			return nil, err
		}
		m[cname] = true
	}
	return m, rows.Err()
}

func ids(tx *sql.Tx, name string, present map[string]bool) (map[string]bool, error) {
	m := map[string]bool{}
	if !present[name] {
		return m, nil
	}
	rows, err := tx.Query(fmt.Sprintf("SELECT id FROM %q", name))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		m[id] = true
	}
	return m, rows.Err()
}

func checkUniqueEmails(tx *sql.Tx) error {
	rows, err := tx.Query("SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1")
	if err != nil {
		return err
	}
	defer rows.Close()
	var dups []string
	for rows.Next() {
		var e string
		var n int
		if err := rows.Scan(&e, &n); err != nil {
			return err
		}
		dups = append(dups, fmt.Sprintf("%s (%dx)", e, n))
	}
	if len(dups) > 0 {
		return fmt.Errorf("users.email must be unique in PostgreSQL, duplicates found: %s — fix them in SQLite first",
			strings.Join(dups, ", "))
	}
	return rows.Err()
}

func dumpTable(tx *sql.Tx, w io.Writer, t table, klijentIDs, predmetIDs map[string]bool) (int, error) {
	srcCols, err := sourceColumns(tx, t.name)
	if err != nil {
		return 0, err
	}
	var use []column
	for _, c := range t.cols {
		if srcCols[c.name] {
			use = append(use, c)
		} else {
			log.Printf("%s.%s: column missing in SQLite, PostgreSQL default used", t.name, c.name)
		}
	}
	names := make([]string, len(use))
	for i, c := range use {
		names[i] = c.name
	}
	order := "rowid"
	if t.name == "counters" {
		order = "key"
	}
	rows, err := tx.Query(fmt.Sprintf("SELECT %s FROM %q ORDER BY %s", strings.Join(quoteAll(names), ", "), t.name, order))
	if err != nil {
		return 0, err
	}
	defer rows.Close()

	n := 0
	vals := make([]any, len(use))
	ptrs := make([]any, len(use))
	for i := range vals {
		ptrs[i] = &vals[i]
	}
	for rows.Next() {
		if err := rows.Scan(ptrs...); err != nil {
			return n, err
		}
		lits := make([]string, len(use))
		skip := false
		var rowID string
		for i, c := range use {
			if c.name == "id" {
				rowID = asString(vals[i])
			}
			switch {
			case c.name == "predmet_id" && childTables[t.name] && !predmetIDs[asString(vals[i])]:
				log.Printf("WARNING %s %s: references missing predmet %q, row skipped", t.name, rowID, asString(vals[i]))
				skip = true
			case c.name == "klijent_id" && vals[i] != nil && !klijentIDs[asString(vals[i])]:
				if asString(vals[i]) != "" {
					log.Printf("WARNING predmeti %s: references missing klijent %q, set to NULL", rowID, asString(vals[i]))
				}
				vals[i] = nil
			case c.name == "putanja" && t.name == "dokumenti":
				vals[i] = relUploadPath(asString(vals[i]))
			}
			lit, err := literal(c, vals[i])
			if err != nil {
				return n, fmt.Errorf("row %s, column %s: %w", rowID, c.name, err)
			}
			lits[i] = lit
		}
		if skip {
			continue
		}
		fmt.Fprintf(w, "INSERT INTO %s (%s) VALUES (%s);\n", t.name, strings.Join(names, ", "), strings.Join(lits, ", "))
		n++
	}
	if err := rows.Err(); err != nil {
		return n, err
	}
	if n > 0 {
		fmt.Fprintln(w)
	}
	return n, nil
}

func quoteAll(ss []string) []string {
	out := make([]string, len(ss))
	for i, s := range ss {
		out[i] = strconv.Quote(s)
	}
	return out
}

// relUploadPath turns the Node backend's absolute upload path
// (/app/uploads/<predmetId>/<file>) into one relative to UPLOADS_DIR.
func relUploadPath(p string) string {
	if p == "" || !strings.HasPrefix(filepath.ToSlash(p), "/") {
		return p
	}
	parts := strings.Split(strings.Trim(filepath.ToSlash(p), "/"), "/")
	if len(parts) < 2 {
		return p
	}
	return strings.Join(parts[len(parts)-2:], "/")
}

func asString(v any) string {
	switch t := v.(type) {
	case nil:
		return ""
	case string:
		return t
	case []byte:
		return string(t)
	case int64:
		return strconv.FormatInt(t, 10)
	case float64:
		return strconv.FormatFloat(t, 'f', -1, 64)
	case bool:
		if t {
			return "1"
		}
		return "0"
	case time.Time:
		return t.UTC().Format("2006-01-02T15:04:05.000Z")
	default:
		return fmt.Sprint(t)
	}
}

func quote(s string) string {
	s = strings.ReplaceAll(s, "\x00", "") // PostgreSQL text cannot hold NUL
	return "'" + strings.ReplaceAll(s, "'", "''") + "'"
}

var timeLayouts = []string{
	time.RFC3339Nano,
	"2006-01-02T15:04:05.999999999",
	"2006-01-02 15:04:05.999999999Z07:00",
	"2006-01-02 15:04:05.999999999",
	time.DateOnly,
}

func literal(c column, v any) (string, error) {
	if v == nil {
		if c.kind == kTextNull {
			return "NULL", nil
		}
		return "DEFAULT", nil
	}
	switch c.kind {
	case kText, kTextNull:
		return quote(asString(v)), nil
	case kBool:
		switch asString(v) {
		case "0", "", "false", "FALSE":
			return "FALSE", nil
		default:
			return "TRUE", nil
		}
	case kInt:
		s := asString(v)
		if f, err := strconv.ParseFloat(s, 64); err == nil {
			return strconv.FormatInt(int64(math.Round(f)), 10), nil
		}
		return "", fmt.Errorf("not an integer: %q", s)
	case kFloat:
		s := asString(v)
		f, err := strconv.ParseFloat(s, 64)
		if err != nil || math.IsNaN(f) || math.IsInf(f, 0) {
			return "", fmt.Errorf("not a number: %q", s)
		}
		return strconv.FormatFloat(f, 'g', -1, 64), nil
	case kTime:
		if t, ok := v.(time.Time); ok {
			return quote(t.UTC().Format("2006-01-02T15:04:05.000Z")), nil
		}
		s := strings.TrimSpace(asString(v))
		if s == "" {
			return "DEFAULT", nil
		}
		for _, l := range timeLayouts {
			if t, err := time.Parse(l, s); err == nil {
				return quote(t.UTC().Format("2006-01-02T15:04:05.000Z")), nil
			}
		}
		return "", fmt.Errorf("unparseable timestamp: %q", s)
	}
	return "", fmt.Errorf("unknown column kind")
}
