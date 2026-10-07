package mysql

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	driver "github.com/go-sql-driver/mysql"
	gormMysql "gorm.io/driver/mysql"
	"gorm.io/gorm"
	"omniscience/domain"
)

func TestORMRepositoryUsesTransactionAndScopedQueries(t *testing.T) {
	connection, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	defer connection.Close()
	orm, err := gorm.Open(gormMysql.New(gormMysql.Config{Conn: connection, SkipInitializeWithVersion: true}), &gorm.Config{DisableAutomaticPing: true})
	if err != nil {
		t.Fatal(err)
	}
	db := &DB{db: connection, orm: orm, Now: time.Now}
	store := receiptCounters(db)
	mock.ExpectBegin()
	mock.ExpectExec("INSERT INTO `receipt_counters`").WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	item := &domain.ReceiptCounter{ID: "counter-1", NextNumber: 5}
	if err := store.Create(context.Background(), "matola", item); err != nil {
		t.Fatal(err)
	}
	mock.ExpectQuery("SELECT count\\(\\*\\) FROM `receipt_counters`").WithArgs("matola").WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(1))
	mock.ExpectQuery("SELECT id, next_number FROM `receipt_counters`").WithArgs("matola").WillReturnRows(sqlmock.NewRows([]string{"id", "next_number"}).AddRow("counter-1", 5))
	items, total, err := store.List(context.Background(), "matola", domain.All)
	if err != nil || total != 1 || len(items) != 1 || items[0].NextNumber != 5 {
		t.Fatalf("list: items=%+v total=%d error=%v", items, total, err)
	}
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT id, next_number FROM `receipt_counters`.*FOR UPDATE").WithArgs("matola", "counter-1").WillReturnRows(sqlmock.NewRows([]string{"id", "next_number"}).AddRow("counter-1", 5))
	mock.ExpectExec("UPDATE `receipt_counters`").WithArgs(9, "matola", "counter-1").WillReturnResult(sqlmock.NewResult(0, 1))
	mock.ExpectCommit()
	item.NextNumber = 9
	if err := store.Replace(context.Background(), "matola", item); err != nil {
		t.Fatal(err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestInvitedPrincipalAcceptsAndPersistsPicture(t *testing.T) {
	connection, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	defer connection.Close()
	service := NewPrincipalService(&DB{db: connection})
	identity := &domain.IdentityToken{Email: "INVITED@example.com", Name: "Invited", Picture: "https://example.com/photo.png"}
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT id, name, email, status FROM users").WithArgs("invited@example.com").WillReturnRows(sqlmock.NewRows([]string{"id", "name", "email", "status"}))
	mock.ExpectQuery("SELECT i.centre_id, i.role_id, i.name, i.id FROM user_invitations").WithArgs("invited@example.com", domain.CentreArchived).WillReturnRows(sqlmock.NewRows([]string{"centre_id", "role_id", "name", "id"}).AddRow("alpha", "professor", "Invited", "i1"))
	mock.ExpectExec("UPDATE id_sequences").WithArgs(domain.CollectionUsers).WillReturnResult(sqlmock.NewResult(42, 1))
	mock.ExpectExec("INSERT INTO users").WithArgs("u42", "Invited", "invited@example.com", domain.UserActive, "google", identity.Picture).WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM user_centre_roles").WithArgs("u42", "alpha").WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(0))
	mock.ExpectQuery("SELECT COALESCE\\(MAX\\(position\\), -1\\) \\+ 1 FROM user_centre_roles").WithArgs("u42").WillReturnRows(sqlmock.NewRows([]string{"position"}).AddRow(0))
	mock.ExpectExec("INSERT INTO user_centre_roles").WithArgs("u42", 0, "alpha", "professor").WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("DELETE FROM user_invitations").WithArgs("alpha", "i1").WillReturnResult(sqlmock.NewResult(0, 1))
	mock.ExpectCommit()
	mock.ExpectQuery("SELECT picture FROM users").WithArgs("u42").WillReturnRows(sqlmock.NewRows([]string{"picture"}).AddRow(identity.Picture))
	mock.ExpectQuery("SELECT c.id, c.name, c.city, r.role").WithArgs("u42", domain.CentreArchived).WillReturnRows(sqlmock.NewRows([]string{"id", "name", "city", "role"}).AddRow("alpha", "Alpha", "Maputo", "professor"))
	principal, err := service.FindPrincipal(context.Background(), identity)
	if err != nil || principal.ID != "u42" || principal.Picture != identity.Picture || len(principal.Centres) != 1 {
		t.Fatalf("principal=%+v err=%v", principal, err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func testDB(t *testing.T) *DB {
	t.Helper()
	dsn := os.Getenv("OMNISCIENCE_TEST_MYSQL_DSN")
	if dsn == "" {
		t.Skip("OMNISCIENCE_TEST_MYSQL_DSN is not configured")
	}
	config, err := driver.ParseDSN(dsn)
	if err != nil {
		t.Fatal(err)
	}
	admin, err := sql.Open("mysql", config.FormatDSN())
	if err != nil {
		t.Fatal(err)
	}
	var suffix [8]byte
	if _, err := rand.Read(suffix[:]); err != nil {
		t.Fatal(err)
	}
	name := "omniscience_test_" + hex.EncodeToString(suffix[:])
	if _, err := admin.Exec("CREATE DATABASE `" + name + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"); err != nil {
		_ = admin.Close()
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if _, err := admin.Exec("DROP DATABASE `" + name + "`"); err != nil {
			t.Error(err)
		}
		_ = admin.Close()
	})
	config.DBName = name
	db := NewDB(config.FormatDSN())
	if err := db.Open(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	return db
}

func TestMigrationCanResumeAfterPartialApplication(t *testing.T) {
	db := testDB(t)
	if _, err := db.db.Exec(`DELETE FROM schema_migrations`); err != nil {
		t.Fatal(err)
	}
	if err := db.migrate(); err != nil {
		t.Fatal(err)
	}
	if err := db.migrate(); err != nil {
		t.Fatal(err)
	}
	var count int
	if err := db.db.QueryRow(`SELECT COUNT(*) FROM role_permissions`).Scan(&count); err != nil || count != 44 {
		t.Fatalf("role permissions: count=%d error=%v", count, err)
	}
}

func TestUserEmailAndCentreRoleConstraints(t *testing.T) {
	db := testDB(t)
	ctx := context.Background()
	stores := NewStores(db)
	centre := &domain.Centre{ID: "matola", Status: domain.CentreActive}
	if err := stores.Centres.Create(ctx, "", centre); err != nil {
		t.Fatal(err)
	}
	user := &domain.User{Email: "Ana@Example.com", Status: domain.UserActive, CentreRoles: map[string]domain.Role{"matola": domain.RoleGestor}}
	if err := stores.Users.Create(ctx, "", user); err != nil {
		t.Fatal(err)
	}
	duplicate := &domain.User{Email: "ana@example.com"}
	if err := stores.Users.Create(ctx, "", duplicate); domain.ErrorCode(err) != domain.ECONFLICT {
		t.Fatalf("duplicate email: %v", err)
	}
	unknownCentre := &domain.User{Email: "other@example.com", CentreRoles: map[string]domain.Role{"missing": domain.RoleGestor}}
	if err := stores.Users.Create(ctx, "", unknownCentre); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("unknown centre role: %v", err)
	}
	if err := stores.Centres.Delete(ctx, "", centre.ID); err != nil {
		t.Fatal(err)
	}
	loaded, err := stores.Users.Find(ctx, "", user.ID)
	if err != nil || len(loaded.CentreRoles) != 0 {
		t.Fatalf("centre roles after deletion: %+v, %v", loaded, err)
	}
}

func TestCentreDeletionRetainsAuditHistory(t *testing.T) {
	db := testDB(t)
	stores := NewStores(db)
	ctx := domain.NewContextWithActor(context.Background(), &domain.Actor{UserName: "Ana", Method: "DELETE", Centres: []string{"matola"}})
	if err := stores.Centres.Create(ctx, "", &domain.Centre{ID: "matola"}); err != nil {
		t.Fatal(err)
	}
	if err := stores.Centres.Delete(ctx, "", "matola"); err != nil {
		t.Fatal(err)
	}
	var count int
	if err := db.db.QueryRow(`SELECT COUNT(*) FROM audit_events WHERE centre_id = ? AND description = ?`, "matola", "DELETE centres/matola").Scan(&count); err != nil || count != 1 {
		t.Fatalf("centre deletion audit: count=%d error=%v", count, err)
	}
}

func TestConcurrentIdempotentCreation(t *testing.T) {
	db := testDB(t)
	stores := NewStores(db)
	service := NewIdempotencyService(db)
	ctx := context.Background()
	if err := stores.Centres.Create(ctx, "", &domain.Centre{ID: "matola"}); err != nil {
		t.Fatal(err)
	}
	var calls atomic.Int32
	var wg sync.WaitGroup
	errors := make(chan error, 8)
	for range 8 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			record, err := service.RunIdempotent(ctx, "/centres/matola/courses", "same-key", func(txCtx context.Context) (*domain.IdempotencyRecord, error) {
				calls.Add(1)
				course := &domain.Course{Name: "English"}
				if err := stores.Courses.Create(txCtx, "matola", course); err != nil {
					return nil, err
				}
				return &domain.IdempotencyRecord{Status: 201, Location: "/courses/" + course.ID, Body: []byte(course.ID)}, nil
			})
			if err == nil && (record == nil || record.Status != 201) {
				err = fmt.Errorf("unexpected idempotency result: %+v", record)
			}
			errors <- err
		}()
	}
	wg.Wait()
	close(errors)
	for err := range errors {
		if err != nil {
			t.Fatal(err)
		}
	}
	courses, _, err := stores.Courses.List(ctx, "matola", domain.All)
	if err != nil || len(courses) != 1 || calls.Load() != 1 {
		t.Fatalf("courses=%d calls=%d error=%v", len(courses), calls.Load(), err)
	}
}
