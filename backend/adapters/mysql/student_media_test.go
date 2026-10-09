package mysql

import (
	"bytes"
	"context"
	"database/sql"
	"image"
	"image/png"
	"reflect"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
	"omniscience/domain"
)

func studentMediaSample(t *testing.T) *domain.StudentMedia {
	t.Helper()
	var data bytes.Buffer
	if err := png.Encode(&data, image.NewRGBA(image.Rect(0, 0, 1, 1))); err != nil {
		t.Fatal(err)
	}
	return &domain.StudentMedia{Data: data.Bytes(), ContentType: "image/png"}
}

func TestStudentDocumentMetadataMapping(t *testing.T) {
	confidence := 93.0
	document := domain.Document{ID: "front", Name: "BI", Meta: "Lido por OCR", Status: "ok", DocumentType: "bi", Side: "front", CapturedAt: "2026-10-08T08:00:00Z", Confidence: &confidence, ValidUntil: "2030-10-08"}
	mapping := studentDocumentFilesChild()
	rows := mapping.rows(&domain.StudentDocuments{Documents: []domain.Document{document}})
	if len(rows) != 1 || len(rows[0]) != len(mapping.columns) || !reflect.DeepEqual(rows[0][8], document.Confidence) {
		t.Fatalf("metadata row: %+v", rows)
	}
	destinations, appendDocument := mapping.scan()
	*destinations[0].(*string) = document.ID
	*destinations[1].(*string) = document.Name
	*destinations[3].(*string) = document.Meta
	*destinations[4].(*string) = document.Status
	*destinations[5].(*string) = document.DocumentType
	*destinations[6].(*string) = document.Side
	*destinations[7].(*string) = document.CapturedAt
	*destinations[8].(*sql.NullFloat64) = sql.NullFloat64{Float64: confidence, Valid: true}
	*destinations[9].(*string) = document.ValidUntil
	result := &domain.StudentDocuments{}
	appendDocument(result)
	if !reflect.DeepEqual(result.Documents[0], document) {
		t.Fatalf("metadata scan: %+v", result.Documents[0])
	}
}

