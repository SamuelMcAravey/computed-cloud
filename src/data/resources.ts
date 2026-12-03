export type ResourceSafety =
  | "Read-only"
  | "Review before running"
  | "Changes data or configuration";

export type ResourceParameter = {
  id: string;
  label: string;
  description?: string;
  type: "string" | "identifier" | "integer" | "dateTime" | "choice";
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  sensitive?: boolean;
  options?: Array<{ label: string; value: string }>;
  escape?: "none" | "sql-string" | "powershell-single-quoted" | "integer";
};

export type ResourceProvenance = {
  source: string;
  sourceUrl?: string;
  reviewStatus: "Reviewed" | "Draft";
  lastReviewed: string;
};

export type SnippetResource = {
  kind: "snippet";
  slug: string;
  title: string;
  summary: string;
  category: string;
  subjects: string[];
  language: string;
  languageLabel: string;
  safety: ResourceSafety;
  template: string;
  parameters: ResourceParameter[];
  notes: string[];
  provenance: ResourceProvenance;
  sensitiveWarning?: string;
};

const sqlCatalogProvenance: ResourceProvenance = {
  source: "Microsoft SQL Server catalog and dynamic management view documentation",
  sourceUrl:
    "https://learn.microsoft.com/sql/relational-databases/system-catalog-views/catalog-views-transact-sql",
  reviewStatus: "Reviewed",
  lastReviewed: "2026-12-02",
};

const powerShellProvenance: ResourceProvenance = {
  source: "Microsoft PowerShell documentation",
  sourceUrl: "https://learn.microsoft.com/powershell/",
  reviewStatus: "Reviewed",
  lastReviewed: "2026-12-02",
};

