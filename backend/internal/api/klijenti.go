package api

import (
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
)

type Klijent struct {
	ID        string `json:"id"`
	Naziv     string `json:"naziv"`
	Oib       string `json:"oib"`
	Tip       string `json:"tip"`
	Email     string `json:"email"`
	Telefon   string `json:"telefon"`
	Adresa    string `json:"adresa"`
	Biljeske  string `json:"biljeske"`
	CreatedAt string `json:"createdAt"`
}

const klijentCols = "id, naziv, oib, tip, email, telefon, adresa, biljeske, created_at"

func scanKlijent(row scanner) (Klijent, error) {
	var k Klijent
	var c time.Time
	err := row.Scan(&k.ID, &k.Naziv, &k.Oib, &k.Tip, &k.Email, &k.Telefon, &k.Adresa, &k.Biljeske, &c)
	k.Tip = orDefault(k.Tip, "fizicka")
	k.CreatedAt = isoTime(c)
	return k, err
}

type PredmetRef struct {
	ID     string `json:"id"`
	Oznaka string `json:"oznaka"`
	Vrsta  string `json:"vrsta"`
	Status string `json:"status"`
}

type KlijentPregled struct {
	Klijent
	Predmeti    []PredmetRef `json:"predmeti"`
	SljedeciRok *struct {
		Datum string `json:"datum"`
		Naziv string `json:"naziv"`
	} `json:"sljedeciRok"`
}

func (s *Server) klijentiPregled(w http.ResponseWriter, r *http.Request) {
	ctx, oid := r.Context(), user(r).OfficeID
	klijenti, err := collect(ctx, s, scanKlijent,
		"SELECT "+klijentCols+" FROM klijenti WHERE office_id = $1 ORDER BY lower(naziv)", oid)
	if err != nil {
		serverErr(w, err)
		return
	}
	out := make([]KlijentPregled, 0, len(klijenti))
	idx := map[string]int{}
	for i, k := range klijenti {
		out = append(out, KlijentPregled{Klijent: k, Predmeti: []PredmetRef{}})
		idx[k.ID] = i
	}

	// All predmeti of this office's clients, in one query.
	rows, err := s.db.Query(ctx, `
		SELECT klijent_id, id, oznaka, vrsta, status FROM predmeti
		WHERE office_id = $1 AND klijent_id IS NOT NULL ORDER BY datum_otvaranja DESC`, oid)
	if err != nil {
		serverErr(w, err)
		return
	}
	for rows.Next() {
		var kid string
		var p PredmetRef
		if err := rows.Scan(&kid, &p.ID, &p.Oznaka, &p.Vrsta, &p.Status); err != nil {
			rows.Close()
			serverErr(w, err)
			return
		}
		if i, found := idx[kid]; found {
			out[i].Predmeti = append(out[i].Predmeti, p)
		}
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		serverErr(w, err)
		return
	}

	// Earliest unfinished rok per client.
	rows, err = s.db.Query(ctx, `
		SELECT DISTINCT ON (p.klijent_id) p.klijent_id, r.datum, r.naziv
		FROM rokovi r JOIN predmeti p ON p.id = r.predmet_id
		WHERE p.office_id = $1 AND p.klijent_id IS NOT NULL AND NOT r.dovrseno
		ORDER BY p.klijent_id, r.datum ASC`, oid)
	if err != nil {
		serverErr(w, err)
		return
	}
	defer rows.Close()
	for rows.Next() {
		var kid, datum, naziv string
		if err := rows.Scan(&kid, &datum, &naziv); err != nil {
			serverErr(w, err)
			return
		}
		if i, found := idx[kid]; found {
			out[i].SljedeciRok = &struct {
				Datum string `json:"datum"`
				Naziv string `json:"naziv"`
			}{datum, naziv}
		}
	}
	if err := rows.Err(); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) klijentInOffice(r *http.Request) (bool, error) {
	return s.exists(r.Context(), "SELECT 1 FROM klijenti WHERE id = $1 AND office_id = $2", r.PathValue("id"), user(r).OfficeID)
}

