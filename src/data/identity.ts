import type { WriteOperation } from "./resources.ts";

export type IdMap = ReadonlyMap<string, string>;

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const orderedEntries = (map: IdMap) =>
  [...map.entries()].sort(([a], [b]) => b.length - a.length);

export function replaceIds(value: string, map: IdMap): string {
  if (!map.size) return value;
  let result = value;
  for (const [from, to] of orderedEntries(map))
    if (result.includes(from)) result = result.split(from).join(to);
  return result;
}

export function translateIds<T>(value: T, map: IdMap): T {
  if (!map.size) return value;
  if (typeof value === "string") return replaceIds(value, map) as T;
  if (Array.isArray(value))
    return value.map((item) => translateIds(item, map)) as T;
  if (isPlainObject(value))
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        replaceIds(key, map),
        translateIds(item, map),
      ]),
    ) as T;
  return value;
}

export function renameIdsInPlace(target: unknown, map: IdMap) {
  if (!map.size) return;
  if (Array.isArray(target)) {
    target.forEach((item, index) => {
      if (typeof item === "string") target[index] = replaceIds(item, map);
      else renameIdsInPlace(item, map);
    });
    return;
  }
  if (!isPlainObject(target)) return;
  for (const key of Object.keys(target)) {
    const item = target[key];
    const renamed = replaceIds(key, map);
    const value =
      typeof item === "string"
        ? replaceIds(item, map)
        : (renameIdsInPlace(item, map), item);
    if (renamed !== key) delete target[key];
    target[renamed] = value;
  }
}

export function translateOperation(
  operation: WriteOperation,
  map: IdMap,
): WriteOperation {
  if (!map.size) return operation;
  const path = replaceIds(operation.path, map);
  if (operation.method === "DELETE") return { ...operation, path };
  if ("kind" in operation && operation.kind === "image")
    return { ...operation, path };
  if (operation.method === "PUT")
    return { ...operation, path, body: translateIds(operation.body, map) };
  return {
    ...operation,
    path,
    target: replaceIds(operation.target, map),
    body: translateIds(operation.body, map),
  };
}
