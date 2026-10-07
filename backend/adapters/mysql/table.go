package mysql

import (
	"context"
	"database/sql"
	"fmt"
	"maps"
	"slices"
	"strings"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"omniscience/domain"
)

type item[T any] interface {
	*T
	domain.Item
}

type child[T any] struct {
	name    string
	columns []string
	rows    func(*T) [][]any
	reset   func(*T)
	scan    func() ([]any, func(*T))
}

type table[T any, P item[T]] struct {
	db         *DB
	name       string
	collection string
	scoped     bool
	centre     func(*T) *string
	newest     bool
	columns    []string
	values     func(*T) []any
	scan       func() ([]any, func(*T))
	children   []child[T]
}

func (t *table[T, P]) keyColumns() []string {
	if t.scoped {
		return []string{"centre_id", "id"}
	}
	return []string{"id"}
}

func (t *table[T, P]) scope(centreID string) (string, []any) {
	if t.scoped {
		return "centre_id = ?", []any{centreID}
	}
	return "1 = 1", nil
}

func (t *table[T, P]) order() string {
	if t.newest {
		return "seq DESC"
	}
	return "seq ASC"
}

func (t *table[T, P]) selectList() string {
	return strings.Join(append([]string{"id"}, t.columns...), ", ")
}

func (t *table[T, P]) Find(ctx context.Context, centreID, id string) (*T, error) {
	return t.find(ctx, centreID, id, false)
}

func (t *table[T, P]) find(ctx context.Context, centreID, id string, lock bool) (*T, error) {
	where, args := t.scope(centreID)
	query := t.db.model(ctx, t.name).Select(t.selectList()).Where(where, args...).Where("id = ?", id)
	if lock {
		query = query.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	items, err := t.query(ctx, query, centreID)
	if err != nil {
		return nil, err
	}
	if len(items) == 0 {
		return nil, domain.Errorf(domain.ENOTFOUND, "Item not found.")
	}
	if err := t.loadChildren(ctx, centreID, items); err != nil {
		return nil, err
	}
	return items[0], nil
}

func (t *table[T, P]) List(ctx context.Context, centreID string, r domain.Range) ([]*T, int, error) {
	where, args := t.scope(centreID)
	var total int64
	if err := t.db.model(ctx, t.name).Where(where, args...).Count(&total).Error; err != nil {
		return nil, 0, err
	}
	query := t.db.model(ctx, t.name).Select(t.selectList()).Where(where, args...).Order(t.order())
	if !r.Unbounded() {
		query = query.Limit(r.Limit).Offset(r.Offset)
	}
	items, err := t.query(ctx, query, centreID)
	if err != nil {
		return nil, 0, err
	}
	if err := t.loadChildren(ctx, centreID, items); err != nil {
		return nil, 0, err
	}
	return items, int(total), nil
}

func (t *table[T, P]) query(ctx context.Context, query *gorm.DB, centreID string) ([]*T, error) {
	rows, err := query.Rows()
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*T{}
	for rows.Next() {
		var id string
		dests, apply := t.scan()
		if err := rows.Scan(append([]any{&id}, dests...)...); err != nil {
			return nil, err
		}
		value := new(T)
		apply(value)
		P(value).SetItemID(id)
		if t.centre != nil {
			*t.centre(value) = centreID
		}
		items = append(items, value)
	}
	return items, rows.Err()
}

func (t *table[T, P]) loadChildren(ctx context.Context, centreID string, items []*T) error {
	if len(items) == 0 || len(t.children) == 0 {
		return nil
	}
	byID := make(map[string]*T, len(items))
	ids := make([]any, 0, len(items))
	for _, value := range items {
		id := P(value).ItemID()
		byID[id] = value
		ids = append(ids, id)
	}
	for _, c := range t.children {
		for _, value := range items {
			c.reset(value)
		}
		for start := 0; start < len(ids); start += 500 {
			end := min(start+500, len(ids))
			where, args := t.scope(centreID)
			query := t.db.model(ctx, c.name).Select("owner_id, "+strings.Join(c.columns, ", ")).Where(where, args...).Where("owner_id IN ?", ids[start:end]).Order("owner_id, position")
			if err := scanChildren(query, c, byID); err != nil {
				return err
			}
		}
	}
	return nil
}

func scanChildren[T any](query *gorm.DB, c child[T], byID map[string]*T) error {
	rows, err := query.Rows()
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var owner string
		dests, apply := c.scan()
		if err := rows.Scan(append([]any{&owner}, dests...)...); err != nil {
			return err
		}
		if value, ok := byID[owner]; ok {
			apply(value)
		}
	}
	return rows.Err()
}

