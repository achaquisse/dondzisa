package mysql

import (
	"context"
	"database/sql"

	"omniscience/domain"
)

func (db *DB) audit(ctx context.Context, tx *sql.Tx, change domain.Change) error {
	events := domain.NewAuditEvents(domain.ActorFromContext(ctx), change, db.Now())
	for _, event := range events {
		id, err := db.nextID(ctx, tx, domain.CollectionAuditEvents)
		if err != nil {
			return err
		}
		event.ID = id
		_, err = tx.ExecContext(ctx, `
			INSERT INTO audit_events (centre_id, id, occurred_at, user_name, action, module_label, description, value_before, value_after, ip_address, device_label)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			event.CentreID, event.ID, toDateTime(event.OccurredAt), event.UserName, event.Action, event.ModuleLabel, event.Description,
			event.ValueBefore, event.ValueAfter, event.IPAddress, event.DeviceLabel)
		if err != nil {
			return err
		}
	}
	return nil
}
