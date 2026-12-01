export function css(value) {
  if (typeof value !== "string") return value;

  return Object.fromEntries(
    value.split(";").flatMap((declaration) => {
      const separator = declaration.indexOf(":");
      if (separator < 0) return [];
      const property = declaration.slice(0, separator).trim();
      const name = property.startsWith("--")
        ? property
        : property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      return [[name, declaration.slice(separator + 1).trim()]];
    }),
  );
}
