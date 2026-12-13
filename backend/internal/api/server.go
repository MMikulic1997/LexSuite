// Package api implements the LexSuite HTTP API (a 1:1 port of the former
// Express backend; routes, status codes and JSON shapes are unchanged).
package api

import (
	"context"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Config struct {
	JWTSecret     string
	UploadsDir    string
	FrontendBuild string
}

type Server struct {
	db  *pgxpool.Pool
	cfg Config
}

type ctxKey struct{}

// Claims mirrors the JwtPayload type in shared/types.ts.
type Claims struct {
	UserID   string `json:"userId"`
	Email    string `json:"email"`
	Role     string `json:"role"`
	OfficeID string `json:"officeId"`
	jwt.RegisteredClaims
}

func user(r *http.Request) *Claims { return r.Context().Value(ctxKey{}).(*Claims) }

func isAdmin(c *Claims) bool { return c.Role == "admin" || c.Role == "superadmin" }

func New(db *pgxpool.Pool, cfg Config) http.Handler {
	s := &Server{db: db, cfg: cfg}
	mux := http.NewServeMux()

	// Public
	mux.HandleFunc("POST /api/auth/login", s.login)
	mux.HandleFunc("POST /api/auth/register", s.register)

	// Authenticated
	api := http.NewServeMux()
	api.HandleFunc("PATCH /api/auth/change-password", s.changePassword)
	api.HandleFunc("GET /api/office/members", s.officeMembers)

	api.HandleFunc("GET /api/predmeti", s.listPredmeti)
	api.HandleFunc("POST /api/predmeti", s.createPredmet)
	api.HandleFunc("GET /api/predmeti/{id}", s.ownsPredmet(s.getPredmet))
	api.HandleFunc("PATCH /api/predmeti/{id}", s.ownsPredmet(s.updatePredmet))
	api.HandleFunc("DELETE /api/predmeti/{id}", s.ownsPredmet(s.deletePredmet))

	api.HandleFunc("GET /api/pregled", s.pregled)
	api.HandleFunc("GET /api/rokovi", s.globalRokovi)

	api.HandleFunc("POST /api/predmeti/{id}/rokovi", s.ownsPredmet(s.createRok))
	api.HandleFunc("PATCH /api/predmeti/{id}/rokovi/{rokId}", s.ownsPredmet(s.updateRok))
	api.HandleFunc("DELETE /api/predmeti/{id}/rokovi/{rokId}", s.ownsPredmet(s.deleteRok))

	api.HandleFunc("POST /api/predmeti/{id}/dokumenti/upload", s.ownsPredmet(s.uploadDokument))
	api.HandleFunc("GET /api/predmeti/{id}/dokumenti/{dokId}/fajl", s.ownsPredmet(s.serveDokument))
	api.HandleFunc("POST /api/predmeti/{id}/dokumenti", s.ownsPredmet(s.createDokument))
	api.HandleFunc("DELETE /api/predmeti/{id}/dokumenti/{dokId}", s.ownsPredmet(s.deleteDokument))

	api.HandleFunc("POST /api/predmeti/{id}/tijek", s.ownsPredmet(s.createTijek))
	api.HandleFunc("DELETE /api/predmeti/{id}/tijek/{unosId}", s.ownsPredmet(s.deleteTijek))

	api.HandleFunc("GET /api/predmeti/{id}/zadaci", s.ownsPredmet(s.listZadaci))
	api.HandleFunc("POST /api/predmeti/{id}/zadaci", s.ownsPredmet(s.createZadatak))
	api.HandleFunc("PATCH /api/predmeti/{id}/zadaci/{zadatakId}", s.ownsPredmet(s.updateZadatak))
	api.HandleFunc("DELETE /api/predmeti/{id}/zadaci/{zadatakId}", s.ownsPredmet(s.deleteZadatak))

	api.HandleFunc("GET /api/predmeti/{id}/troskovnik", s.ownsPredmet(s.listTroskovnik))
	api.HandleFunc("POST /api/predmeti/{id}/troskovnik", s.ownsPredmet(s.createStavka))
	api.HandleFunc("DELETE /api/predmeti/{id}/troskovnik/{stavkaId}", s.ownsPredmet(s.deleteStavka))

	api.HandleFunc("GET /api/klijenti/pregled", s.klijentiPregled)
	api.HandleFunc("GET /api/klijenti", s.listKlijenti)
	api.HandleFunc("POST /api/klijenti", s.createKlijent)
	api.HandleFunc("GET /api/klijenti/{id}", s.getKlijent)
	api.HandleFunc("PATCH /api/klijenti/{id}", s.updateKlijent)
	api.HandleFunc("DELETE /api/klijenti/{id}", s.deleteKlijent)
	api.HandleFunc("GET /api/klijenti/{id}/predmeti", s.klijentPredmeti)

	api.HandleFunc("GET /api/users", requireAdmin(s.listUsers))
	api.HandleFunc("POST /api/users", requireAdmin(s.createUser))
	api.HandleFunc("PATCH /api/users/{id}/role", requireAdmin(s.updateUserRole))
	api.HandleFunc("PATCH /api/users/{id}/status", requireAdmin(s.updateUserStatus))
	api.HandleFunc("DELETE /api/users/{id}", requireAdmin(s.deleteUser))

	api.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
		writeErr(w, http.StatusNotFound, "Ruta ne postoji.")
	})
	mux.Handle("/api/", s.auth(api))

	// Frontend (production build) with SPA fallback
	mux.HandleFunc("/", s.frontend)

	return cors(mux)
}

