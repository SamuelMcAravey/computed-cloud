export type ResourceParameter = {
  id: string;
  label: string;
  description?: string;
  type: "string" | "identifier" | "integer" | "dateTime";
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  sensitive?: boolean;
  escape?: "none" | "sql-string" | "powershell-single-quoted" | "integer";
};

export type SnippetResource = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  language: string;
  languageLabel: string;
  safety: "Read-only" | "Review before running" | "Changes data or configuration";
  template: string;
  parameters: ResourceParameter[];
  notes: string[];
};

export const snippetResources: SnippetResource[] = [
  {
    slug: "sql-server-object-dossier",
    title: "SQL Server object dossier",
    summary:
      "Generate a read-only catalog query for one table or view, including columns, indexes, and relationships.",
    category: "SQL Server",
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    parameters: [
      {
        id: "schemaName",
        label: "Schema",
        description: "Schema that owns the table or view.",
        type: "identifier",
        defaultValue: "dbo",
        required: true,
        escape: "sql-string",
      },
      {
        id: "objectName",
        label: "Object name",
        description: "Exact table or view name.",
        type: "identifier",
        defaultValue: "Users",
        required: true,
        escape: "sql-string",
      },
    ],
    template: `DECLARE @SchemaName sysname = N'{{schemaName}}';
DECLARE @ObjectName sysname = N'{{objectName}}';
DECLARE @ObjectId int = OBJECT_ID(QUOTENAME(@SchemaName) + N'.' + QUOTENAME(@ObjectName));

IF @ObjectId IS NULL
BEGIN
    THROW 50000, 'The requested table or view was not found.', 1;
END;

SELECT
    s.name AS SchemaName,
    o.name AS ObjectName,
    o.type_desc AS ObjectType,
    o.create_date AS CreatedAt,
    o.modify_date AS ModifiedAt
FROM sys.objects AS o
INNER JOIN sys.schemas AS s ON s.schema_id = o.schema_id
WHERE o.object_id = @ObjectId;

SELECT
    c.column_id AS ColumnOrder,
    c.name AS ColumnName,
    t.name AS DataType,
    c.max_length AS MaxLength,
    c.precision AS [Precision],
    c.scale AS Scale,
    c.is_nullable AS IsNullable,
    c.is_identity AS IsIdentity,
    dc.definition AS DefaultDefinition
FROM sys.columns AS c
INNER JOIN sys.types AS t ON t.user_type_id = c.user_type_id
LEFT JOIN sys.default_constraints AS dc ON dc.object_id = c.default_object_id
WHERE c.object_id = @ObjectId
ORDER BY c.column_id;

SELECT
    i.name AS IndexName,
    i.type_desc AS IndexType,
    i.is_unique AS IsUnique,
    i.is_primary_key AS IsPrimaryKey,
    ic.key_ordinal AS KeyOrder,
    c.name AS ColumnName,
    ic.is_included_column AS IsIncludedColumn
FROM sys.indexes AS i
INNER JOIN sys.index_columns AS ic
    ON ic.object_id = i.object_id
   AND ic.index_id = i.index_id
INNER JOIN sys.columns AS c
    ON c.object_id = ic.object_id
   AND c.column_id = ic.column_id
WHERE i.object_id = @ObjectId
  AND i.is_hypothetical = 0
ORDER BY i.index_id, ic.key_ordinal, ic.index_column_id;

SELECT
    fk.name AS ForeignKeyName,
    OBJECT_SCHEMA_NAME(fk.parent_object_id) AS FromSchema,
    OBJECT_NAME(fk.parent_object_id) AS FromObject,
    pc.name AS FromColumn,
    OBJECT_SCHEMA_NAME(fk.referenced_object_id) AS ToSchema,
    OBJECT_NAME(fk.referenced_object_id) AS ToObject,
    rc.name AS ToColumn
FROM sys.foreign_keys AS fk
INNER JOIN sys.foreign_key_columns AS fkc ON fkc.constraint_object_id = fk.object_id
INNER JOIN sys.columns AS pc
    ON pc.object_id = fkc.parent_object_id
   AND pc.column_id = fkc.parent_column_id
INNER JOIN sys.columns AS rc
    ON rc.object_id = fkc.referenced_object_id
   AND rc.column_id = fkc.referenced_column_id
WHERE fk.parent_object_id = @ObjectId
   OR fk.referenced_object_id = @ObjectId
ORDER BY fk.name, fkc.constraint_column_id;`,
    notes: [
      "The query reads SQL Server catalog views and does not modify the selected database.",
      "Metadata visibility still depends on the permissions of the connected identity.",
      "Review the selected SSMS connection before running generated SQL.",
    ],
  },
];
