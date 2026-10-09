package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"time"

	"github.com/joho/godotenv"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"

	"omniscience/adapters/google"
	"omniscience/adapters/httpapi"
	"omniscience/adapters/mysql"
	"omniscience/adapters/tesseract"
	"omniscience/domain"
	"omniscience/telemetry"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	if err := run(); err != nil {
		slog.Error("api stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	_ = godotenv.Load()
	dsn := os.Getenv("OMNISCIENCE_MYSQL_DSN")
	audience := os.Getenv("GOOGLE_CLIENT_ID")
	if dsn == "" || audience == "" {
		return fmt.Errorf("OMNISCIENCE_MYSQL_DSN and GOOGLE_CLIENT_ID are required")
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	shutdownTelemetry, err := telemetry.Start(ctx)
	if err != nil {
		return err
	}
	defer func() {
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := shutdownTelemetry(shutdown); err != nil {
			slog.Error("telemetry shutdown", "error", err)
		}
	}()
	db := mysql.NewDB(dsn)
	if err := db.Open(); err != nil {
		return err
	}
	defer db.Close()
	stores := mysql.NewStores(db)
	if err := (mysql.Bootstrap{Email: os.Getenv("OMNISCIENCE_BOOTSTRAP_EMAIL"), Name: os.Getenv("OMNISCIENCE_BOOTSTRAP_NAME"), CentreID: os.Getenv("OMNISCIENCE_BOOTSTRAP_CENTRE_ID"), CentreName: os.Getenv("OMNISCIENCE_BOOTSTRAP_CENTRE_NAME")}).Run(ctx, stores); err != nil {
		return err
	}
	address := os.Getenv("OMNISCIENCE_LISTEN_ADDR")
	if address == "" {
		address = ":8080"
	}
	reader, err := tesseract.NewDocumentReader()
	if err != nil {
		return fmt.Errorf("configure Tesseract OCR: %w", err)
	}
	handler := httpapi.New(stores, &google.Verifier{Audience: audience}, mysql.NewPrincipalService(db), mysql.NewIdempotencyService(db), mysql.NewCentreDataService(stores))
	handler.Scans = domain.ScanService{Reader: reader}
	server := &http.Server{Addr: address, Handler: otelhttp.NewHandler(handler, "api"), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdown); err != nil {
			slog.Error("http shutdown", "error", err)
		}
	}()
	slog.Info("api listening", "address", address)
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
