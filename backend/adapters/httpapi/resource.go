package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"omniscience/domain"
	"strings"
)

func resourceRoute[T any, P interface {
	*T
	domain.Item
}](name string, scoped, readOnly bool, s *Server, store domain.Store[T]) route {
	return route{scoped: scoped, readOnly: readOnly, serve: func(w http.ResponseWriter, r *http.Request, centreID, id, resource string) {
		ctx := r.Context()
		if id == "" {
			switch r.Method {
			case http.MethodGet:
				offset, limit, query, err := parsePage(r, listParams(name))
				if err != nil {
					writeError(w, err)
					return
				}
				items, total, err := store.List(ctx, centreID, domain.All)
				if err == nil && name == domain.CollectionCentres {
					principal, _ := ctx.Value(principalKey{}).(*domain.Principal)
					visible := make([]*T, 0, len(items))
					for _, item := range items {
						if principal != nil {
							if _, ok := principal.RoleIn(P(item).ItemID()); ok {
								visible = append(visible, item)
							}
						}
					}
					items = visible
				}
				if err == nil {
					items, err = filterItems(s, ctx, name, centreID, items, query)
					total = len(items)
				}
				if err != nil {
					writeError(w, err)
					return
				}
				if name == domain.CollectionClasses && len(items) > 0 {
					capacities, err := s.roomCapacities(ctx, centreID)
					if err != nil {
						writeError(w, err)
						return
					}
					for _, item := range items {
						applyRoomCapacity(item, capacities)
					}
				}
				start := min(offset, len(items))
				page(w, r, items[start:min(start+limit, len(items))], total, offset, limit)
			case http.MethodPost:
				if len(r.URL.Query()) != 0 {
					writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
					return
				}
				item, err := bodyItem[T](r, "", centreID, nil)
				if err == nil && name == domain.CollectionClasses {
					var capacities map[string]*int
					capacities, err = s.roomCapacities(ctx, centreID)
					if err == nil {
						applyRoomCapacity(item, capacities)
					}
				}
				if err != nil {
					writeError(w, err)
					return
				}
				key := r.Header.Get("Idempotency-Key")
				if len(key) > 128 {
					writeError(w, domain.Errorf(domain.EINVALID, "Invalid Idempotency-Key."))
					return
				}
				create := func(ctx context.Context) (*domain.IdempotencyRecord, error) {
					if err := store.Create(ctx, centreID, item); err != nil {
						return nil, err
					}
					location := strings.TrimSuffix(r.URL.Path, "/") + "/" + url.PathEscape(P(item).ItemID())
					body, err := json.Marshal(item)
					return &domain.IdempotencyRecord{Status: http.StatusCreated, Location: location, Body: body}, err
				}
				var record *domain.IdempotencyRecord
				if key != "" && s.Idempotency != nil {
					record, err = s.Idempotency.RunIdempotent(ctx, r.URL.Path, key, create)
				} else {
					record, err = create(ctx)
				}
				if err != nil {
					writeError(w, err)
					return
				}
				w.Header().Set("Location", record.Location)
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(record.Status)
				_, _ = w.Write(record.Body)
			default:
				methodNotAllowed(w, "GET, POST")
			}
			return
		}
		switch r.Method {
		case http.MethodGet:
			if len(r.URL.Query()) != 0 {
				writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
				return
			}
			item, err := store.Find(ctx, centreID, id)
			if err != nil {
				writeError(w, err)
				return
			}
			if name == domain.CollectionClasses {
				capacities, err := s.roomCapacities(ctx, centreID)
				if err != nil {
					writeError(w, err)
					return
				}
				applyRoomCapacity(item, capacities)
			}
			respond(w, http.StatusOK, item)
		case http.MethodPut, http.MethodPatch:
			current, err := store.Find(ctx, centreID, id)
			if err != nil {
				writeError(w, err)
				return
			}
			item, err := bodyItem[T](r, id, centreID, current)
			if err == nil && name == domain.CollectionClasses {
				var capacities map[string]*int
				capacities, err = s.roomCapacities(ctx, centreID)
				if err == nil {
					applyRoomCapacity(item, capacities)
				}
			}
			if err == nil {
				err = store.Replace(ctx, centreID, item)
			}
			if err != nil {
				writeError(w, err)
				return
			}
			respond(w, http.StatusOK, item)
		case http.MethodDelete:
			if err := store.Delete(ctx, centreID, id); err != nil {
				writeError(w, err)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		default:
			methodNotAllowed(w, "GET, PUT, PATCH, DELETE")
		}
	}}
}

func (s *Server) roomCapacities(ctx context.Context, centreID string) (map[string]*int, error) {
	rooms, _, err := s.Stores.Rooms.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	capacities := make(map[string]*int, len(rooms))
	for _, room := range rooms {
		capacities[room.Name] = room.Capacity
	}
	return capacities, nil
}

func applyRoomCapacity[T any](item *T, capacities map[string]*int) {
	if class, ok := any(item).(*domain.Class); ok {
		if capacity, exists := capacities[class.Room]; exists {
			class.Capacity = capacity
		}
	}
}
