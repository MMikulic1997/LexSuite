// Package db owns the PostgreSQL schema and connection pool.
package db

import (
	"context"
	_ "embed"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var Schema string

// Open connects to PostgreSQL and applies the (idempotent) schema.
func Open(ctx context.Context, url string) (*pgxpool.Pool, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, fmt.Errorf("connect: %w", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("ping: %w", err)
	}
	if _, err := pool.Exec(ctx, Schema); err != nil {
		pool.Close()
		return nil, fmt.Errorf("apply schema: %w", err)
	}
	// Same data fix the Node backend ran on every start: the earliest admin
	// of each office is its owner.
	if _, err := pool.Exec(ctx, `
		UPDATE users SET is_owner = TRUE
		WHERE role = 'admin' AND is_owner = FALSE
		  AND created_at = (SELECT MIN(u2.created_at) FROM users u2
		                    WHERE u2.office_id = users.office_id AND u2.role = 'admin')`); err != nil {
		pool.Close()
		return nil, fmt.Errorf("owner fix: %w", err)
	}
	return pool, nil
}
