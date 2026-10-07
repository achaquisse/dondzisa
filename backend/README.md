# Omniscience Management Backend

**Status:** This repository contains Go domain models, application calculations, and a MySQL persistence adapter. It does **not** yet contain an HTTP server, executable entry point, Google token verifier, or OCR adapter. The API described in `../openapi.yaml` cannot be started or called yet; `go run .` will not launch a service.

## Requirements

- Go 1.26 or a Go installation that can download the Go 1.26 toolchain automatically.
- MySQL for the database integration tests. A MySQL 8.4 instance is the intended target.

## Build and test

Run from this directory:

```sh
go mod download
go build ./...
go test ./...
go vet ./...
```

Unit tests run without a database. The MySQL integration tests skip themselves unless `OMNISCIENCE_TEST_MYSQL_DSN` is set.

## MySQL integration tests

Provide a DSN for a MySQL account with permission to create and drop databases, then run the adapter tests:

```sh
export OMNISCIENCE_TEST_MYSQL_DSN='user:password@tcp(127.0.0.1:3306)/mysql'
go test -v ./src/adapters/mysql
```

Each test creates a uniquely named temporary database, runs the schema migration, and drops that database during cleanup. Use a dedicated test account and server; do not point these tests at production. The DSN's database must already exist so the test can connect before creating its temporary database.

## Code layout

- `src/domain`: resource types, business rules, and persistence/service interfaces.
- `src/application/insight`: derived views, charges, dashboards, and reports.
- `src/adapters/mysql`: MySQL stores, migration, authentication records, auditing, and integration tests.

There is currently no command for starting an API server. Running the OpenAPI service requires the HTTP and authentication adapters and a composition entry point to be implemented first.
