package httpapi

import (
	"log/slog"
	"net/http"
	"strconv"

	"github.com/felixge/httpsnoop"
	"github.com/go-chi/chi/v5"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
	"go.opentelemetry.io/otel/trace"
)

func requestObservability(next http.Handler) http.Handler {
	meter := otel.Meter("omniscience/api")
	requests, _ := meter.Int64Counter("api.requests")
	duration, _ := meter.Float64Histogram("api.duration", metric.WithUnit("s"))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		result := httpsnoop.CaptureMetrics(next, w, r)
		route := chi.RouteContext(r.Context()).RoutePattern()
		if route == "" {
			route = "unmatched"
		}
		name := r.Method + " " + route
		span := trace.SpanFromContext(r.Context())
		span.SetName(name)
		span.SetAttributes(attribute.String("http.route", route))
		attrs := metric.WithAttributes(attribute.String("http.route", route), attribute.String("http.request.method", r.Method), attribute.String("http.response.status_code", strconv.Itoa(result.Code)))
		requests.Add(r.Context(), 1, attrs)
		duration.Record(r.Context(), result.Duration.Seconds(), attrs)
		slog.InfoContext(r.Context(), "api request", "method", r.Method, "route", route, "status", result.Code, "duration_ms", float64(result.Duration.Microseconds())/1000, "flow_id", w.Header().Get("X-Flow-ID"), "trace_id", span.SpanContext().TraceID().String())
	})
}
