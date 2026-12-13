package api

import (
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
)

// ── Rokovi ────────────────────────────────────────────────────────────────────

type RokPredmet struct {
	ID              string `json:"id"`
	Oznaka          string `json:"oznaka"`
	StrankaIme      string `json:"strankaIme"`
	StrankaUloga    string `json:"strankaUloga"`
	ProtustrankaIme string `json:"protustrankaIme"`
	StranaUmjesaca  string `json:"stranaUmjesaca"`
}

type Rok struct {
	ID            string      `json:"id"`
	Naziv         string      `json:"naziv"`
	Datum         string      `json:"datum"`
	Vrijeme       string      `json:"vrijeme"`
	Lokacija      string      `json:"lokacija"`
	SudacRoka     string      `json:"sudacRoka"`
	Dvorana       string      `json:"dvorana"`
	Napomena      string      `json:"napomena"`
	Dovrseno      bool        `json:"dovrseno"`
	VrstaRoka     string      `json:"vrstaRoka"`
	ZaduzenaOsoba string      `json:"zaduzenaOsoba"`
	Source        string      `json:"source,omitempty"`
	Predmet       *RokPredmet `json:"predmet,omitempty"`
}

const rokCols = "id, naziv, datum, vrijeme, lokacija, sudac_roka, dvorana, napomena, dovrseno, vrsta_roka, zaduzena_osoba"

func scanRok(row scanner) (Rok, error) {
	var k Rok
	err := row.Scan(&k.ID, &k.Naziv, &k.Datum, &k.Vrijeme, &k.Lokacija, &k.SudacRoka, &k.Dvorana,
		&k.Napomena, &k.Dovrseno, &k.VrstaRoka, &k.ZaduzenaOsoba)
	k.VrstaRoka = orDefault(k.VrstaRoka, "ostalo")
	return k, err
}

func (s *Server) globalRokovi(w http.ResponseWriter, r *http.Request) {
	out, err := collect(r.Context(), s, func(row scanner) (Rok, error) {
		var k Rok
		p := &RokPredmet{}
		err := row.Scan(&k.ID, &k.Naziv, &k.Datum, &k.Vrijeme, &k.Lokacija, &k.SudacRoka, &k.Dvorana,
			&k.Napomena, &k.Dovrseno, &k.VrstaRoka, &k.ZaduzenaOsoba, &k.Source,
			&p.ID, &p.Oznaka, &p.StrankaIme, &p.StrankaUloga, &p.ProtustrankaIme, &p.StranaUmjesaca)
		k.VrstaRoka = orDefault(k.VrstaRoka, "ostalo")
		p.StranaUmjesaca = orDefault(p.StranaUmjesaca, "tuzitelj")
		k.Predmet = p
		return k, err
	}, `
		SELECT r.id, r.naziv, r.datum, r.vrijeme, r.lokacija, r.sudac_roka, r.dvorana, r.napomena, r.dovrseno,
		       r.vrsta_roka, r.zaduzena_osoba, 'rok' AS source,
		       p.id, p.oznaka, p.stranka_ime, p.stranka_uloga, p.protustranka_ime, p.strana_umjesaca
		FROM rokovi r JOIN predmeti p ON p.id = r.predmet_id
		WHERE p.office_id = $1
		UNION ALL
		SELECT z.id, z.naziv, z.rok, '', '', '', '', z.opis, z.status = 'zavrseno',
		       'procesni', z.zaduzena_osoba, 'zadatak',
		       p.id, p.oznaka, p.stranka_ime, p.stranka_uloga, p.protustranka_ime, p.strana_umjesaca
		FROM zadaci z JOIN predmeti p ON p.id = z.predmet_id
		WHERE p.office_id = $1 AND z.procesni_rok AND z.rok != ''
		ORDER BY datum ASC`, user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) writeRok(w http.ResponseWriter, r *http.Request, status int, id string) {
	k, err := scanRok(s.db.QueryRow(r.Context(), "SELECT "+rokCols+" FROM rokovi WHERE id = $1", id))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, status, k)
}

