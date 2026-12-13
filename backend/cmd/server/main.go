// Command server runs the LexSuite API (and serves the frontend build).
//
// Environment:
//
//	DATABASE_URL    PostgreSQL connection string (required)
//	PORT            listen port (default 3001)
//	JWT_SECRET      HS256 signing secret (default: the legacy hard-coded secret,
//	                so tokens issued by the Node backend stay valid — set it!)
//	UPLOADS_DIR     where uploaded documents are stored (default ../uploads)
//	FRONTEND_BUILD  frontend dist directory (default ../frontend/dist)
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"lexsuite/internal/api"
	"lexsuite/internal/db"
)

const legacyJWTSecret = "lexsuite-secret-2025"

func env(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func main() {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is required")
	}
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		log.Print("WARNING: JWT_SECRET not set, using the legacy built-in secret")
		secret = legacyJWTSecret
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := db.Open(ctx, dbURL)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()

	cfg := api.Config{
		JWTSecret:     secret,
		UploadsDir:    env("UPLOADS_DIR", "../uploads"),
		FrontendBuild: env("FRONTEND_BUILD", "../frontend/dist"),
	}
	if err := os.MkdirAll(cfg.UploadsDir, 0o755); err != nil {
		log.Fatalf("uploads dir: %v", err)
	}

	srv := &http.Server{
		Addr:              ":" + env("PORT", "3001"),
		Handler:           logRequests(api.New(pool, cfg)),
		ReadHeaderTimeout: 10 * time.Second,
	}
	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
	}()

	log.Printf("Backend na http://localhost%s", srv.Addr)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

type statusWriter struct {
	http.ResponseWriter
	status int
}

func (w *statusWriter) WriteHeader(code int) {
	w.status = code
	w.ResponseWriter.WriteHeader(code)
}

func logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusWriter{ResponseWriter: w, status: 200}
		next.ServeHTTP(sw, r)
		if len(r.URL.Path) >= 5 && r.URL.Path[:5] == "/api/" {
			log.Printf("%s %s %d %s", r.Method, r.URL.Path, sw.status, time.Since(start).Round(time.Millisecond))
		}
	})
}
