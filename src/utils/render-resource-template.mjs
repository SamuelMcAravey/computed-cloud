const TOKEN_PATTERN = /\{\{\s*([A-Za-z][A-Za-z0-9_-]*)\s*\}\}/g;
const CONDITIONAL_PATTERN =
  /\{\{#if\s+([A-Za-z][A-Za-z0-9_-]*)(?::([^}]+))?\s*\}\}([\s\S]*?)\{\{\/if\}\}/g;

const quoteSqlIdentifier = (value) =>
  value
    .trim()
    .split(".")
    .filter(Boolean)
    .map((part) => "[" + part.replaceAll("]", "]]") + "]")
    .join(".");

const escapeValue = (value, mode) => {
  switch (mode) {
    case "sql-string":
    case "powershell-single-quoted":
      return value.replaceAll("'", "''");
    case "shell-single-quoted":
      return value.replaceAll("'", "'\"'\"'");
    case "sql-identifier":
      return quoteSqlIdentifier(value);
    case "sql-identifier-list":
      return value
        .split(",")
        .map(quoteSqlIdentifier)
        .filter(Boolean)
        .join(", ");
    case "integer":
      return /^-?\d+$/.test(value.trim()) ? value.trim() : "";
    default:
      return value;
  }
};

export const getDefaultValues = (parameters = []) =>
  Object.fromEntries(
    parameters.map((parameter) => [parameter.id, parameter.defaultValue ?? ""]),
  );

export const renderResourceTemplate = (template, parameters = [], values = {}) => {
  const parameterById = new Map(
    parameters.map((parameter) => [parameter.id, parameter]),
  );

  const withConditionals = template.replace(
    CONDITIONAL_PATTERN,
    (_block, parameterId, expectedValue, body) => {
      const rawValue = String(
        values[parameterId] ?? parameterById.get(parameterId)?.defaultValue ?? "",
      );
      const include = expectedValue === undefined
        ? rawValue.trim().length > 0
        : rawValue === expectedValue.trim();
      return include ? body : "";
    },
  );

  return withConditionals.replace(TOKEN_PATTERN, (token, parameterId) => {
    const parameter = parameterById.get(parameterId);
    if (!parameter) return token;

    const rawValue = values[parameterId] ?? parameter.defaultValue ?? "";
    return escapeValue(String(rawValue), parameter.escape);
  });
};

export const findMissingRequiredParameters = (parameters = [], values = {}) =>
  parameters
    .filter((parameter) => parameter.required)
    .filter((parameter) => {
      const value = values[parameter.id] ?? parameter.defaultValue ?? "";
      return String(value).trim().length === 0;
    })
    .map((parameter) => parameter.label);