func (s *Server) createRok(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	if !b.has("naziv") || !b.has("datum") {
		writeErr(w, 400, "Naziv i datum su obavezni")
		return
	}
	id := uuid.NewString()
	_, err := s.db.Exec(r.Context(), `
		INSERT INTO rokovi (id, predmet_id, naziv, datum, napomena, vrsta_roka, vrijeme, lokacija, sudac_roka, dvorana, zaduzena_osoba)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
		id, r.PathValue("id"), b.str("naziv"), b.str("datum"), b.str("napomena"), orDefault(b.str("vrstaRoka"), "ostalo"),
		b.str("vrijeme"), b.str("lokacija"), b.str("sudacRoka"), b.str("dvorana"), b.str("zaduzenaOsoba"))
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeRok(w, r, 201, id)
}

func (s *Server) updateRok(w http.ResponseWriter, r *http.Request) {
	k, err := scanRok(s.db.QueryRow(r.Context(), "SELECT "+rokCols+" FROM rokovi WHERE id = $1 AND predmet_id = $2",
		r.PathValue("rokId"), r.PathValue("id")))
	if isNoRows(err) {
		writeErr(w, 404, "Rok nije pronađen")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	b := readBody(r)
	_, err = s.db.Exec(r.Context(), `
		UPDATE rokovi SET naziv = $1, datum = $2, napomena = $3, dovrseno = $4, vrsta_roka = $5, vrijeme = $6,
			lokacija = $7, sudac_roka = $8, dvorana = $9, zaduzena_osoba = $10 WHERE id = $11`,
		b.strOr("naziv", k.Naziv), b.strOr("datum", k.Datum), b.strOr("napomena", k.Napomena),
		b.boolOr("dovrseno", k.Dovrseno), b.strOr("vrstaRoka", k.VrstaRoka), b.strOr("vrijeme", k.Vrijeme),
		b.strOr("lokacija", k.Lokacija), b.strOr("sudacRoka", k.SudacRoka), b.strOr("dvorana", k.Dvorana),
		b.strOr("zaduzenaOsoba", k.ZaduzenaOsoba), k.ID)
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeRok(w, r, 200, k.ID)
}

func (s *Server) deleteRok(w http.ResponseWriter, r *http.Request) {
	s.deleteChild(w, r, "rokovi", "rokId")
}

// deleteChild deletes a row of a predmet-owned table by its path id.
func (s *Server) deleteChild(w http.ResponseWriter, r *http.Request, table, param string) {
	q := fmt.Sprintf("DELETE FROM %s WHERE id = $1 AND predmet_id = $2", table)
	if _, err := s.db.Exec(r.Context(), q, r.PathValue(param), r.PathValue("id")); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, ok)
}

// ── Dokumenti ─────────────────────────────────────────────────────────────────

type Dokument struct {
	ID             string `json:"id"`
	Naziv          string `json:"naziv"`
	Vrsta          string `json:"vrsta"`
	Opis           string `json:"opis"`
	DatumDodavanja string `json:"datumDodavanja"`
	Putanja        string `json:"putanja"`
	Velicina       int64  `json:"velicina"`
	MimeTip        string `json:"mimeTip"`
}

const dokCols = "id, naziv, vrsta, opis, datum_dodavanja, putanja, velicina, mime_tip"

func scanDokument(row scanner) (Dokument, error) {
	var d Dokument
	var t time.Time
	err := row.Scan(&d.ID, &d.Naziv, &d.Vrsta, &d.Opis, &t, &d.Putanja, &d.Velicina, &d.MimeTip)
	d.DatumDodavanja = isoTime(t)
	return d, err
}

const maxUpload = 50 << 20

var allowedMime = []string{
	"application/pdf",
	"application/msword",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"image/jpeg", "image/png", "image/gif", "image/webp",
}

// resolveUpload maps a stored putanja to a file on disk. New uploads store a
// path relative to UploadsDir ("<predmetId>/<file>"); rows from the Node
// backend may hold absolute paths, which fall back to their last two segments.
func (s *Server) resolveUpload(putanja string) (string, bool) {
	if putanja == "" {
		return "", false
	}
	rel := filepath.ToSlash(putanja)
	if filepath.IsAbs(putanja) {
		if _, err := os.Stat(putanja); err == nil {
			return putanja, true
		}
		parts := strings.Split(strings.Trim(rel, "/"), "/")
		if len(parts) < 2 {
			return "", false
		}
		rel = strings.Join(parts[len(parts)-2:], "/")
	}
	root, _ := filepath.Abs(s.cfg.UploadsDir)
	p := filepath.Join(root, filepath.FromSlash(rel))
	if !strings.HasPrefix(p, root+string(filepath.Separator)) {
		return "", false
	}
	if _, err := os.Stat(p); err != nil {
		return "", false
	}
	return p, true
}

func (s *Server) uploadDokument(w http.ResponseWriter, r *http.Request) {
	const errMsg = "Fajl nije priložen ili vrsta nije dozvoljena (PDF, Word, slike)"
	r.Body = http.MaxBytesReader(w, r.Body, maxUpload+1<<20)
	if err := r.ParseMultipartForm(8 << 20); err != nil {
		var tooBig *http.MaxBytesError
		if errors.As(err, &tooBig) {
			writeErr(w, 413, "Fajl je prevelik (max 50 MB).")
			return
		}
		writeErr(w, 400, errMsg)
		return
	}
	defer r.MultipartForm.RemoveAll()
	file, hdr, err := r.FormFile("fajl")
	if err != nil {
		writeErr(w, 400, errMsg)
		return
	}
	defer file.Close()
	mimeTip := hdr.Header.Get("Content-Type")
	if !slices.Contains(allowedMime, mimeTip) {
		writeErr(w, 400, errMsg)
		return
	}
	if hdr.Size > maxUpload {
		writeErr(w, 413, "Fajl je prevelik (max 50 MB).")
		return
	}

	predmetID := r.PathValue("id")
	dir := filepath.Join(s.cfg.UploadsDir, predmetID)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		serverErr(w, err)
		return
	}
	fname := uuid.NewString() + strings.ToLower(filepath.Ext(hdr.Filename))
	dst, err := os.Create(filepath.Join(dir, fname))
	if err != nil {
		serverErr(w, err)
		return
	}
	size, err := io.Copy(dst, file)
	if cerr := dst.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(dst.Name())
		serverErr(w, err)
		return
	}

	d := Dokument{
		ID:       uuid.NewString(),
		Naziv:    orDefault(strings.TrimSpace(r.FormValue("naziv")), hdr.Filename),
		Vrsta:    orDefault(r.FormValue("vrsta"), "ostalo"),
		Opis:     r.FormValue("opis"),
		Putanja:  predmetID + "/" + fname,
		Velicina: size,
		MimeTip:  mimeTip,
	}
	created := nowMs()
	d.DatumDodavanja = isoTime(created)
	_, err = s.db.Exec(r.Context(), `
		INSERT INTO dokumenti (id, predmet_id, naziv, vrsta, opis, datum_dodavanja, putanja, velicina, mime_tip)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
		d.ID, predmetID, d.Naziv, d.Vrsta, d.Opis, created, d.Putanja, d.Velicina, d.MimeTip)
	if err != nil {
		os.Remove(dst.Name())
		serverErr(w, err)
		return
	}
	writeJSON(w, 201, d)
}