func (t *table[T, P]) Create(ctx context.Context, centreID string, value *T) error {
	return t.db.inTx(ctx, func(tx *sql.Tx) error {
		if domain.HasServerIDs(t.collection) {
			id, err := t.db.nextID(ctx, tx, t.collection)
			if err != nil {
				return err
			}
			P(value).SetItemID(id)
		} else if P(value).ItemID() == "" {
			return domain.Errorf(domain.EINVALID, "id is required.")
		}
		if err := t.insert(ctx, tx, centreID, value); err != nil {
			return err
		}
		return t.db.audit(ctx, tx, domain.Change{Collection: t.collection, CentreID: centreID, ID: P(value).ItemID(), After: value})
	})
}

func (t *table[T, P]) insert(ctx context.Context, tx *sql.Tx, centreID string, value *T) error {
	columns := append(t.keyColumns(), t.columns...)
	args := append(t.keyArgs(centreID, P(value).ItemID()), t.values(value)...)
	row := make(map[string]any, len(columns))
	for i, column := range columns {
		row[column] = args[i]
	}
	if err := t.db.model(context.WithValue(ctx, transactionKey{}, tx), t.name).Create(row).Error; err != nil {
		return translate(err)
	}
	return t.insertChildren(ctx, tx, centreID, value)
}

func (t *table[T, P]) keyArgs(centreID, id string) []any {
	if t.scoped {
		return []any{centreID, id}
	}
	return []any{id}
}

func (t *table[T, P]) insertChildren(ctx context.Context, tx *sql.Tx, centreID string, value *T) error {
	id := P(value).ItemID()
	for _, c := range t.children {
		rows := c.rows(value)
		if len(rows) == 0 {
			continue
		}
		entries := make([]map[string]any, 0, len(rows))
		for position, values := range rows {
			entry := map[string]any{"owner_id": id, "position": position}
			if t.scoped {
				entry["centre_id"] = centreID
			}
			for i, column := range c.columns {
				entry[column] = values[i]
			}
			entries = append(entries, entry)
		}
		if err := t.db.model(context.WithValue(ctx, transactionKey{}, tx), c.name).CreateInBatches(entries, 500).Error; err != nil {
			return translate(err)
		}
	}
	return nil
}

func (t *table[T, P]) deleteChildren(ctx context.Context, tx *sql.Tx, centreID, id string) error {
	for _, c := range t.children {
		where := "owner_id = ?"
		args := []any{id}
		if t.scoped {
			where = "centre_id = ? AND " + where
			args = append([]any{centreID}, args...)
		}
		if _, err := tx.ExecContext(ctx, fmt.Sprintf("DELETE FROM %s WHERE %s", c.name, where), args...); err != nil {
			return err
		}
	}
	return nil
}

func (t *table[T, P]) keyWhere(centreID, id string) (string, []any) {
	if t.scoped {
		return "centre_id = ? AND id = ?", []any{centreID, id}
	}
	return "id = ?", []any{id}
}

func (t *table[T, P]) Replace(ctx context.Context, centreID string, value *T) error {
	id := P(value).ItemID()
	return t.db.inTx(ctx, func(tx *sql.Tx) error {
		before, err := t.find(context.WithValue(ctx, transactionKey{}, tx), centreID, id, true)
		if err != nil {
			return err
		}
		where, keyArgs := t.keyWhere(centreID, id)
		if len(t.columns) > 0 {
			row := make(map[string]any, len(t.columns))
			values := t.values(value)
			for i, column := range t.columns {
				row[column] = values[i]
			}
			if err := t.db.model(context.WithValue(ctx, transactionKey{}, tx), t.name).Where(where, keyArgs...).Updates(row).Error; err != nil {
				return translate(err)
			}
		}
		if err := t.deleteChildren(ctx, tx, centreID, id); err != nil {
			return err
		}
		if err := t.insertChildren(ctx, tx, centreID, value); err != nil {
			return err
		}
		return t.db.audit(ctx, tx, domain.Change{Collection: t.collection, CentreID: centreID, ID: id, Before: before, After: value})
	})
}

func (t *table[T, P]) Delete(ctx context.Context, centreID, id string) error {
	return t.db.inTx(ctx, func(tx *sql.Tx) error {
		before, err := t.find(context.WithValue(ctx, transactionKey{}, tx), centreID, id, true)
		if err != nil {
			return err
		}
		where, args := t.keyWhere(centreID, id)
		if _, err := tx.ExecContext(ctx, fmt.Sprintf("DELETE FROM %s WHERE %s", t.name, where), args...); err != nil {
			return translate(err)
		}
		return t.db.audit(ctx, tx, domain.Change{Collection: t.collection, CentreID: centreID, ID: id, Before: before})
	})
}

func placeholders(n int) string {
	if n <= 0 {
		return ""
	}
	return strings.TrimSuffix(strings.Repeat("?, ", n), ", ")
}

func sortedKeys[V any](m map[string]V) []string {
	return slices.Sorted(maps.Keys(m))
}
