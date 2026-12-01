import { parseSort, RESERVED_LIST_PARAMS } from "./listViews.ts";
import type { ListQuery, ListView } from "./listViews.ts";
import { MAX_SEARCH_LENGTH } from "./inputRules.ts";
import type { WireItem } from "./resources.ts";

export const DEFAULT_PAGE_LIMIT = 100;
export const MAX_PAGE_LIMIT = 500;
export const MAX_SORT_LENGTH = 300;
export const MAX_FILTER_VALUES = 50;
export const MAX_FILTER_LENGTH = 120;

export type ListRequest = { limit: number; offset: number; query: ListQuery };

/** Validates the paging, sort, search and filter parameters of a list call. */
export function parseListRequest(
  params: URLSearchParams,
  view: ListView | undefined,
): ListRequest | { error: string } {
  const rawLimit = params.get("limit");
  const limit = rawLimit === null ? DEFAULT_PAGE_LIMIT : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_LIMIT)
    return {
      error: `limit must be an integer between 1 and ${MAX_PAGE_LIMIT}.`,
    };
  const rawOffset = params.get("offset");
  const offset = rawOffset === null ? 0 : Number(rawOffset);
  if (!Number.isInteger(offset) || offset < 0)
    return { error: "offset must be a non-negative integer." };
  if ((params.get("sort") ?? "").length > MAX_SORT_LENGTH)
    return { error: `sort must have at most ${MAX_SORT_LENGTH} characters.` };
  const sort = parseSort(params.get("sort"), view);
  if (typeof sort === "string") return { error: sort };
  const filters: ListQuery["filters"] = {};
  for (const [name, value] of params) {
    if (RESERVED_LIST_PARAMS.includes(name)) continue;
    if (!view?.filters[name])
      return { error: `Query parameter "${name}" is not supported.` };
    const values = value.split(",");
    if (
      values.length > MAX_FILTER_VALUES ||
      values.some((item) => item.length > MAX_FILTER_LENGTH)
    )
      return {
        error: `${name} accepts at most ${MAX_FILTER_VALUES} values of at most ${MAX_FILTER_LENGTH} characters.`,
      };
    filters[name] = values;
  }
  const q = params.get("q") ?? "";
  if (q.length > MAX_SEARCH_LENGTH)
    return { error: `q must have at most ${MAX_SEARCH_LENGTH} characters.` };
  if (q && !view?.search)
    return { error: `Query parameter "q" is not supported.` };
  return { limit, offset, query: { sort, q, filters } };
}

/** Builds a list page with navigation links relative to `url`. */
export function buildPage(
  url: URL,
  items: WireItem[],
  total: number,
  { limit, offset }: Pick<ListRequest, "limit" | "offset">,
  format: (url: URL) => string = (link) => link.toString(),
) {
  const link = (at: number) => {
    const next = new URL(url);
    next.searchParams.set("offset", String(at));
    next.searchParams.set("limit", String(limit));
    return format(next);
  };
  const lastOffset = total ? Math.floor((total - 1) / limit) * limit : 0;
  const page: Record<string, unknown> = {
    self: link(offset),
    first: link(0),
    last: link(lastOffset),
    offset,
    limit,
    total,
    items,
  };
  if (offset > 0) page.prev = link(Math.max(0, offset - limit));
  if (offset + limit < total) page.next = link(offset + limit);
  return page;
}
