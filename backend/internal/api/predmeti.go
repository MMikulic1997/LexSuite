package api

import (
	"context"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// ── Types (JSON shapes match shared/types.ts) ─────────────────────────────────

type Stranka struct {
	Ime   string `json:"ime"`
	Oib   string `json:"oib"`
	Uloga string `json:"uloga,omitempty"`
}

type Ref struct {
	ID    string `json:"id"`
	Naziv string `json:"naziv"`
}

type Predmet struct {
	ID             string  `json:"id"`
	Oznaka         string  `json:"oznaka"`
	Vrsta          string  `json:"vrsta"`
	NazivPredmeta  string  `json:"nazivPredmeta"`
	Stranka        Stranka `json:"stranka"`
	Protustranka   Stranka `json:"protustranka"`
	StranaUmjesaca string  `json:"stranaUmjesaca"`
	PoslovniBroj   string  `json:"poslovniBroj"`
	Vps            string  `json:"vps"`
	KlijentID      *string `json:"klijentId"`
	UlogaKlijenta  string  `json:"ulogaKlijenta"`
	Sud            string  `json:"sud"`
	Sudac          string  `json:"sudac"`
	Opis           string  `json:"opis"`
	Status         string  `json:"status"`
	DatumOtvaranja string  `json:"datumOtvaranja"`
	Klijent        *Ref    `json:"klijent,omitempty"`
}

type PredmetFull struct {
	Predmet
	Rokovi           []Rok               `json:"rokovi"`
	Dokumenti        []Dokument          `json:"dokumenti"`
	Tijek            []TijekUnos         `json:"tijek"`
	Zadaci           []Zadatak           `json:"zadaci"`
	TroskovnikStavke []StavkaTroskovnika `json:"troskovnikStavke"`
}

const predmetCols = `p.id, p.oznaka, p.vrsta, p.naziv_predmeta, p.stranka_ime, p.stranka_oib, p.stranka_uloga,
	p.protustranka_ime, p.protustranka_oib, p.strana_umjesaca, p.poslovni_broj, p.vps, p.klijent_id,
	p.uloga_klijenta, p.sud, p.sudac, p.opis, p.status, p.datum_otvaranja`

func scanPredmet(row scanner, extra ...any) (Predmet, error) {
	var p Predmet
	var opened time.Time
	dest := []any{&p.ID, &p.Oznaka, &p.Vrsta, &p.NazivPredmeta, &p.Stranka.Ime, &p.Stranka.Oib, &p.Stranka.Uloga,
		&p.Protustranka.Ime, &p.Protustranka.Oib, &p.StranaUmjesaca, &p.PoslovniBroj, &p.Vps, &p.KlijentID,
		&p.UlogaKlijenta, &p.Sud, &p.Sudac, &p.Opis, &p.Status, &opened}
	if err := row.Scan(append(dest, extra...)...); err != nil {
		return p, err
	}
	p.Stranka.Uloga = orDefault(p.Stranka.Uloga, "Tužitelj")
	p.StranaUmjesaca = orDefault(p.StranaUmjesaca, "tuzitelj")
	p.UlogaKlijenta = orDefault(p.UlogaKlijenta, "Tužitelj")
	if p.KlijentID != nil && *p.KlijentID == "" {
		p.KlijentID = nil
	}
	p.DatumOtvaranja = isoTime(opened)
	return p, nil
}

// collect runs a query and maps every row with scan.
func collect[T any](ctx context.Context, s *Server, scan func(scanner) (T, error), q string, args ...any) ([]T, error) {
	rows, err := s.db.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []T{}
	for rows.Next() {
		v, err := scan(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, rows.Err()
}

func (s *Server) predmetFull(ctx context.Context, id string) (*PredmetFull, error) {
	var kNaziv *string
	p, err := scanPredmet(s.db.QueryRow(ctx,
		"SELECT "+predmetCols+", k.naziv FROM predmeti p LEFT JOIN klijenti k ON k.id = p.klijent_id WHERE p.id = $1", id), &kNaziv)
	if err != nil {
		return nil, err
	}
	if p.KlijentID != nil && kNaziv != nil {
		p.Klijent = &Ref{ID: *p.KlijentID, Naziv: *kNaziv}
	}
	f := &PredmetFull{Predmet: p}
	if f.Rokovi, err = collect(ctx, s, scanRok, "SELECT "+rokCols+" FROM rokovi WHERE predmet_id = $1 ORDER BY datum", id); err != nil {
		return nil, err
	}
	if f.Dokumenti, err = collect(ctx, s, scanDokument, "SELECT "+dokCols+" FROM dokumenti WHERE predmet_id = $1 ORDER BY datum_dodavanja", id); err != nil {
		return nil, err
	}
	if f.Tijek, err = collect(ctx, s, scanTijek, "SELECT id, datum, tekst, created_at FROM tijek WHERE predmet_id = $1 ORDER BY datum, created_at", id); err != nil {
		return nil, err
	}
	if f.Zadaci, err = collect(ctx, s, scanZadatak, "SELECT "+zadatakCols+" FROM zadaci WHERE predmet_id = $1 ORDER BY created_at", id); err != nil {
		return nil, err
	}
	if f.TroskovnikStavke, err = collect(ctx, s, scanStavka, "SELECT "+stavkaCols+" FROM troskovnik_stavke WHERE predmet_id = $1 ORDER BY datum, created_at", id); err != nil {
		return nil, err
	}
	return f, nil
}

func (s *Server) writePredmetFull(w http.ResponseWriter, r *http.Request, status int, id string) {
	p, err := s.predmetFull(r.Context(), id)
	if isNoRows(err) {
		writeErr(w, 404, "Predmet nije pronađen")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, status, p)
}

// checkKlijent rejects a klijentId that is not a client of the caller's office.
func (s *Server) checkKlijent(w http.ResponseWriter, r *http.Request, id *string) bool {
	if id == nil {
		return true
	}
	found, err := s.exists(r.Context(), "SELECT 1 FROM klijenti WHERE id = $1 AND office_id = $2", *id, user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return false
	}
	if !found {
		writeErr(w, 400, "Klijent nije pronađen")
		return false
	}
	return true
}

// ── Handlers ──────────────────────────────────────────────────────────────────

func (s *Server) listPredmeti(w http.ResponseWriter, r *http.Request) {
	out, err := collect(r.Context(), s, func(row scanner) (Predmet, error) {
		var kNaziv *string
		p, err := scanPredmet(row, &kNaziv)
		if err == nil && kNaziv != nil && *kNaziv != "" && p.KlijentID != nil {
			p.Klijent = &Ref{ID: *p.KlijentID, Naziv: *kNaziv}
		}
		return p, err
	}, "SELECT "+predmetCols+", k.naziv FROM predmeti p LEFT JOIN klijenti k ON k.id = p.klijent_id WHERE p.office_id = $1 ORDER BY p.datum_otvaranja DESC",
		user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) getPredmet(w http.ResponseWriter, r *http.Request) {
	s.writePredmetFull(w, r, 200, r.PathValue("id"))
}

// generateOznaka atomically increments the per-prefix/year counter.
func generateOznaka(ctx context.Context, tx pgx.Tx, prefix, godina string) (string, error) {
	key := fmt.Sprintf("%s/%s", orDefault(prefix, "_"), godina)
	var n int
	err := tx.QueryRow(ctx, `
		INSERT INTO counters (key, value) VALUES ($1, 1)
		ON CONFLICT (key) DO UPDATE SET value = counters.value + 1
		RETURNING value`, key).Scan(&n)
	return fmt.Sprintf("%s%04d/%s", prefix, n, godina), err
}

func (s *Server) createPredmet(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	b := readBody(r)
	vrsta := b.str("vrsta")
	st, ps := b.obj("stranka"), b.obj("protustranka")
	sIme, sOib, sUloga := st.str("ime"), st.str("oib"), st.str("uloga")
	if sUloga == "" && vrsta == "SPORNI" {
		sUloga = "Tužitelj"
	}
	nazivPredmeta := strings.TrimSpace(b.str("nazivPredmeta"))

	if !slices.Contains([]string{"SPORNI", "NESPORNI"}, vrsta) {
		writeErr(w, 400, "Vrsta mora biti SPORNI ili NESPORNI")
		return
	}
	if nazivPredmeta == "" {
		writeErr(w, 400, "Naziv predmeta je obavezan")
		return
	}
	if strings.TrimSpace(sIme) == "" {
		writeErr(w, 400, "Ime stranke/klijenta je obavezno")
		return
	}

	defaultUloga := "Naručitelj"
	if vrsta == "SPORNI" {
		defaultUloga = "Tužitelj"
	}
	var klijentID *string
	if k := b.str("klijentId"); k != "" {
		klijentID = &k
	}
	if !s.checkKlijent(w, r, klijentID) {
		return
	}
	id := uuid.NewString()

	tx, err := s.db.Begin(ctx)
	if err != nil {
		serverErr(w, err)
		return
	}
	defer tx.Rollback(ctx)

	oznaka := strings.TrimSpace(b.str("oznaka"))
	if oznaka == "" {
		godina := fmt.Sprintf("%02d", time.Now().Year()%100)
		if oznaka, err = generateOznaka(ctx, tx, strings.TrimSpace(b.str("oznakaPrefix")), godina); err != nil {
			serverErr(w, err)
			return
		}
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO predmeti (id, office_id, oznaka, vrsta, naziv_predmeta, stranka_ime, stranka_oib, stranka_uloga,
			protustranka_ime, protustranka_oib, poslovni_broj, vps, klijent_id, sud, sudac, opis, uloga_klijenta,
			strana_umjesaca, status, datum_otvaranja)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'aktivan',$19)`,
		id, user(r).OfficeID, oznaka, vrsta, nazivPredmeta, strings.TrimSpace(sIme), sOib, orDefault(sUloga, defaultUloga),
		strings.TrimSpace(ps.str("ime")), ps.str("oib"), b.str("poslovniBroj"), b.str("vps"), klijentID,
		b.str("sud"), b.str("sudac"), b.str("opis"),
		orDefault(b.str("ulogaKlijenta"), orDefault(sUloga, defaultUloga)),
		orDefault(b.str("stranaUmjesaca"), "tuzitelj"), nowMs())
	if err != nil {
		serverErr(w, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		serverErr(w, err)
		return
	}
	s.writePredmetFull(w, r, 201, id)
}

func (s *Server) updatePredmet(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	sets := []string{}
	args := []any{}
	add := func(col string, v any) {
		args = append(args, v)
		sets = append(sets, fmt.Sprintf("%s = $%d", col, len(args)))
	}
	for field, col := range map[string]string{
		"nazivPredmeta": "naziv_predmeta", "poslovniBroj": "poslovni_broj", "vps": "vps",
		"sud": "sud", "sudac": "sudac", "opis": "opis", "status": "status",
		"ulogaKlijenta": "uloga_klijenta", "stranaUmjesaca": "strana_umjesaca",
	} {
		if b.has(field) {
			add(col, b.str(field))
		}
	}
	// klijentId may be explicitly null to detach the client.
	if b.isNull("klijentId") || (b.has("klijentId") && b.str("klijentId") == "") {
		add("klijent_id", nil)
	} else if b.has("klijentId") {
		k := b.str("klijentId")
		if !s.checkKlijent(w, r, &k) {
			return
		}
		add("klijent_id", k)
	}
	if len(sets) > 0 {
		args = append(args, r.PathValue("id"))
		q := fmt.Sprintf("UPDATE predmeti SET %s WHERE id = $%d", strings.Join(sets, ", "), len(args))
		if _, err := s.db.Exec(r.Context(), q, args...); err != nil {
			serverErr(w, err)
			return
		}
	}
	s.writePredmetFull(w, r, 200, r.PathValue("id"))
}

func (s *Server) deletePredmet(w http.ResponseWriter, r *http.Request) {
	if _, err := s.db.Exec(r.Context(), "DELETE FROM predmeti WHERE id = $1", r.PathValue("id")); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, ok)
}

// ── Pregled (dashboard) ───────────────────────────────────────────────────────

type TjedanItem struct {
	Tip           string `json:"tip"`
	Datum         string `json:"datum"`
	Naziv         string `json:"naziv"`
	PredmetID     string `json:"predmetId"`
	PredmetOznaka string `json:"predmetOznaka"`
	Meta          string `json:"meta"`
}

func first10(s string) string {
	if len(s) > 10 {
		return s[:10]
	}
	return s
}

func (s *Server) pregled(w http.ResponseWriter, r *http.Request) {
	ctx, oid := r.Context(), user(r).OfficeID
	today := time.Now()
	offset := (int(today.Weekday()) + 6) % 7 // days since Monday
	mon := time.Date(today.Year(), today.Month(), today.Day()-offset, 0, 0, 0, 0, time.Local)
	monISO, sunISO := mon.Format(time.DateOnly), mon.AddDate(0, 0, 6).Format(time.DateOnly)

	var brKlijenata, brPredmeta, brAktivnih, brRokovaTjedan int
	err := s.db.QueryRow(ctx, `
		SELECT
		  (SELECT COUNT(*) FROM klijenti WHERE office_id = $1),
		  (SELECT COUNT(*) FROM predmeti WHERE office_id = $1),
		  (SELECT COUNT(*) FROM predmeti WHERE office_id = $1 AND status = 'aktivan'),
		  (SELECT COUNT(*) FROM rokovi r JOIN predmeti p ON p.id = r.predmet_id
		    WHERE p.office_id = $1 AND r.datum >= $2 AND r.datum <= $3 AND NOT r.dovrseno)`,
		oid, monISO, sunISO).Scan(&brKlijenata, &brPredmeta, &brAktivnih, &brRokovaTjedan)
	if err != nil {
		serverErr(w, err)
		return
	}
	tjedan, err := collect(ctx, s, func(row scanner) (TjedanItem, error) {
		var t TjedanItem
		err := row.Scan(&t.Tip, &t.Datum, &t.Naziv, &t.PredmetID, &t.PredmetOznaka, &t.Meta)
		t.Datum = first10(t.Datum)
		return t, err
	}, `
		SELECT * FROM (
		  SELECT 'rok' AS tip, r.datum, r.naziv, p.id, p.oznaka, r.vrsta_roka AS meta
		  FROM rokovi r JOIN predmeti p ON p.id = r.predmet_id
		  WHERE p.office_id = $1 AND r.datum >= $2 AND r.datum <= $3 AND NOT r.dovrseno
		  UNION ALL
		  SELECT 'zadatak', z.rok, z.naziv, p.id, p.oznaka, z.prioritet
		  FROM zadaci z JOIN predmeti p ON p.id = z.predmet_id
		  WHERE p.office_id = $1 AND z.rok >= $2 AND z.rok <= $3 AND z.status != 'zavrseno'
		) t ORDER BY substr(datum, 1, 10), tip, datum`, oid, monISO, sunISO)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]any{
		"brKlijenata": brKlijenata, "brPredmeta": brPredmeta, "brAktivnih": brAktivnih,
		"brRokovaTjedan": brRokovaTjedan, "tjedan": tjedan,
	})
}
