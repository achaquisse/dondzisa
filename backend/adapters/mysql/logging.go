package mysql

import (
	"context"
	"log/slog"
	"strings"
	"time"

	"gorm.io/gorm/logger"
)

type queryLogger struct {
	logger.Interface
}

func (l queryLogger) LogMode(level logger.LogLevel) logger.Interface {
	return l
}

func (l queryLogger) Trace(ctx context.Context, begin time.Time, statement func() (string, int64), err error) {
	query, rows := statement()
	operation := "unknown"
	if fields := strings.Fields(query); len(fields) > 0 {
		operation = strings.ToUpper(fields[0])
	}
	fields := []any{"operation", operation, "duration_ms", float64(time.Since(begin).Microseconds()) / 1000, "rows", rows}
	if err != nil {
		fields = append(fields, "error", err)
		slog.ErrorContext(ctx, "database operation", fields...)
		return
	}
	slog.InfoContext(ctx, "database operation", fields...)
}
