package mysql

import (
	"context"
	"database/sql"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"sort"
	"strings"
	"time"

	"github.com/XSAM/otelsql"
	driver "github.com/go-sql-driver/mysql"
	"go.opentelemetry.io/otel/attribute"
	gormMysql "gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"omniscience/domain"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

type DB struct {
	db  *sql.DB
	orm *gorm.DB
	DSN string
	Now func() time.Time
}

func NewDB(dsn string) *DB {
	return &DB{DSN: dsn, Now: time.Now}
}

func (db *DB) Open() error {
	if db.DSN == "" {
		return fmt.Errorf("dsn required")
	}
	config, err := driver.ParseDSN(db.DSN)
	if err != nil {
		return fmt.Errorf("parse dsn: %w", err)
	}
	config.ParseTime = false
	config.MultiStatements = false
	if config.Params == nil {
		config.Params = map[string]string{}
	}
	config.Params["time_zone"] = "'+00:00'"
	config.Collation = "utf8mb4_unicode_ci"
	if db.db, err = otelsql.Open("mysql", config.FormatDSN(), otelsql.WithAttributes(attribute.String("db.system.name", "mysql"))); err != nil {
		return err
	}
	if err := otelsql.RegisterDBStatsMetrics(db.db, otelsql.WithAttributes(attribute.String("db.system.name", "mysql"))); err != nil {
		_ = db.db.Close()
		return err
	}
	db.db.SetMaxOpenConns(25)
	db.db.SetMaxIdleConns(25)
	db.db.SetConnMaxLifetime(5 * time.Minute)
	if err := db.db.Ping(); err != nil {
		_ = db.db.Close()
		return fmt.Errorf("ping: %w", err)
	}
	if err := db.migrate(); err != nil {
		_ = db.db.Close()
		return err
	}
	db.orm, err = gorm.Open(gormMysql.New(gormMysql.Config{Conn: db.db, SkipInitializeWithVersion: true}), &gorm.Config{DisableAutomaticPing: true, Logger: queryLogger{Interface: logger.Default.LogMode(logger.Silent)}})
	if err != nil {
		_ = db.db.Close()
		return fmt.Errorf("initialize orm: %w", err)
	}
	return nil
}

func (db *DB) Close() error {
	if db.db == nil {
		return nil
	}
	return db.db.Close()
}

func (db *DB) migrate() error {
	if _, err := db.db.Exec(`CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) NOT NULL PRIMARY KEY)`); err != nil {
		return fmt.Errorf("create migrations table: %w", err)
	}
	names, err := fs.Glob(migrationFS, "migrations/*.sql")
	if err != nil {
		return err
	}
	sort.Strings(names)
	for _, name := range names {
		if err := db.migrateFile(name); err != nil {
			return fmt.Errorf("migration %s: %w", name, err)
		}
	}
	return db.upgradeConstraints()
}

func (db *DB) hasConstraint(table, name string) (bool, error) {
	var count int
	err := db.db.QueryRow(`SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema = DATABASE() AND table_name = ? AND constraint_name = ?`, table, name).Scan(&count)
	return count > 0, err
}

func (db *DB) upgradeConstraints() error {
	var pictureColumns int
	if err := db.db.QueryRow(`SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'picture'`).Scan(&pictureColumns); err != nil {
		return err
	}
	if pictureColumns == 0 {
		if _, err := db.db.Exec(`ALTER TABLE users ADD COLUMN picture VARCHAR(2048) NOT NULL DEFAULT ''`); err != nil {
			return err
		}
	}
	changes := []struct {
		table string
		name  string
		query string
		add   bool
	}{
		{"users", "users_email", `ALTER TABLE users ADD UNIQUE KEY users_email (email)`, true},
		{"user_centre_roles", "user_centre_roles_centre", `ALTER TABLE user_centre_roles ADD CONSTRAINT user_centre_roles_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE`, true},
		{"audit_events", "audit_events_centre", `ALTER TABLE audit_events DROP FOREIGN KEY audit_events_centre`, false},
	}
	for _, change := range changes {
		exists, err := db.hasConstraint(change.table, change.name)
		if err != nil {
			return err
		}
		if exists == change.add {
			continue
		}
		if change.table == "user_centre_roles" {
			if _, err := db.db.Exec(`DELETE r FROM user_centre_roles r LEFT JOIN centres c ON c.id = r.centre_id WHERE c.id IS NULL`); err != nil {
				return err
			}
		}
		if _, err := db.db.Exec(change.query); err != nil {
			return fmt.Errorf("update %s constraint %s: %w", change.table, change.name, err)
		}
	}
	return nil
}

func (db *DB) migrateFile(name string) error {
	var count int
	if err := db.db.QueryRow(`SELECT COUNT(*) FROM schema_migrations WHERE name = ?`, name).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	data, err := migrationFS.ReadFile(name)
	if err != nil {
		return err
	}
	for _, statement := range strings.Split(string(data), ";") {
		if strings.TrimSpace(statement) == "" {
			continue
		}
		if _, err := db.db.Exec(statement); err != nil {
			return err
		}
	}
	_, err = db.db.Exec(`INSERT IGNORE INTO schema_migrations (name) VALUES (?)`, name)
	return err
}

type transactionKey struct{}

func (db *DB) model(ctx context.Context, name string) *gorm.DB {
	orm := db.orm.WithContext(ctx)
	if tx, ok := ctx.Value(transactionKey{}).(*sql.Tx); ok {
		orm.Statement.ConnPool = tx
	}
	return orm.Table(name)
}

func (db *DB) inTx(ctx context.Context, fn func(tx *sql.Tx) error) error {
	if tx, ok := ctx.Value(transactionKey{}).(*sql.Tx); ok {
		return fn(tx)
	}
	tx, err := db.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	if err := fn(tx); err != nil {
		_ = tx.Rollback()
		return err
	}
	return tx.Commit()
}

const (
	errDuplicateEntry   = 1062
	errNoReferencedRow  = 1452
	errNoReferencedRow2 = 1216
)

func translate(err error) error {
	var mysqlErr *driver.MySQLError
	if !errors.As(err, &mysqlErr) {
		return err
	}
	switch mysqlErr.Number {
	case errDuplicateEntry:
		return domain.Errorf(domain.ECONFLICT, "An item with this id already exists.")
	case errNoReferencedRow, errNoReferencedRow2:
		return domain.Errorf(domain.ENOTFOUND, "The learning centre does not exist.")
	}
	return err
}

func (db *DB) nextID(ctx context.Context, tx *sql.Tx, collection string) (string, error) {
	prefix, ok := domain.IDPrefix(collection)
	if !ok {
		return "", fmt.Errorf("collection %s has no server ids", collection)
	}
	result, err := tx.ExecContext(ctx, `UPDATE id_sequences SET value = LAST_INSERT_ID(value + 1) WHERE name = ?`, collection)
	if err != nil {
		return "", err
	}
	value, err := result.LastInsertId()
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%s%d", prefix, value), nil
}
