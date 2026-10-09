package mysql

import (
	"context"
	"database/sql"
	"errors"

	"omniscience/domain"
)

type studentMediaService struct {
	db *DB
}

func NewStudentMediaService(db *DB) domain.StudentMediaService {
	return &studentMediaService{db: db}
}

func (s *studentMediaService) lockOwner(ctx context.Context, tx *sql.Tx, centreID, studentID, documentID string) error {
	var id string
	err := tx.QueryRowContext(ctx, `SELECT id FROM students WHERE centre_id = ? AND id = ? FOR UPDATE`, centreID, studentID).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Errorf(domain.ENOTFOUND, "Student not found.")
	}
	if err != nil || documentID == "" {
		return err
	}
	err = tx.QueryRowContext(ctx, `SELECT id FROM student_documents WHERE centre_id = ? AND id = ? FOR UPDATE`, centreID, studentID).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Errorf(domain.ENOTFOUND, "Document not found.")
	}
	if err != nil {
		return err
	}
	err = tx.QueryRowContext(ctx, `SELECT document_id FROM student_document_files WHERE centre_id = ? AND owner_id = ? AND document_id = ? LIMIT 1 FOR UPDATE`, centreID, studentID, documentID).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Errorf(domain.ENOTFOUND, "Document not found.")
	}
	return err
}

func studentMediaTable(documentID string) string {
	if documentID == "" {
		return "student_photos"
	}
	return "student_document_images"
}

func studentMediaWhere(centreID, studentID, documentID string) (string, []any) {
	where := "centre_id = ? AND student_id = ?"
	args := []any{centreID, studentID}
	if documentID != "" {
		where += " AND document_id = ?"
		args = append(args, documentID)
	}
	return where, args
}

func (s *studentMediaService) Find(ctx context.Context, centreID, studentID, documentID string) (*domain.StudentMedia, error) {
	var media domain.StudentMedia
	err := s.db.inTx(ctx, func(tx *sql.Tx) error {
		if err := s.lockOwner(ctx, tx, centreID, studentID, documentID); err != nil {
			return err
		}
		where, args := studentMediaWhere(centreID, studentID, documentID)
		err := tx.QueryRowContext(ctx, "SELECT data, content_type FROM "+studentMediaTable(documentID)+" WHERE "+where, args...).Scan(&media.Data, &media.ContentType)
		if errors.Is(err, sql.ErrNoRows) {
			return domain.Errorf(domain.ENOTFOUND, "Student media not found.")
		}
		return err
	})
	if err != nil {
		return nil, err
	}
	return &media, nil
}

func (s *studentMediaService) Put(ctx context.Context, centreID, studentID, documentID string, media *domain.StudentMedia) error {
	if err := media.Validate(); err != nil {
		return err
	}
	return s.db.inTx(ctx, func(tx *sql.Tx) error {
		if err := s.lockOwner(ctx, tx, centreID, studentID, documentID); err != nil {
			return err
		}
		columns := "centre_id, student_id, data, content_type"
		args := []any{centreID, studentID, media.Data, media.ContentType}
		if documentID != "" {
			columns += ", document_id"
			args = append(args, documentID)
		}
		_, err := tx.ExecContext(ctx, "INSERT INTO "+studentMediaTable(documentID)+" ("+columns+") VALUES ("+placeholders(len(args))+") ON DUPLICATE KEY UPDATE data = VALUES(data), content_type = VALUES(content_type)", args...)
		return translate(err)
	})
}

func (s *studentMediaService) Delete(ctx context.Context, centreID, studentID, documentID string) error {
	return s.db.inTx(ctx, func(tx *sql.Tx) error {
		if err := s.lockOwner(ctx, tx, centreID, studentID, documentID); err != nil {
			return err
		}
		where, args := studentMediaWhere(centreID, studentID, documentID)
		result, err := tx.ExecContext(ctx, "DELETE FROM "+studentMediaTable(documentID)+" WHERE "+where, args...)
		if err != nil {
			return err
		}
		count, err := result.RowsAffected()
		if err == nil && count == 0 {
			return domain.Errorf(domain.ENOTFOUND, "Student media not found.")
		}
		return err
	})
}

type studentMediaDocuments struct {
	*table[domain.StudentDocuments, *domain.StudentDocuments]
}

func (s *studentMediaDocuments) Replace(ctx context.Context, centreID string, value *domain.StudentDocuments) error {
	return s.db.inTx(ctx, func(tx *sql.Tx) error {
		txCtx := context.WithValue(ctx, transactionKey{}, tx)
		if err := s.table.Replace(txCtx, centreID, value); err != nil {
			return err
		}
		_, err := tx.ExecContext(ctx, `DELETE m FROM student_document_images m WHERE m.centre_id = ? AND m.student_id = ? AND NOT EXISTS (SELECT 1 FROM student_document_files f WHERE f.centre_id = m.centre_id AND f.owner_id = m.student_id AND f.document_id = m.document_id)`, centreID, value.ID)
		return err
	})
}