func TestStudentMediaSQLPut(t *testing.T) {
	for _, documentID := range []string{"", "front"} {
		t.Run("document="+documentID, func(t *testing.T) {
			connection, mock, err := sqlmock.New()
			if err != nil {
				t.Fatal(err)
			}
			defer connection.Close()
			service := NewStudentMediaService(&DB{db: connection})
			media := studentMediaSample(t)
			mock.ExpectBegin()
			mock.ExpectQuery("SELECT id FROM students.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("s1"))
			if documentID != "" {
				mock.ExpectQuery("SELECT id FROM student_documents.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("s1"))
				mock.ExpectQuery("SELECT document_id FROM student_document_files.*FOR UPDATE").WithArgs("alpha", "s1", documentID).WillReturnRows(sqlmock.NewRows([]string{"document_id"}).AddRow(documentID))
			}
			if documentID == "" {
				mock.ExpectExec("INSERT INTO student_photos.*ON DUPLICATE KEY UPDATE").WithArgs("alpha", "s1", media.Data, media.ContentType).WillReturnResult(sqlmock.NewResult(0, 1))
			} else {
				mock.ExpectExec("INSERT INTO student_document_images.*ON DUPLICATE KEY UPDATE").WithArgs("alpha", "s1", media.Data, media.ContentType, documentID).WillReturnResult(sqlmock.NewResult(0, 1))
			}
			mock.ExpectCommit()
			if err := service.Put(context.Background(), "alpha", "s1", documentID, media); err != nil {
				t.Fatal(err)
			}
			if err := mock.ExpectationsWereMet(); err != nil {
				t.Fatal(err)
			}
		})
	}
}

func TestStudentMediaSQLRejectsMissingParents(t *testing.T) {
	for _, missing := range []string{"student", "documents", "file"} {
		t.Run(missing, func(t *testing.T) {
			connection, mock, err := sqlmock.New()
			if err != nil {
				t.Fatal(err)
			}
			defer connection.Close()
			service := NewStudentMediaService(&DB{db: connection})
			mock.ExpectBegin()
			students := sqlmock.NewRows([]string{"id"})
			if missing != "student" {
				students.AddRow("s1")
			}
			mock.ExpectQuery("SELECT id FROM students.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(students)
			if missing != "student" {
				documents := sqlmock.NewRows([]string{"id"})
				if missing != "documents" {
					documents.AddRow("s1")
				}
				mock.ExpectQuery("SELECT id FROM student_documents.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(documents)
			}
			if missing == "file" {
				mock.ExpectQuery("SELECT document_id FROM student_document_files.*FOR UPDATE").WithArgs("alpha", "s1", "front").WillReturnRows(sqlmock.NewRows([]string{"document_id"}))
			}
			mock.ExpectRollback()
			if err := service.Put(context.Background(), "alpha", "s1", "front", studentMediaSample(t)); domain.ErrorCode(err) != domain.ENOTFOUND {
				t.Fatalf("missing parent error: %v", err)
			}
			if err := mock.ExpectationsWereMet(); err != nil {
				t.Fatal(err)
			}
		})
	}
}

func TestStudentMediaSQLFindAndDelete(t *testing.T) {
	connection, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	defer connection.Close()
	service := NewStudentMediaService(&DB{db: connection})
	media := studentMediaSample(t)
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT id FROM students.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("s1"))
	mock.ExpectQuery("SELECT id FROM student_documents.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("s1"))
	mock.ExpectQuery("SELECT document_id FROM student_document_files.*FOR UPDATE").WithArgs("alpha", "s1", "front").WillReturnRows(sqlmock.NewRows([]string{"document_id"}).AddRow("front"))
	mock.ExpectQuery("SELECT data, content_type FROM student_document_images").WithArgs("alpha", "s1", "front").WillReturnRows(sqlmock.NewRows([]string{"data", "content_type"}).AddRow(media.Data, media.ContentType))
	mock.ExpectCommit()
	loaded, err := service.Find(context.Background(), "alpha", "s1", "front")
	if err != nil || !bytes.Equal(loaded.Data, media.Data) || loaded.ContentType != media.ContentType {
		t.Fatalf("find: %+v, %v", loaded, err)
	}
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT id FROM students.*FOR UPDATE").WithArgs("beta", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}))
	mock.ExpectRollback()
	if _, err := service.Find(context.Background(), "beta", "s1", "front"); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("missing scoped media: %v", err)
	}
	for _, count := range []int64{1, 0} {
		mock.ExpectBegin()
		mock.ExpectQuery("SELECT id FROM students.*FOR UPDATE").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("s1"))
		mock.ExpectExec("DELETE FROM student_photos").WithArgs("alpha", "s1").WillReturnResult(sqlmock.NewResult(0, count))
		if count == 0 {
			mock.ExpectRollback()
		} else {
			mock.ExpectCommit()
		}
		err := service.Delete(context.Background(), "alpha", "s1", "")
		if count == 0 && domain.ErrorCode(err) != domain.ENOTFOUND || count == 1 && err != nil {
			t.Fatalf("delete count=%d: %v", count, err)
		}
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestStudentMediaIntegration(t *testing.T) {
	db := testDB(t)
	stores := NewStores(db)
	service := NewStudentMediaService(db)
	ctx := context.Background()
	for _, centreID := range []string{"alpha", "beta"} {
		if err := stores.Centres.Create(ctx, "", &domain.Centre{ID: centreID}); err != nil {
			t.Fatal(err)
		}
	}
	student := &domain.Student{Name: "Ana"}
	if err := stores.Students.Create(ctx, "alpha", student); err != nil {
		t.Fatal(err)
	}
	confidence := 0.93
	metadata := &domain.StudentDocuments{ID: student.ID, Documents: []domain.Document{{ID: "front", Name: "Front", Size: "1 KB", Meta: "Lido por OCR", Status: "ok", DocumentType: "bi", Side: "front", CapturedAt: "2026-10-08T08:00:00Z", Confidence: &confidence, ValidUntil: "2030-10-08"}}}
	if err := stores.StudentDocuments.Create(ctx, "alpha", metadata); err != nil {
		t.Fatal(err)
	}
	media := studentMediaSample(t)
	for _, documentID := range []string{"", "front"} {
		if err := service.Put(ctx, "alpha", student.ID, documentID, media); err != nil {
			t.Fatal(err)
		}
		if err := service.Put(ctx, "alpha", student.ID, documentID, media); err != nil {
			t.Fatal(err)
		}
		loaded, err := service.Find(ctx, "alpha", student.ID, documentID)
		if err != nil || !bytes.Equal(loaded.Data, media.Data) {
			t.Fatalf("find: %+v, %v", loaded, err)
		}
	}
	if err := service.Put(ctx, "alpha", student.ID, "missing", media); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("missing metadata: %v", err)
	}
	if err := service.Put(ctx, "beta", student.ID, "", media); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("cross-centre put: %v", err)
	}
	loadedMetadata, err := stores.StudentDocuments.Find(ctx, "alpha", student.ID)
	if err != nil || !reflect.DeepEqual(loadedMetadata.Documents, metadata.Documents) {
		t.Fatalf("metadata changed: %+v, %v", loadedMetadata, err)
	}
	if err := service.Delete(ctx, "alpha", student.ID, ""); err != nil {
		t.Fatal(err)
	}
	if err := service.Delete(ctx, "alpha", student.ID, ""); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("missing delete: %v", err)
	}
	metadata.Documents = nil
	if err := stores.StudentDocuments.Replace(ctx, "alpha", metadata); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Find(ctx, "alpha", student.ID, "front"); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("removed metadata find: %v", err)
	}
	if err := service.Delete(ctx, "alpha", student.ID, "front"); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("removed metadata delete: %v", err)
	}
	if err := stores.Students.Delete(ctx, "alpha", student.ID); err != nil {
		t.Fatal(err)
	}
	var count int
	if err := db.db.QueryRow(`SELECT COUNT(*) FROM student_document_images WHERE centre_id = ? AND student_id = ?`, "alpha", student.ID).Scan(&count); err != nil || count != 0 {
		t.Fatalf("student media cascade: count=%d, err=%v", count, err)
	}
}