func (s *Server) serveDokument(w http.ResponseWriter, r *http.Request) {
	d, err := scanDokument(s.db.QueryRow(r.Context(), "SELECT "+dokCols+" FROM dokumenti WHERE id = $1 AND predmet_id = $2",
		r.PathValue("dokId"), r.PathValue("id")))
	if (err == nil && d.Putanja == "") || isNoRows(err) {
		writeErr(w, 404, "Fajl nije pronađen")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	p, found := s.resolveUpload(d.Putanja)
	if !found {
		writeErr(w, 404, "Fajl ne postoji na disku")
		return
	}
	f, err := os.Open(p)
	if err != nil {
		serverErr(w, err)
		return
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil {
		serverErr(w, err)
		return
	}
	ct := mime.TypeByExtension(filepath.Ext(p))
	if ct == "" {
		ct = orDefault(d.MimeTip, "application/octet-stream")
	}
	w.Header().Set("Content-Type", ct)
	w.Header().Set("Content-Disposition", fmt.Sprintf(`inline; filename="%s"`, encodeURIComponent(d.Naziv)))
	http.ServeContent(w, r, "", fi.ModTime(), f)
}

// encodeURIComponent mirrors the JS function of the same name.
func encodeURIComponent(s string) string {
	e := url.QueryEscape(s)
	e = strings.ReplaceAll(e, "+", "%20")
	for _, c := range []string{"!", "'", "(", ")", "*"} {
		e = strings.ReplaceAll(e, url.QueryEscape(c), c)
	}
	return e
}

func (s *Server) createDokument(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	if b.str("naziv") == "" {
		writeErr(w, 400, "Naziv je obavezan")
		return
	}
	created := nowMs()
	d := map[string]any{
		"id": uuid.NewString(), "naziv": b.str("naziv"), "vrsta": orDefault(b.str("vrsta"), "ostalo"),
		"opis": b.str("opis"), "datumDodavanja": isoTime(created),
	}
	_, err := s.db.Exec(r.Context(),
		"INSERT INTO dokumenti (id, predmet_id, naziv, vrsta, opis, datum_dodavanja) VALUES ($1,$2,$3,$4,$5,$6)",
		d["id"], r.PathValue("id"), d["naziv"], d["vrsta"], d["opis"], created)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 201, d)
}

func (s *Server) deleteDokument(w http.ResponseWriter, r *http.Request) {
	var putanja string
	err := s.db.QueryRow(r.Context(), "DELETE FROM dokumenti WHERE id = $1 AND predmet_id = $2 RETURNING putanja",
		r.PathValue("dokId"), r.PathValue("id")).Scan(&putanja)
	if err != nil && !isNoRows(err) {
		serverErr(w, err)
		return
	}
	if p, found := s.resolveUpload(putanja); found {
		_ = os.Remove(p)
	}
	writeJSON(w, 200, ok)
}

// ── Tijek ─────────────────────────────────────────────────────────────────────

type TijekUnos struct {
	ID        string `json:"id"`
	Datum     string `json:"datum"`
	Tekst     string `json:"tekst"`
	CreatedAt string `json:"createdAt"`
}

func scanTijek(row scanner) (TijekUnos, error) {
	var t TijekUnos
	var c time.Time
	err := row.Scan(&t.ID, &t.Datum, &t.Tekst, &c)
	t.CreatedAt = isoTime(c)
	return t, err
}

func (s *Server) createTijek(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	t := TijekUnos{ID: uuid.NewString(), Datum: b.str("datum"), Tekst: b.str("tekst")}
	if t.Datum == "" || t.Tekst == "" {
		writeErr(w, 400, "Datum i tekst su obavezni")
		return
	}
	created := nowMs()
	t.CreatedAt = isoTime(created)
	_, err := s.db.Exec(r.Context(), "INSERT INTO tijek (id, predmet_id, datum, tekst, created_at) VALUES ($1,$2,$3,$4,$5)",
		t.ID, r.PathValue("id"), t.Datum, t.Tekst, created)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 201, t)
}

