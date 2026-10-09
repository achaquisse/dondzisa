FROM golang:1.26-bookworm AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/omniscience ./cmd

FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tesseract-ocr tesseract-ocr-por tesseract-ocr-eng \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /out/omniscience /usr/local/bin/omniscience
ENV TESSERACT_LANGUAGES=por+eng
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/omniscience"]
