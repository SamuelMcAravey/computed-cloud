import assert from "node:assert/strict";
import test from "node:test";
import {
  findMissingRequiredParameters,
  getDefaultValues,
  renderResourceTemplate,
} from "../src/utils/render-resource-template.mjs";

const parameters = [
  {
    id: "schemaName",
    label: "Schema",
    defaultValue: "dbo",
    required: true,
    escape: "sql-string",
  },
  {
    id: "objectName",
    label: "Object",
    required: true,
    escape: "sql-string",
  },
];

test("uses defaults and replaces declared tokens", () => {
  const values = { objectName: "Users" };
  const result = renderResourceTemplate(
    "SELECT '{{schemaName}}.{{objectName}}';",
    parameters,
    values,
  );

  assert.equal(result, "SELECT 'dbo.Users';");
});

test("escapes SQL string values", () => {
  const result = renderResourceTemplate(
    "SELECT N'{{objectName}}';",
    parameters,
    { schemaName: "dbo", objectName: "People's" },
  );

  assert.equal(result, "SELECT N'People''s';");
});

test("escapes PowerShell single-quoted values", () => {
  const result = renderResourceTemplate(
    "$path = '{{filePath}}'",
    [{ id: "filePath", label: "File path", escape: "powershell-single-quoted" }],
    { filePath: "C:\\People's Files\\tool.exe" },
  );

  assert.equal(result, "$path = 'C:\\People''s Files\\tool.exe'");
});

test("removes invalid integer input from generated output", () => {
  const result = renderResourceTemplate(
    "SELECT TOP ({{maxResults}}) 1;",
    [{ id: "maxResults", label: "Maximum rows", escape: "integer" }],
    { maxResults: "100; DROP TABLE Users" },
  );

  assert.equal(result, "SELECT TOP () 1;");
});

test("quotes multipart SQL identifiers and identifier lists", () => {
  const result = renderResourceTemplate(
    "SELECT {{columns}} FROM {{tableName}};",
    [
      { id: "columns", label: "Columns", escape: "sql-identifier-list" },
      { id: "tableName", label: "Table", escape: "sql-identifier" },
    ],
    { columns: "Company, Record]Id", tableName: "reporting.Import Rows" },
  );

  assert.equal(
    result,
    "SELECT [Company], [Record]]Id] FROM [reporting].[Import Rows];",
  );
});

test("renders truthy and exact-value conditional blocks", () => {
  const template = [
    "start",
    "{{#if filter}}WHERE {{filter}}{{/if}}",
    "{{#if mode:full}}details{{/if}}",
    "end",
  ].join("\n");
  const conditionParameters = [
    { id: "filter", label: "Filter" },
    { id: "mode", label: "Mode", defaultValue: "full" },
  ];

  assert.equal(
    renderResourceTemplate(template, conditionParameters, { filter: "Id > 10" }),
    "start\nWHERE Id > 10\ndetails\nend",
  );
  assert.equal(
    renderResourceTemplate(template, conditionParameters, { filter: "", mode: "summary" }),
    "start\n\n\nend",
  );
});

test("escapes POSIX shell single-quoted values", () => {
  const result = renderResourceTemplate(
    "git show '{{revision}}'",
    [{ id: "revision", label: "Revision", escape: "shell-single-quoted" }],
    { revision: "sam's-work" },
  );

  assert.equal(result, "git show 'sam'\"'\"'s-work'");
});

test("leaves undeclared tokens visible", () => {
  const result = renderResourceTemplate("SELECT '{{unknown}}';", parameters, {});
  assert.equal(result, "SELECT '{{unknown}}';");
});

test("reports missing required values", () => {
  assert.deepEqual(
    findMissingRequiredParameters(parameters, { schemaName: "dbo", objectName: "" }),
    ["Object"],
  );
});

test("returns a default-value map", () => {
  assert.deepEqual(getDefaultValues(parameters), {
    schemaName: "dbo",
    objectName: "",
  });
});