func (s *Server) deleteTijek(w http.ResponseWriter, r *http.Request) {
	s.deleteChild(w, r, "tijek", "unosId")
}

// ── Zadaci ────────────────────────────────────────────────────────────────────

type Zadatak struct {
	ID            string `json:"id"`
	Naziv         string `json:"naziv"`
	Opis          string `json:"opis"`
	Rok           string `json:"rok"`
	ZaduzenaOsoba string `json:"zaduzenaOsoba"`
	Prioritet     string `json:"prioritet"`
	Status        string `json:"status"`
	ProcesniRok   bool   `json:"procesniRok"`
	CreatedAt     string `json:"createdAt"`
}

const zadatakCols = "id, naziv, opis, rok, zaduzena_osoba, prioritet, status, procesni_rok, created_at"

func scanZadatak(row scanner) (Zadatak, error) {
	var z Zadatak
	var c time.Time
	err := row.Scan(&z.ID, &z.Naziv, &z.Opis, &z.Rok, &z.ZaduzenaOsoba, &z.Prioritet, &z.Status, &z.ProcesniRok, &c)
	z.Prioritet = orDefault(z.Prioritet, "srednji")
	z.Status = orDefault(z.Status, "nije_poceto")
	z.CreatedAt = isoTime(c)
	return z, err
}

func (s *Server) writeZadatak(w http.ResponseWriter, r *http.Request, status int, id string) {
	z, err := scanZadatak(s.db.QueryRow(r.Context(), "SELECT "+zadatakCols+" FROM zadaci WHERE id = $1", id))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, status, z)
}

func (s *Server) listZadaci(w http.ResponseWriter, r *http.Request) {
	out, err := collect(r.Context(), s, scanZadatak,
		"SELECT "+zadatakCols+" FROM zadaci WHERE predmet_id = $1 ORDER BY created_at", r.PathValue("id"))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) createZadatak(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	naziv := strings.TrimSpace(b.str("naziv"))
	if naziv == "" {
		writeErr(w, 400, "Naziv je obavezan")
		return
	}
	id := uuid.NewString()
	_, err := s.db.Exec(r.Context(), `
		INSERT INTO zadaci (id, predmet_id, naziv, opis, rok, zaduzena_osoba, prioritet, status, procesni_rok, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,'nije_poceto',$8,$9)`,
		id, r.PathValue("id"), naziv, b.str("opis"), b.str("rok"), b.str("zaduzenaOsoba"),
		orDefault(b.str("prioritet"), "srednji"), b.truthy("procesniRok"), nowMs())
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeZadatak(w, r, 201, id)
}

