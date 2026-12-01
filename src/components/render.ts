export function display(value) {
  return value == null || typeof value === "boolean" ? null : String(value);
}