func (s *Server) klijentPredmeti(w http.ResponseWriter, r *http.Request) {
	if found, err := s.klijentInOffice(r); err != nil {
		serverErr(w, err)
		return
	} else if !found {
		writeErr(w, 403, "Pristup nije dozvoljen.")
		return
	}
	out, err := collect(r.Context(), s, func(row scanner) (Predmet, error) { return scanPredmet(row) },
		"SELECT "+predmetCols+" FROM predmeti p WHERE p.klijent_id = $1 AND p.office_id = $2 ORDER BY p.datum_otvaranja DESC",
		r.PathValue("id"), user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) listKlijenti(w http.ResponseWriter, r *http.Request) {
	out, err := collect(r.Context(), s, scanKlijent,
		"SELECT "+klijentCols+" FROM klijenti WHERE office_id = $1 ORDER BY lower(naziv)", user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func (s *Server) getKlijent(w http.ResponseWriter, r *http.Request) {
	k, err := scanKlijent(s.db.QueryRow(r.Context(),
		"SELECT "+klijentCols+" FROM klijenti WHERE id = $1 AND office_id = $2", r.PathValue("id"), user(r).OfficeID))
	if isNoRows(err) {
		writeErr(w, 403, "Pristup nije dozvoljen.")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, k)
}

func (s *Server) writeKlijent(w http.ResponseWriter, r *http.Request, status int, id string) {
	k, err := scanKlijent(s.db.QueryRow(r.Context(), "SELECT "+klijentCols+" FROM klijenti WHERE id = $1", id))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, status, k)
}

func (s *Server) createKlijent(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	oid := user(r).OfficeID
	naziv := strings.TrimSpace(b.str("naziv"))
	if naziv == "" {
		writeErr(w, 400, "Naziv je obavezan")
		return
	}
	oib := strings.TrimSpace(b.str("oib"))
	if oib != "" {
		if dup, err := s.exists(r.Context(), "SELECT 1 FROM klijenti WHERE oib = $1 AND office_id = $2", oib, oid); err != nil {
			serverErr(w, err)
			return
		} else if dup {
			writeErr(w, 409, "Klijent s tim OIB-om već postoji")
			return
		}
	}
	id := uuid.NewString()
	_, err := s.db.Exec(r.Context(), `
		INSERT INTO klijenti (id, office_id, naziv, oib, tip, email, telefon, adresa, biljeske, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
		id, oid, naziv, oib, orDefault(b.str("tip"), "fizicka"), b.str("email"), b.str("telefon"),
		b.str("adresa"), b.str("biljeske"), nowMs())
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeKlijent(w, r, 201, id)
}

func (s *Server) updateKlijent(w http.ResponseWriter, r *http.Request) {
	oid, id := user(r).OfficeID, r.PathValue("id")
	k, err := scanKlijent(s.db.QueryRow(r.Context(),
		"SELECT "+klijentCols+" FROM klijenti WHERE id = $1 AND office_id = $2", id, oid))
	if isNoRows(err) {
		writeErr(w, 403, "Pristup nije dozvoljen.")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	b := readBody(r)
	if oib := b.str("oib"); oib != "" && oib != k.Oib {
		if dup, err := s.exists(r.Context(), "SELECT 1 FROM klijenti WHERE oib = $1 AND office_id = $2 AND id != $3",
			strings.TrimSpace(oib), oid, id); err != nil {
			serverErr(w, err)
			return
		} else if dup {
			writeErr(w, 409, "Klijent s tim OIB-om već postoji")
			return
		}
	}
	naziv, oib := k.Naziv, k.Oib
	if b.has("naziv") {
		naziv = strings.TrimSpace(b.str("naziv"))
	}
	if b.has("oib") {
		oib = strings.TrimSpace(b.str("oib"))
	}
	_, err = s.db.Exec(r.Context(), `
		UPDATE klijenti SET naziv = $1, oib = $2, tip = $3, email = $4, telefon = $5, adresa = $6, biljeske = $7
		WHERE id = $8`,
		naziv, oib, b.strOr("tip", k.Tip), b.strOr("email", k.Email), b.strOr("telefon", k.Telefon),
		b.strOr("adresa", k.Adresa), b.strOr("biljeske", k.Biljeske), id)
	if err != nil {
		serverErr(w, err)
		return
	}
	s.writeKlijent(w, r, 200, id)
}

func (s *Server) deleteKlijent(w http.ResponseWriter, r *http.Request) {
	if found, err := s.klijentInOffice(r); err != nil {
		serverErr(w, err)
		return
	} else if !found {
		writeErr(w, 403, "Pristup nije dozvoljen.")
		return
	}
	if _, err := s.db.Exec(r.Context(), "DELETE FROM klijenti WHERE id = $1", r.PathValue("id")); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, ok)
}
