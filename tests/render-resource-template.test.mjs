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