func (s *Server) updateZadatak(w http.ResponseWriter, r *http.Request) {
	z, err := scanZadatak(s.db.QueryRow(r.Context(), "SELECT "+zadatakCols+" FROM zadaci WHERE id = $1 AND predmet_id = $2",
		r.PathValue("zadatakId"), r.PathValue("id")))
	if isNoRows(err) {
		writeErr(w, 404, "Zadatak nije pronađen")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	u := user(r)
	if !isAdmin(u) && u.UserID != z.ZaduzenaOsoba {
		writeErr(w, 403, "Nemate ovlasti mijenjati ovaj zadatak.")
		return
	}
	b := readBody(r)
	naziv := z.Naziv
	if b.has("naziv") {
		naziv = strings.TrimSpace(b.str("naziv"))
	}
	_, err = s.db.Exec(r.Context(), `
		UPDATE zadaci SET naziv = $1, opis = $2, rok = $3, zaduzena_osoba = $4, prioritet = $5, status = $6,
			procesni_rok = $7 WHERE id = $8`,
		naziv, b.strOr("opis", z.Opis), b.strOr("rok", z.Rok), b.strOr("zaduzenaOsoba", z.ZaduzenaOsoba),
		b.strOr("prioritet", z.Prioritet), b.strOr("status", z.Status), b.boolOr("procesniRok", z.ProcesniRok), z.ID)
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeZadatak(w, r, 200, z.ID)
}

func (s *Server) deleteZadatak(w http.ResponseWriter, r *http.Request) {
	s.deleteChild(w, r, "zadaci", "zadatakId")
}

// ── Troškovnik ────────────────────────────────────────────────────────────────

type StavkaTroskovnika struct {
	ID        string  `json:"id"`
	Opis      string  `json:"opis"`
	Datum     string  `json:"datum"`
	Iznos     float64 `json:"iznos"`
	Pdv       bool    `json:"pdv"`
	Napomena  string  `json:"napomena"`
	CreatedAt string  `json:"createdAt"`
}

const stavkaCols = "id, opis, datum, iznos, pdv, napomena, created_at"

func scanStavka(row scanner) (StavkaTroskovnika, error) {
	var st StavkaTroskovnika
	var c time.Time
	err := row.Scan(&st.ID, &st.Opis, &st.Datum, &st.Iznos, &st.Pdv, &st.Napomena, &c)
	st.CreatedAt = isoTime(c)
	return st, err
}

func (s *Server) listTroskovnik(w http.ResponseWriter, r *http.Request) {
	out, err := collect(r.Context(), s, scanStavka,
		"SELECT "+stavkaCols+" FROM troskovnik_stavke WHERE predmet_id = $1 ORDER BY datum, created_at", r.PathValue("id"))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) createStavka(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	opis := strings.TrimSpace(b.str("opis"))
	if opis == "" {
		writeErr(w, 400, "Opis radnje je obavezan")
		return
	}
	if b.str("datum") == "" {
		writeErr(w, 400, "Datum je obavezan")
		return
	}
	iznos, isNum := b.number("iznos")
	if !b.has("iznos") || !isNum {
		writeErr(w, 400, "Iznos mora biti broj")
		return
	}
	id := uuid.NewString()
	_, err := s.db.Exec(r.Context(), `
		INSERT INTO troskovnik_stavke (id, predmet_id, opis, datum, iznos, pdv, napomena, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
		id, r.PathValue("id"), opis, b.str("datum"), iznos, b.truthy("pdv"), strings.TrimSpace(b.str("napomena")), nowMs())
	if err != nil {
		serverErr(w, err)
		return
	}
	st, err := scanStavka(s.db.QueryRow(r.Context(), "SELECT "+stavkaCols+" FROM troskovnik_stavke WHERE id = $1", id))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 201, st)
}

func (s *Server) deleteStavka(w http.ResponseWriter, r *http.Request) {
	s.deleteChild(w, r, "troskovnik_stavke", "stavkaId")
}
