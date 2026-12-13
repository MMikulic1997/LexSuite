package api

import (
	"crypto/rand"
	"math/big"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

const bcryptCost = 10

var validRoles = []string{"admin", "odvjetnik", "vjezbenik", "administracija"}

func (s *Server) signToken(userID, email, role, officeID string) (string, error) {
	now := time.Now()
	return jwt.NewWithClaims(jwt.SigningMethodHS256, Claims{
		UserID: userID, Email: email, Role: role, OfficeID: officeID,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(jwtTTL)),
		},
	}).SignedString([]byte(s.cfg.JWTSecret))
}

func checkPassword(hash, pw string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(pw)) == nil
}

func hashPassword(pw string) (string, error) {
	h, err := bcrypt.GenerateFromPassword([]byte(pw), bcryptCost)
	return string(h), err
}

// ── Auth ──────────────────────────────────────────────────────────────────────

func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	email, password := b.str("email"), b.str("password")
	if email == "" || password == "" {
		writeErr(w, 400, "Email i lozinka su obavezni.")
		return
	}
	var id, hash, role, officeID string
	var active bool
	err := s.db.QueryRow(r.Context(),
		"SELECT id, password_hash, role, office_id, is_active FROM users WHERE email = $1", email).
		Scan(&id, &hash, &role, &officeID, &active)
	if err != nil && !isNoRows(err) {
		serverErr(w, err)
		return
	}
	if err != nil || !active || !checkPassword(hash, password) {
		writeErr(w, 401, "Neispravni podaci za prijavu.")
		return
	}
	token, err := s.signToken(id, email, role, officeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]string{"token": token})
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	imeUreda, email, password := b.str("imeUreda"), b.str("email"), b.str("password")
	if imeUreda == "" || email == "" || password == "" {
		writeErr(w, 400, "Sva polja su obavezna.")
		return
	}
	normalEmail := strings.ToLower(strings.TrimSpace(email))
	if dup, err := s.exists(r.Context(), "SELECT 1 FROM users WHERE email = $1", normalEmail); err != nil {
		serverErr(w, err)
		return
	} else if dup {
		writeErr(w, 409, "Korisnik s tim emailom već postoji.")
		return
	}
	officeID, userID := uuid.NewString(), uuid.NewString()
	hash, err := hashPassword(password)
	if err != nil {
		serverErr(w, err)
		return
	}
	_, err = s.db.Exec(r.Context(), `
		INSERT INTO users (id, office_id, name, email, password_hash, role, is_active, is_owner, created_at)
		VALUES ($1, $2, $3, $4, $5, 'superadmin', TRUE, TRUE, $6)`,
		userID, officeID, strings.TrimSpace(imeUreda), normalEmail, hash, nowMs())
	if err != nil {
		serverErr(w, err)
		return
	}
	token, err := s.signToken(userID, normalEmail, "superadmin", officeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]string{"token": token})
}

func (s *Server) changePassword(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	cur, next := b.str("currentPassword"), b.str("newPassword")
	if cur == "" || next == "" {
		writeErr(w, 400, "Trenutna i nova lozinka su obavezne.")
		return
	}
	var hash string
	err := s.db.QueryRow(r.Context(), "SELECT password_hash FROM users WHERE id = $1", user(r).UserID).Scan(&hash)
	if isNoRows(err) {
		writeErr(w, 404, "Korisnik nije pronađen.")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	if !checkPassword(hash, cur) {
		writeErr(w, 400, "Trenutna lozinka nije ispravna.")
		return
	}
	newHash, err := hashPassword(next)
	if err != nil {
		serverErr(w, err)
		return
	}
	if _, err := s.db.Exec(r.Context(), "UPDATE users SET password_hash = $1 WHERE id = $2", newHash, user(r).UserID); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]string{"message": "Lozinka uspješno promijenjena."})
}

func (s *Server) officeMembers(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Query(r.Context(),
		"SELECT id, name FROM users WHERE office_id = $1 AND is_active ORDER BY name ASC", user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	defer rows.Close()
	out := []map[string]string{}
	for rows.Next() {
		var id, name string
		if err := rows.Scan(&id, &name); err != nil {
			serverErr(w, err)
			return
		}
		out = append(out, map[string]string{"id": id, "name": name})
	}
	if err := rows.Err(); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

// ── Users (admin only) ────────────────────────────────────────────────────────

type User struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	Role      string `json:"role"`
	IsActive  bool   `json:"isActive"`
	IsOwner   bool   `json:"isOwner"`
	CreatedAt string `json:"createdAt"`
}

const userCols = "id, name, email, role, is_active, is_owner, created_at"

type scanner interface{ Scan(...any) error }

func scanUser(row scanner) (User, error) {
	var u User
	var created time.Time
	err := row.Scan(&u.ID, &u.Name, &u.Email, &u.Role, &u.IsActive, &u.IsOwner, &created)
	u.CreatedAt = isoTime(created)
	return u, err
}

func (s *Server) listUsers(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Query(r.Context(),
		"SELECT "+userCols+" FROM users WHERE office_id = $1 ORDER BY created_at ASC", user(r).OfficeID)
	if err != nil {
		serverErr(w, err)
		return
	}
	defer rows.Close()
	out := []User{}
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			serverErr(w, err)
			return
		}
		out = append(out, u)
	}
	if err := rows.Err(); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, out)
}