export const snippetResources: SnippetResource[] = [
  {
    kind: "snippet",
    slug: "sql-server-object-dossier",
    title: "SQL Server object dossier",
    summary:
      "Generate a read-only catalog query for one table or view, including columns, indexes, and relationships.",
    category: "SQL Server",
    subjects: ["schema", "metadata", "indexes", "relationships"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: sqlCatalogProvenance,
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
      "Metadata visibility depends on the permissions of the connected identity.",
      "Review the selected SSMS connection before running generated SQL.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-server-schema-finder",
    title: "SQL Server object and column finder",
    summary:
      "Find tables, views, and columns by partial schema, object, or column name without scanning user data.",
    category: "SQL Server",
    subjects: ["schema", "metadata", "discovery"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: sqlCatalogProvenance,
    parameters: [
      { id: "schemaFragment", label: "Schema contains", type: "string", defaultValue: "", escape: "sql-string" },
      { id: "objectFragment", label: "Object contains", type: "string", defaultValue: "", escape: "sql-string" },
      { id: "columnFragment", label: "Column contains", type: "string", defaultValue: "", escape: "sql-string" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "200", required: true, escape: "integer" },
    ],
    template: `DECLARE @SchemaFragment nvarchar(128) = N'{{schemaFragment}}';
DECLARE @ObjectFragment nvarchar(128) = N'{{objectFragment}}';
DECLARE @ColumnFragment nvarchar(128) = N'{{columnFragment}}';

SELECT TOP ({{maxResults}})
    s.name AS SchemaName,
    o.name AS ObjectName,
    o.type_desc AS ObjectType,
    c.column_id AS ColumnOrder,
    c.name AS ColumnName,
    TYPE_NAME(c.user_type_id) AS DataType,
    c.max_length AS MaxLength,
    c.is_nullable AS IsNullable
FROM sys.objects AS o
INNER JOIN sys.schemas AS s ON s.schema_id = o.schema_id
LEFT JOIN sys.columns AS c ON c.object_id = o.object_id
WHERE o.type IN ('U', 'V')
  AND (@SchemaFragment = N'' OR s.name LIKE N'%' + @SchemaFragment + N'%')
  AND (@ObjectFragment = N'' OR o.name LIKE N'%' + @ObjectFragment + N'%')
  AND (@ColumnFragment = N'' OR c.name LIKE N'%' + @ColumnFragment + N'%')
ORDER BY s.name, o.name, c.column_id;`,
    notes: [
      "An empty filter matches every visible object, so keep the row limit bounded.",
      "Catalog results are security-trimmed and may not include objects the current identity cannot see.",
      "The query searches names and metadata only. It does not search table contents.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-server-dependency-impact",
    title: "SQL Server dependency and impact lookup",
    summary:
      "Show catalog-recorded dependencies and dependents for an explicitly named database object.",
    category: "SQL Server",
    subjects: ["dependencies", "impact", "metadata"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: sqlCatalogProvenance,
    parameters: [
      { id: "schemaName", label: "Schema", type: "identifier", defaultValue: "dbo", required: true, escape: "sql-string" },
      { id: "objectName", label: "Object name", type: "identifier", required: true, escape: "sql-string" },
    ],
    template: `DECLARE @SchemaName sysname = N'{{schemaName}}';
DECLARE @ObjectName sysname = N'{{objectName}}';
DECLARE @ObjectId int = OBJECT_ID(QUOTENAME(@SchemaName) + N'.' + QUOTENAME(@ObjectName));

IF @ObjectId IS NULL
BEGIN
    THROW 50000, 'The requested object was not found.', 1;
END;

SELECT
    'Depends on' AS Direction,
    OBJECT_SCHEMA_NAME(d.referencing_id) AS FromSchema,
    OBJECT_NAME(d.referencing_id) AS FromObject,
    COALESCE(d.referenced_schema_name, OBJECT_SCHEMA_NAME(d.referenced_id)) AS ToSchema,
    COALESCE(d.referenced_entity_name, OBJECT_NAME(d.referenced_id)) AS ToObject,
    d.referenced_database_name AS ReferencedDatabase,
    d.is_ambiguous AS IsAmbiguous
FROM sys.sql_expression_dependencies AS d
WHERE d.referencing_id = @ObjectId

UNION ALL

SELECT
    'Depended on by' AS Direction,
    OBJECT_SCHEMA_NAME(d.referencing_id) AS FromSchema,
    OBJECT_NAME(d.referencing_id) AS FromObject,
    COALESCE(d.referenced_schema_name, OBJECT_SCHEMA_NAME(d.referenced_id)) AS ToSchema,
    COALESCE(d.referenced_entity_name, OBJECT_NAME(d.referenced_id)) AS ToObject,
    d.referenced_database_name AS ReferencedDatabase,
    d.is_ambiguous AS IsAmbiguous
FROM sys.sql_expression_dependencies AS d
WHERE d.referenced_id = @ObjectId
ORDER BY Direction, FromSchema, FromObject, ToSchema, ToObject;`,
    notes: [
      "Catalog dependencies are evidence, not complete impact coverage.",
      "Dynamic SQL, application code, external systems, and unresolved cross-database names may be absent.",
      "Encrypted modules and metadata permissions can limit the result.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-server-table-size",
    title: "SQL Server table size and row estimates",
    summary:
      "Report approximate row counts and allocated space from partition metadata without counting every table.",
    category: "SQL Server",
    subjects: ["storage", "rows", "capacity"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: {
      ...sqlCatalogProvenance,
      sourceUrl:
        "https://learn.microsoft.com/sql/relational-databases/system-dynamic-management-views/sys-dm-db-partition-stats-transact-sql",
    },
    parameters: [
      { id: "schemaFragment", label: "Schema contains", type: "string", defaultValue: "", escape: "sql-string" },
      { id: "tableFragment", label: "Table contains", type: "string", defaultValue: "", escape: "sql-string" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "200", required: true, escape: "integer" },
    ],
    template: `DECLARE @SchemaFragment nvarchar(128) = N'{{schemaFragment}}';
DECLARE @TableFragment nvarchar(128) = N'{{tableFragment}}';

SELECT TOP ({{maxResults}})
    s.name AS SchemaName,
    t.name AS TableName,
    SUM(CASE WHEN ps.index_id IN (0, 1) THEN ps.row_count ELSE 0 END) AS ApproximateRows,
    CAST(SUM(ps.reserved_page_count) * 8.0 / 1024 AS decimal(18, 2)) AS ReservedMB,
    CAST(SUM(ps.used_page_count) * 8.0 / 1024 AS decimal(18, 2)) AS UsedMB
FROM sys.tables AS t
INNER JOIN sys.schemas AS s ON s.schema_id = t.schema_id
INNER JOIN sys.dm_db_partition_stats AS ps ON ps.object_id = t.object_id
WHERE (@SchemaFragment = N'' OR s.name LIKE N'%' + @SchemaFragment + N'%')
  AND (@TableFragment = N'' OR t.name LIKE N'%' + @TableFragment + N'%')
GROUP BY s.name, t.name
ORDER BY ReservedMB DESC, s.name, t.name;`,
    notes: [
      "The row count comes from maintained partition metadata and is not an exact COUNT_BIG scan.",
      "Reserved and used space include table and index pages represented by the DMV.",
      "Permissions for dynamic management views vary by SQL Server version and hosting model.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-server-current-activity",
    title: "SQL Server blocking and current activity",
    summary:
      "Inspect active requests, waits, blockers, elapsed time, and current statement text with bounded output.",
    category: "SQL Server",
    subjects: ["blocking", "activity", "performance", "diagnostics"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: {
      ...sqlCatalogProvenance,
      sourceUrl:
        "https://learn.microsoft.com/sql/relational-databases/system-dynamic-management-views/sys-dm-exec-requests-transact-sql",
    },
    sensitiveWarning:
      "SQL text, host names, login names, and application names may contain private operational details.",
    parameters: [
      { id: "databaseName", label: "Database name", description: "Leave empty to include every visible database.", type: "string", defaultValue: "", sensitive: true, escape: "sql-string" },
      { id: "sessionId", label: "Session ID", description: "Use 0 to include every active user session.", type: "integer", defaultValue: "0", required: true, escape: "integer" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "100", required: true, escape: "integer" },
    ],
    template: `DECLARE @DatabaseName sysname = N'{{databaseName}}';
DECLARE @SessionId int = {{sessionId}};

SELECT TOP ({{maxResults}})
    r.session_id AS SessionId,
    r.blocking_session_id AS BlockingSessionId,
    DB_NAME(r.database_id) AS DatabaseName,
    s.login_name AS LoginName,
    s.host_name AS HostName,
    s.program_name AS ProgramName,
    r.status AS RequestStatus,
    r.command AS Command,
    r.wait_type AS WaitType,
    r.wait_time AS WaitMilliseconds,
    r.wait_resource AS WaitResource,
    r.total_elapsed_time AS ElapsedMilliseconds,
    SUBSTRING(
        txt.text,
        (r.statement_start_offset / 2) + 1,
        ((CASE r.statement_end_offset WHEN -1 THEN DATALENGTH(txt.text) ELSE r.statement_end_offset END
          - r.statement_start_offset) / 2) + 1
    ) AS CurrentStatement
FROM sys.dm_exec_requests AS r
INNER JOIN sys.dm_exec_sessions AS s ON s.session_id = r.session_id
OUTER APPLY sys.dm_exec_sql_text(r.sql_handle) AS txt
WHERE s.is_user_process = 1
  AND (@DatabaseName = N'' OR DB_NAME(r.database_id) = @DatabaseName)
  AND (@SessionId = 0 OR r.session_id = @SessionId)
ORDER BY
    CASE WHEN r.blocking_session_id <> 0 THEN 0 ELSE 1 END,
    r.total_elapsed_time DESC;`,
    notes: [
      "The query is a point-in-time view. Short requests and earlier blocking can disappear before it runs.",
      "SQL Server 2022 and later may require VIEW SERVER PERFORMANCE STATE; earlier versions commonly use VIEW SERVER STATE.",
      "Review output before sharing it because statement and session details may be sensitive.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-server-definition-search",
    title: "SQL Server definition text search",
    summary:
      "Find stored procedures, views, functions, and triggers whose stored definition contains specified text.",
    category: "SQL Server",
    subjects: ["definitions", "search", "procedures", "views"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: sqlCatalogProvenance,
    parameters: [
      { id: "searchText", label: "Definition contains", type: "string", required: true, escape: "sql-string" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "200", required: true, escape: "integer" },
    ],
    template: `DECLARE @SearchText nvarchar(4000) = N'{{searchText}}';

SELECT TOP ({{maxResults}})
    s.name AS SchemaName,
    o.name AS ObjectName,
    o.type_desc AS ObjectType,
    o.modify_date AS ModifiedAt
FROM sys.sql_modules AS m
INNER JOIN sys.objects AS o ON o.object_id = m.object_id
INNER JOIN sys.schemas AS s ON s.schema_id = o.schema_id
WHERE m.definition LIKE N'%' + @SearchText + N'%'
ORDER BY s.name, o.name;`,
    notes: [
      "This searches definitions stored in the current database only.",
      "Encrypted modules, SQL Agent job steps, dynamic SQL assembled elsewhere, and application code are not included.",
      "Metadata visibility depends on the connected identity.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-agent-job-step-search",
    title: "SQL Agent job-step text search",
    summary: "Search SQL Server Agent job-step commands separately from database object definitions.",
    category: "SQL Server",
    subjects: ["sql agent", "jobs", "search", "operations"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Read-only",
    provenance: sqlCatalogProvenance,
    sensitiveWarning: "Job-step commands may contain server names, file paths, accounts, or embedded credentials.",
    parameters: [
      { id: "searchText", label: "Command contains", type: "string", required: true, escape: "sql-string" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "200", required: true, escape: "integer" },
    ],
    template: `USE [msdb];

DECLARE @SearchText nvarchar(4000) = N'{{searchText}}';

SELECT TOP ({{maxResults}})
    j.name AS JobName,
    s.step_id AS StepId,
    s.step_name AS StepName,
    s.subsystem AS Subsystem,
    s.database_name AS DatabaseName,
    s.command AS Command
FROM dbo.sysjobs AS j
INNER JOIN dbo.sysjobsteps AS s ON s.job_id = j.job_id
WHERE s.command LIKE N'%' + @SearchText + N'%'
ORDER BY j.name, s.step_id;`,
    notes: [
      "Run this against an instance with SQL Server Agent and permission to read msdb job metadata.",
      "Job-step commands can contain operational details or embedded secrets. Review output before sharing it.",
      "This does not search SSIS packages, external schedulers, or application code.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-network-diagnostics",
    title: "PowerShell network diagnostic sequence",
    summary: "Test DNS, TCP, TLS, and HTTP separately so a connectivity failure can be isolated by layer.",
    category: "PowerShell",
    subjects: ["networking", "dns", "tcp", "http", "diagnostics"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: powerShellProvenance,
    parameters: [
      { id: "hostName", label: "Host name", type: "string", defaultValue: "example.com", required: true, escape: "powershell-single-quoted" },
      { id: "port", label: "TCP port", type: "integer", defaultValue: "443", required: true, escape: "integer" },
      { id: "uri", label: "HTTP URI", type: "string", defaultValue: "https://example.com/", required: true, escape: "powershell-single-quoted" },
      { id: "timeoutSeconds", label: "HTTP timeout in seconds", type: "integer", defaultValue: "15", required: true, escape: "integer" },
    ],
    template: `$hostName = '{{hostName}}'
$port = {{port}}
$uri = '{{uri}}'

Write-Host 'DNS resolution'
Resolve-DnsName -Name $hostName -ErrorAction Continue

Write-Host 'TCP connectivity'
Test-NetConnection -ComputerName $hostName -Port $port -InformationLevel Detailed

Write-Host 'TLS and HTTP response'
try {
    $response = Invoke-WebRequest -Uri $uri -Method Head -TimeoutSec {{timeoutSeconds}} -ErrorAction Stop
    $response | Select-Object StatusCode, StatusDescription, Headers
}
catch {
    $_ | Select-Object Exception, FullyQualifiedErrorId
}`,
    notes: [
      "Each test is independent. A DNS failure makes later hostname-based checks inconclusive.",
      "Do not put access tokens, passwords, or private query-string values in the URI.",
      "A successful TCP connection does not prove that TLS, authentication, or the application is healthy.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-file-provenance",
    title: "PowerShell file provenance inspection",
    summary: "Inspect alternate data streams and Mark-of-the-Web details for one explicit file without changing it.",
    category: "PowerShell",
    subjects: ["files", "security", "mark-of-the-web", "provenance"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: {
      ...powerShellProvenance,
      sourceUrl:
        "https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/unblock-file",
    },
    parameters: [
      { id: "filePath", label: "File path", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Downloads\\tool.exe" },
    ],
    template: `$path = '{{filePath}}'

Get-Item -LiteralPath $path | Select-Object FullName, Length, CreationTimeUtc, LastWriteTimeUtc

Get-Item -LiteralPath $path -Stream * -ErrorAction SilentlyContinue |
    Select-Object FileName, Stream, Length

Get-Content -LiteralPath $path -Stream Zone.Identifier -ErrorAction SilentlyContinue`,
    notes: [
      "This inspects file metadata and alternate data streams without unblocking the file.",
      "The absence of a Zone.Identifier stream does not establish that a file is safe.",
      "File paths can expose user names and internal folder structures when shared.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-unblock-file",
    title: "PowerShell explicit file unblock",
    summary: "Remove Mark-of-the-Web from one reviewed file and verify the result.",
    category: "PowerShell",
    subjects: ["files", "security", "mark-of-the-web"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Changes data or configuration",
    provenance: {
      ...powerShellProvenance,
      sourceUrl:
        "https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/unblock-file",
    },
    parameters: [
      { id: "filePath", label: "Reviewed file path", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Downloads\\tool.exe" },
    ],
    template: `$path = '{{filePath}}'

# Inspect before changing the file.
Get-Item -LiteralPath $path -Stream * -ErrorAction SilentlyContinue
Get-FileHash -LiteralPath $path -Algorithm SHA256

# Remove Mark-of-the-Web from this explicit file.
Unblock-File -LiteralPath $path

# Verify the alternate data streams again.
Get-Item -LiteralPath $path -Stream * -ErrorAction SilentlyContinue`,
    notes: [
      "Unblocking changes file metadata and can allow execution under RemoteSigned policies.",
      "Unblocking does not verify the publisher, hash, signature, or trustworthiness of the file.",
      "Review the exact path and file hash before running the mutation.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-file-hash",
    title: "PowerShell file hash verification",
    summary: "Calculate a selected cryptographic hash for an explicit file and compare it with an expected value.",
    category: "PowerShell",
    subjects: ["files", "hash", "verification", "downloads"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: {
      ...powerShellProvenance,
      sourceUrl:
        "https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/get-filehash",
    },
    parameters: [
      { id: "filePath", label: "File path", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Downloads\\package.zip" },
      {
        id: "algorithm",
        label: "Algorithm",
        type: "choice",
        defaultValue: "SHA256",
        required: true,
        options: [
          { label: "SHA-256", value: "SHA256" },
          { label: "SHA-384", value: "SHA384" },
          { label: "SHA-512", value: "SHA512" },
        ],
      },
      { id: "expectedHash", label: "Expected hash", description: "Leave empty to calculate without comparing.", type: "string", defaultValue: "", escape: "powershell-single-quoted" },
    ],
    template: `$path = '{{filePath}}'
$expectedHash = '{{expectedHash}}'.Replace(' ', '').ToUpperInvariant()
$actual = Get-FileHash -LiteralPath $path -Algorithm {{algorithm}}

$actual

if ($expectedHash) {
    [pscustomobject]@{
        Matches = $actual.Hash -eq $expectedHash
        Expected = $expectedHash
        Actual = $actual.Hash
    }
}`,
    notes: [
      "Obtain the expected hash from a trusted channel that is independent of the downloaded file.",
      "A matching hash proves byte equality with the published value, not that the publisher is trustworthy.",
      "MD5 and SHA-1 are intentionally omitted from the default choices.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-large-file-finder",
    title: "PowerShell large-file finder",
    summary: "Find the largest files under an explicit root with a minimum size and bounded result count.",
    category: "PowerShell",
    subjects: ["files", "storage", "discovery"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: powerShellProvenance,
    parameters: [
      { id: "rootPath", label: "Root path", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Data" },
      { id: "minimumMB", label: "Minimum size in MB", type: "integer", defaultValue: "100", required: true, escape: "integer" },
      { id: "maxResults", label: "Maximum rows", type: "integer", defaultValue: "100", required: true, escape: "integer" },
    ],
    template: `$rootPath = '{{rootPath}}'
$minimumBytes = {{minimumMB}}MB

Get-ChildItem -LiteralPath $rootPath -File -Recurse -ErrorAction SilentlyContinue |
    Where-Object Length -ge $minimumBytes |
    Sort-Object Length -Descending |
    Select-Object -First {{maxResults}} FullName,
        @{Name = 'SizeMB'; Expression = { [math]::Round($_.Length / 1MB, 2) }},
        LastWriteTimeUtc`,
    notes: [
      "Recursive enumeration can take time on large trees, network shares, or paths with many access errors.",
      "The command reads metadata only and does not delete or move files.",
      "File paths may be sensitive when copied into tickets or messages.",
    ],
  },
];
