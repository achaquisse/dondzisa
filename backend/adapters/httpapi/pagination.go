package httpapi

import (
	"net/http"
	"omniscience/application/insight"
	"omniscience/domain"
	"strconv"
	"strings"
)

func parsePage(r *http.Request, allowed map[string]bool) (int, int, insight.Query, error) {
	q := insight.Query{Filters: map[string][]string{}}
	params := r.URL.Query()
	for name, values := range params {
		if len(values) != 1 {
			return 0, 0, q, domain.Errorf(domain.EINVALID, "Query parameter %q must occur once.", name)
		}
		switch name {
		case "offset", "limit":
		case "q":
			if !allowed[name] || len(values[0]) > 100 {
				return 0, 0, q, domain.Errorf(domain.EINVALID, "Query parameter %q is not supported.", name)
			}
			q.Search = values[0]
		case "sort":
			if !allowed[name] || len(values[0]) > 300 {
				return 0, 0, q, domain.Errorf(domain.EINVALID, "Query parameter %q is not supported.", name)
			}
			var err error
			q.Sort, err = insight.ParseSort(values[0])
			if err != nil {
				return 0, 0, q, err
			}
		default:
			if !allowed[name] || len(values[0]) > 6000 {
				return 0, 0, q, domain.Errorf(domain.EINVALID, "Query parameter %q is not supported.", name)
			}
			q.Filters[name] = strings.Split(values[0], ",")
			if len(q.Filters[name]) > 50 {
				return 0, 0, q, domain.Errorf(domain.EINVALID, "Too many filter values.")
			}
			for _, value := range q.Filters[name] {
				if len(value) > 120 {
					return 0, 0, q, domain.Errorf(domain.EINVALID, "Filter value is too long.")
				}
			}
		}
	}
	offset, limit := 0, 100
	for name, target := range map[string]*int{"offset": &offset, "limit": &limit} {
		if raw := params.Get(name); raw != "" {
			n, err := strconv.Atoi(raw)
			if err != nil || n < 0 || n > 1<<31-1 || name == "limit" && (n < 1 || n > 500) {
				return 0, 0, q, domain.Errorf(domain.EINVALID, "Invalid %s.", name)
			}
			*target = n
		} else if _, ok := params[name]; ok {
			return 0, 0, q, domain.Errorf(domain.EINVALID, "Invalid %s.", name)
		}
	}
	return offset, limit, q, nil
}

func page(w http.ResponseWriter, r *http.Request, items any, total, offset, limit int) {
	origin := "http://" + r.Host
	if r.TLS != nil {
		origin = "https://" + r.Host
	}
	link := func(at int) string {
		copyURL := *r.URL
		params := copyURL.Query()
		params.Set("offset", strconv.Itoa(at))
		params.Set("limit", strconv.Itoa(limit))
		copyURL.RawQuery = params.Encode()
		return origin + copyURL.String()
	}
	last := 0
	if total > 0 {
		last = (total - 1) / limit * limit
	}
	result := map[string]any{"self": link(offset), "first": link(0), "last": link(last), "offset": offset, "limit": limit, "total": total, "items": items}
	if offset > 0 {
		result["prev"] = link(max(0, offset-limit))
	}
	if offset < total && limit < total-offset {
		result["next"] = link(offset + limit)
	}
	respond(w, http.StatusOK, result)
}