func generateOTP(n int) string {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
	out := make([]byte, n)
	for i := range out {
		k, _ := rand.Int(rand.Reader, big.NewInt(int64(len(chars))))
		out[i] = chars[k.Int64()]
	}
	return string(out)
}

func (s *Server) createUser(w http.ResponseWriter, r *http.Request) {
	b := readBody(r)
	name := strings.TrimSpace(b.str("name"))
	email := strings.TrimSpace(b.str("email"))
	role := b.str("role")
	if name == "" {
		writeErr(w, 400, "Ime je obavezno.")
		return
	}
	if email == "" {
		writeErr(w, 400, "Email je obavezan.")
		return
	}
	if !slices.Contains(validRoles, role) {
		writeErr(w, 400, "Uloga nije valjana.")
		return
	}
	normalEmail := strings.ToLower(email)
	if dup, err := s.exists(r.Context(), "SELECT 1 FROM users WHERE email = $1", normalEmail); err != nil {
		serverErr(w, err)
		return
	} else if dup {
		writeErr(w, 409, "Korisnik s tim emailom već postoji.")
		return
	}
	otp := generateOTP(8)
	hash, err := hashPassword(otp)
	if err != nil {
		serverErr(w, err)
		return
	}
	id, created := uuid.NewString(), nowMs()
	_, err = s.db.Exec(r.Context(), `
		INSERT INTO users (id, office_id, name, email, password_hash, role, is_active, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7)`,
		id, user(r).OfficeID, name, normalEmail, hash, role, created)
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 201, map[string]any{
		"user": User{ID: id, Name: name, Email: normalEmail, Role: role, IsActive: true, CreatedAt: isoTime(created)},
		"otp":  otp,
	})
}

func (s *Server) userInOffice(r *http.Request) (bool, error) {
	return s.exists(r.Context(), "SELECT 1 FROM users WHERE id = $1 AND office_id = $2", r.PathValue("id"), user(r).OfficeID)
}

func (s *Server) updateUserRole(w http.ResponseWriter, r *http.Request) {
	role := readBody(r).str("role")
	if !slices.Contains(validRoles, role) {
		writeErr(w, 400, "Uloga nije valjana.")
		return
	}
	s.updateUserField(w, r, "UPDATE users SET role = $1 WHERE id = $2", role)
}

func (s *Server) updateUserStatus(w http.ResponseWriter, r *http.Request) {
	active, isBool := readBody(r).isBool("isActive")
	if !isBool {
		writeErr(w, 400, "isActive mora biti boolean.")
		return
	}
	s.updateUserField(w, r, "UPDATE users SET is_active = $1 WHERE id = $2", active)
}

func (s *Server) updateUserField(w http.ResponseWriter, r *http.Request, q string, v any) {
	if found, err := s.userInOffice(r); err != nil {
		serverErr(w, err)
		return
	} else if !found {
		writeErr(w, 404, "Korisnik nije pronađen.")
		return
	}
	if _, err := s.db.Exec(r.Context(), q, v, r.PathValue("id")); err != nil {
		serverErr(w, err)
		return
	}
	u, err := scanUser(s.db.QueryRow(r.Context(), "SELECT "+userCols+" FROM users WHERE id = $1", r.PathValue("id")))
	if err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, u)
}

func (s *Server) deleteUser(w http.ResponseWriter, r *http.Request) {
	pw := readBody(r).str("adminPassword")
	if pw == "" {
		writeErr(w, 400, "Lozinka je obavezna.")
		return
	}
	var hash string
	err := s.db.QueryRow(r.Context(), "SELECT password_hash FROM users WHERE id = $1", user(r).UserID).Scan(&hash)
	if isNoRows(err) {
		writeErr(w, 404, "Admin nije pronađen.")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	if !checkPassword(hash, pw) {
		writeErr(w, 403, "Pogrešna lozinka.")
		return
	}
	var owner bool
	err = s.db.QueryRow(r.Context(), "SELECT is_owner FROM users WHERE id = $1 AND office_id = $2",
		r.PathValue("id"), user(r).OfficeID).Scan(&owner)
	if isNoRows(err) {
		writeErr(w, 404, "Korisnik nije pronađen.")
		return
	} else if err != nil {
		serverErr(w, err)
		return
	}
	if owner {
		writeErr(w, 403, "Ne možete obrisati vlasnika ureda.")
		return
	}
	if _, err := s.db.Exec(r.Context(), "DELETE FROM users WHERE id = $1", r.PathValue("id")); err != nil {
		serverErr(w, err)
		return
	}
	writeJSON(w, 200, ok)
}