// ── Middleware ────────────────────────────────────────────────────────────────

func (s *Server) auth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := r.Header.Get("Authorization")
		if !strings.HasPrefix(h, "Bearer ") {
			writeErr(w, http.StatusUnauthorized, "Niste autorizirani.")
			return
		}
		claims := &Claims{}
		_, err := jwt.ParseWithClaims(h[7:], claims, func(t *jwt.Token) (any, error) {
			return []byte(s.cfg.JWTSecret), nil
		}, jwt.WithValidMethods([]string{"HS256"}))
		if err != nil {
			writeErr(w, http.StatusUnauthorized, "Token nije valjan ili je istekao.")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, claims)))
	})
}

func requireAdmin(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !isAdmin(user(r)) {
			writeErr(w, http.StatusForbidden, "Samo admin može upravljati korisnicima.")
			return
		}
		next(w, r)
	}
}

// ownsPredmet rejects requests for a predmet outside the caller's office.
func (s *Server) ownsPredmet(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var exists bool
		err := s.db.QueryRow(r.Context(),
			"SELECT EXISTS(SELECT 1 FROM predmeti WHERE id = $1 AND office_id = $2)",
			r.PathValue("id"), user(r).OfficeID).Scan(&exists)
		if err != nil {
			serverErr(w, err)
			return
		}
		if !exists {
			writeErr(w, http.StatusForbidden, "Pristup nije dozvoljen.")
			return
		}
		next(w, r)
	}
}

// cors mirrors the `cors()` express middleware defaults (allow any origin).
func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		if r.Method == http.MethodOptions && r.Header.Get("Access-Control-Request-Method") != "" {
			w.Header().Set("Access-Control-Allow-Methods", "GET,HEAD,PUT,PATCH,POST,DELETE")
			if h := r.Header.Get("Access-Control-Request-Headers"); h != "" {
				w.Header().Set("Access-Control-Allow-Headers", h)
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) frontend(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	root := s.cfg.FrontendBuild
	p := filepath.Join(root, filepath.FromSlash(filepath.Clean("/"+r.URL.Path)))
	if fi, err := os.Stat(p); err == nil && !fi.IsDir() {
		http.ServeFile(w, r, p)
		return
	}
	index := filepath.Join(root, "index.html")
	if _, err := os.Stat(index); err != nil {
		http.NotFound(w, r)
		return
	}
	http.ServeFile(w, r, index)
}

// ── Small DB helpers ──────────────────────────────────────────────────────────

func isNoRows(err error) bool { return errors.Is(err, pgx.ErrNoRows) }

func (s *Server) exists(ctx context.Context, q string, args ...any) (bool, error) {
	var ok bool
	err := s.db.QueryRow(ctx, "SELECT EXISTS("+q+")", args...).Scan(&ok)
	return ok, err
}

const jwtTTL = 8 * time.Hour
