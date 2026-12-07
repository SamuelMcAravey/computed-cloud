const TOKEN_PATTERN = /\{\{\s*([A-Za-z][A-Za-z0-9_-]*)\s*\}\}/g;

const escapeValue = (value, mode) => {
  switch (mode) {
    case "sql-string":
    case "powershell-single-quoted":
      return value.replaceAll("'", "''");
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

  return template.replace(TOKEN_PATTERN, (token, parameterId) => {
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
