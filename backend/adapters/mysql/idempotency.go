package mysql

import (
	"context"
	"database/sql"
	"fmt"

	"omniscience/domain"
)

type IdempotencyService struct {
	db *DB
}

func NewIdempotencyService(db *DB) *IdempotencyService {
	return &IdempotencyService{db: db}
}

func (s *IdempotencyService) RunIdempotent(ctx context.Context, scope, key string, create func(context.Context) (*domain.IdempotencyRecord, error)) (*domain.IdempotencyRecord, error) {
	var record *domain.IdempotencyRecord
	err := s.db.inTx(ctx, func(tx *sql.Tx) error {
		result, err := tx.ExecContext(ctx,
			`INSERT IGNORE INTO idempotency_keys (scope, idempotency_key, status, location, body) VALUES (?, ?, 0, '', ?)`,
			scope, key, []byte{})
		if err != nil {
			return err
		}
		inserted, err := result.RowsAffected()
		if err != nil {
			return err
		}
		if inserted == 0 {
			record = &domain.IdempotencyRecord{Scope: scope, Key: key}
			return tx.QueryRowContext(ctx,
				`SELECT status, location, body FROM idempotency_keys WHERE scope = ? AND idempotency_key = ?`, scope, key,
			).Scan(&record.Status, &record.Location, &record.Body)
		}
		record, err = create(context.WithValue(ctx, transactionKey{}, tx))
		if err != nil {
			return err
		}
		if record == nil || record.Status == 0 {
			return fmt.Errorf("idempotent creation must return a response")
		}
		record.Scope, record.Key = scope, key
		body := record.Body
		if body == nil {
			body = []byte{}
		}
		_, err = tx.ExecContext(ctx,
			`UPDATE idempotency_keys SET status = ?, location = ?, body = ? WHERE scope = ? AND idempotency_key = ?`,
			record.Status, record.Location, body, scope, key)
		return err
	})
	return record, err
}
