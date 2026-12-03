export type ResourceSafety =
  | "Read-only"
  | "Review before running"
  | "Changes data or configuration";

export type ResourceParameter = {
  id: string;
  label: string;
  description?: string;
  type: "string" | "multiline" | "identifier" | "integer" | "dateTime" | "choice";
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  sensitive?: boolean;
  options?: Array<{ label: string; value: string }>;
  escape?:
    | "none"
    | "sql-string"
    | "sql-identifier"
    | "sql-identifier-list"
    | "powershell-single-quoted"
    | "shell-single-quoted"
    | "integer";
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

const gitProvenance: ResourceProvenance = {
  source: "Official Git documentation",
  sourceUrl: "https://git-scm.com/docs/git",
  reviewStatus: "Reviewed",
  lastReviewed: "2026-12-02",
};

const dotnetProvenance: ResourceProvenance = {
  source: "Microsoft .NET and NuGet documentation",
  sourceUrl: "https://learn.microsoft.com/dotnet/core/tools/",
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
  {
    kind: "snippet",
    slug: "sql-source-target-reconciliation",
    title: "SQL source-to-target reconciliation",
    summary: "Compare bounded source and target queries by count, key coverage, duplicate keys, and an optional amount total.",
    category: "SQL Server",
    subjects: ["reconciliation", "conversion", "etl", "validation"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Review before running",
    provenance: sqlCatalogProvenance,
    sensitiveWarning: "Source and target queries can expose business data, internal schemas, and filter values.",
    parameters: [
      {
        id: "sourceQuery",
        label: "Source query",
        description: "A bounded SELECT with the comparison keys and optional amount column.",
        type: "multiline",
        defaultValue: "SELECT TOP (10000) [Company], [RecordId], [Amount] FROM [staging].[SourceRows]",
        required: true,
      },
      {
        id: "targetQuery",
        label: "Target query",
        description: "A bounded SELECT with compatible key and amount column names.",
        type: "multiline",
        defaultValue: "SELECT TOP (10000) [Company], [RecordId], [Amount] FROM [dbo].[TargetRows]",
        required: true,
      },
      {
        id: "keyColumns",
        label: "Key columns",
        description: "Comma-separated column names. The intended business key is not inferred.",
        type: "identifier",
        defaultValue: "Company, RecordId",
        required: true,
        escape: "sql-identifier-list",
      },
      {
        id: "amountColumn",
        label: "Amount column",
        description: "Optional column to total in both result sets.",
        type: "identifier",
        defaultValue: "Amount",
        escape: "sql-identifier",
      },
    ],
    template: `DROP TABLE IF EXISTS #SourceData;
DROP TABLE IF EXISTS #TargetData;

SELECT * INTO #SourceData
FROM (
{{sourceQuery}}
) AS source;

SELECT * INTO #TargetData
FROM (
{{targetQuery}}
) AS target;

SELECT 'Source' AS DataSet, COUNT_BIG(*) AS RowCount FROM #SourceData
UNION ALL
SELECT 'Target', COUNT_BIG(*) FROM #TargetData;

SELECT {{keyColumns}}
FROM #SourceData
EXCEPT
SELECT {{keyColumns}}
FROM #TargetData;

SELECT {{keyColumns}}
FROM #TargetData
EXCEPT
SELECT {{keyColumns}}
FROM #SourceData;

SELECT 'Source' AS DataSet, {{keyColumns}}, COUNT_BIG(*) AS DuplicateCount
FROM #SourceData
GROUP BY {{keyColumns}}
HAVING COUNT_BIG(*) > 1
UNION ALL
SELECT 'Target', {{keyColumns}}, COUNT_BIG(*)
FROM #TargetData
GROUP BY {{keyColumns}}
HAVING COUNT_BIG(*) > 1;
{{#if amountColumn}}
SELECT
    SUM(TRY_CONVERT(decimal(38, 6), {{amountColumn}})) AS SourceAmount,
    (SELECT SUM(TRY_CONVERT(decimal(38, 6), {{amountColumn}})) FROM #TargetData) AS TargetAmount
FROM #SourceData;
{{/if}}
DROP TABLE IF EXISTS #SourceData;
DROP TABLE IF EXISTS #TargetData;`,
    notes: [
      "Run the source and target queries separately first and confirm they return the intended grain and a bounded data set.",
      "EXCEPT treats duplicate rows as one set value; the separate duplicate queries expose repeated keys.",
      "Null key and amount behavior should be reviewed for the specific conversion before interpreting differences.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-duplicate-key-check",
    title: "SQL duplicate-key and representative-row check",
    summary: "Find bounded duplicate groups for an explicit candidate key, then return representative rows separately.",
    category: "SQL Server",
    subjects: ["duplicates", "uniqueness", "data quality", "validation"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Review before running",
    provenance: sqlCatalogProvenance,
    parameters: [
      { id: "tableName", label: "Table or view", type: "identifier", defaultValue: "dbo.ImportRows", required: true, escape: "sql-identifier" },
      { id: "keyColumns", label: "Candidate key columns", description: "Comma-separated names; this tool does not infer the business key.", type: "identifier", defaultValue: "Company, RecordId", required: true, escape: "sql-identifier-list" },
      { id: "keyJoin", label: "Representative-row join", description: "Explicit comparison between source and duplicate aliases for every candidate key column.", type: "multiline", defaultValue: "source.[Company] = duplicate.[Company]\nAND source.[RecordId] = duplicate.[RecordId]", required: true },
      { id: "filter", label: "Optional filter", description: "SQL predicate without the WHERE keyword.", type: "multiline", defaultValue: "", placeholder: "[IsActive] = 1" },
      { id: "maxGroups", label: "Maximum duplicate groups", type: "integer", defaultValue: "100", required: true, escape: "integer" },
    ],
    template: `DROP TABLE IF EXISTS #DuplicateKeys;

SELECT TOP ({{maxGroups}})
    {{keyColumns}},
    COUNT_BIG(*) AS DuplicateCount
INTO #DuplicateKeys
FROM {{tableName}}
WHERE 1 = 1{{#if filter}}
  AND ({{filter}}){{/if}}
GROUP BY {{keyColumns}}
HAVING COUNT_BIG(*) > 1
ORDER BY DuplicateCount DESC;

SELECT *
FROM #DuplicateKeys
ORDER BY DuplicateCount DESC;

SELECT source.*
FROM {{tableName}} AS source
INNER JOIN #DuplicateKeys AS duplicate
    ON {{keyJoin}}
WHERE 1 = 1{{#if filter}}
  AND ({{filter}}){{/if}};

DROP TABLE IF EXISTS #DuplicateKeys;`,
    notes: [
      "Keep the explicit representative-row join aligned with every candidate key column.",
      "The intended business key is user-supplied and is not inferred from constraints or data patterns.",
      "Review filter selectivity and indexes before running against a large production table.",
    ],
  },
  {
    kind: "snippet",
    slug: "sql-batched-update",
    title: "SQL bounded batch update",
    summary: "Generate a review-first update loop with an explicit predicate, bounded batches, progress output, and an optional delay.",
    category: "SQL Server",
    subjects: ["batching", "update", "operations", "locking"],
    language: "sql",
    languageLabel: "SQL",
    safety: "Changes data or configuration",
    provenance: { ...sqlCatalogProvenance, sourceUrl: "https://learn.microsoft.com/sql/t-sql/language-elements/try-catch-transact-sql" },
    sensitiveWarning: "The predicate and update expression may contain business values or operational identifiers.",
    parameters: [
      { id: "tableName", label: "Target table", type: "identifier", defaultValue: "dbo.QueueItems", required: true, escape: "sql-identifier" },
      { id: "setClause", label: "SET expression", description: "Expression after SET. Do not include the SET keyword.", type: "multiline", defaultValue: "[Processed] = 1", required: true },
      { id: "predicate", label: "Required predicate", description: "Expression after WHERE. Confirm it with the preview query first.", type: "multiline", defaultValue: "[Processed] = 0", required: true },
      { id: "batchSize", label: "Batch size", type: "integer", defaultValue: "1000", required: true, escape: "integer" },
      { id: "delay", label: "Delay between batches", type: "string", defaultValue: "00:00:01", required: true, escape: "sql-string" },
    ],
    template: `SET NOCOUNT ON;
SET XACT_ABORT ON;

-- Preview the exact scope before enabling the mutation.
SELECT COUNT_BIG(*) AS CandidateRows
FROM {{tableName}}
WHERE {{predicate}};

SELECT TOP ({{batchSize}}) *
FROM {{tableName}}
WHERE {{predicate}};

-- Remove this guard only after reviewing both preview results.
THROW 50000, 'Preview guard: review the candidate rows before running the update loop.', 1;

DECLARE @Rows int = 1;
DECLARE @TotalRows bigint = 0;

WHILE @Rows > 0
BEGIN
    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE TOP ({{batchSize}}) {{tableName}}
        SET {{setClause}}
        WHERE {{predicate}};

        SET @Rows = @@ROWCOUNT;
        SET @TotalRows += @Rows;

        COMMIT TRANSACTION;
        RAISERROR ('Updated %d rows; total %I64d.', 10, 1, @Rows, @TotalRows) WITH NOWAIT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;

    IF @Rows > 0 WAITFOR DELAY '{{delay}}';
END;`,
    notes: [
      "The predicate must stop matching rows after they are updated, or the loop may never finish.",
      "Each batch commits independently. That limits transaction size but means a later failure does not roll back earlier batches.",
      "Review locking, ordering, restartability, triggers, replication, and downstream effects for the target table.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-code-signing-certificates",
    title: "PowerShell code-signing certificate discovery",
    summary: "List usable code-signing certificates and the properties needed to choose one explicitly.",
    category: "PowerShell",
    subjects: ["code signing", "certificates", "authenticode", "security"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: { ...powerShellProvenance, sourceUrl: "https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_signing" },
    parameters: [
      { id: "store", label: "Certificate store", type: "choice", defaultValue: "Cert:\\CurrentUser\\My", required: true, options: [
        { label: "Current user", value: "Cert:\\CurrentUser\\My" },
        { label: "Local machine", value: "Cert:\\LocalMachine\\My" },
      ] },
    ],
    template: `Get-ChildItem -Path '{{store}}' -CodeSigningCert |
    Where-Object NotAfter -gt (Get-Date) |
    Select-Object Subject, Thumbprint, NotBefore, NotAfter,
        @{Name = 'HasPrivateKey'; Expression = { $_.HasPrivateKey }},
        @{Name = 'KeyAlgorithm'; Expression = { $_.PublicKey.Oid.FriendlyName }},
        EnhancedKeyUsageList`,
    notes: [
      "Certificate discovery does not prove that a token, private key, timestamp service, or signing tool is available.",
      "Use the thumbprint to select the intended certificate explicitly instead of taking the first result.",
      "Hardware-backed certificates may require middleware and interactive PIN entry outside PowerShell.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-authenticode-inspection",
    title: "PowerShell Authenticode signature inspection",
    summary: "Inspect the signature status, signer certificate, timestamp certificate, and file hash for one explicit file.",
    category: "PowerShell",
    subjects: ["code signing", "authenticode", "verification", "files"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Read-only",
    provenance: { ...powerShellProvenance, sourceUrl: "https://learn.microsoft.com/powershell/module/microsoft.powershell.security/get-authenticodesignature" },
    parameters: [
      { id: "filePath", label: "File path", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Artifacts\\tool.exe" },
    ],
    template: `$path = '{{filePath}}'

Get-FileHash -LiteralPath $path -Algorithm SHA256

$signature = Get-AuthenticodeSignature -LiteralPath $path
$signature | Select-Object Status, StatusMessage, Path, SignatureType, IsOSBinary
$signature.SignerCertificate | Select-Object Subject, Issuer, Thumbprint, NotBefore, NotAfter
$signature.TimeStamperCertificate | Select-Object Subject, Issuer, Thumbprint, NotBefore, NotAfter`,
    notes: [
      "A valid signature establishes signature integrity and certificate-chain validation in the current environment; it does not make the file safe.",
      "EXE, MSI, VSIX, NuGet, and PowerShell artifacts have different packaging and signing workflows.",
      "Verify the expected publisher and timestamp policy in addition to the status value.",
    ],
  },
  {
    kind: "snippet",
    slug: "powershell-sign-script",
    title: "PowerShell explicit script signing",
    summary: "Sign one PowerShell script with an explicitly selected certificate and timestamp server, then verify the result.",
    category: "PowerShell",
    subjects: ["code signing", "authenticode", "powershell", "certificates"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Changes data or configuration",
    provenance: { ...powerShellProvenance, sourceUrl: "https://learn.microsoft.com/powershell/module/microsoft.powershell.security/set-authenticodesignature" },
    parameters: [
      { id: "filePath", label: "PowerShell script", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted", placeholder: "C:\\Source\\Publish.ps1" },
      { id: "thumbprint", label: "Certificate thumbprint", type: "string", required: true, sensitive: true, escape: "powershell-single-quoted" },
      { id: "timestampServer", label: "Timestamp server", type: "string", required: true, escape: "powershell-single-quoted", defaultValue: "http://timestamp.digicert.com" },
    ],
    template: `$path = '{{filePath}}'
$thumbprint = '{{thumbprint}}'.Replace(' ', '')
$timestampServer = '{{timestampServer}}'

$certificate = Get-Item -LiteralPath "Cert:\\CurrentUser\\My\\$thumbprint"
if (-not $certificate.HasPrivateKey) {
    throw 'The selected certificate does not expose an available private key.'
}

Get-FileHash -LiteralPath $path -Algorithm SHA256
Set-AuthenticodeSignature -LiteralPath $path -Certificate $certificate -HashAlgorithm SHA256 -TimestampServer $timestampServer
Get-AuthenticodeSignature -LiteralPath $path |
    Select-Object Status, StatusMessage, Path, SignerCertificate, TimeStamperCertificate`,
    notes: [
      "Signing changes the file bytes. Recalculate hashes and rebuild dependent packages after signing.",
      "This resource targets PowerShell-compatible Authenticode files. Use the appropriate SDK tooling for EXE, MSI, VSIX, and NuGet packages.",
      "The timestamp URL is public configuration, not a place for credentials or access tokens.",
    ],
  },
  {
    kind: "snippet",
    slug: "git-recover-commit-from-reflog",
    title: "Git recover a commit from reflog",
    summary: "Inspect recent reference movements, verify a candidate commit, and create a recovery branch without rewriting history.",
    category: "Git",
    subjects: ["git", "recovery", "reflog", "branches"],
    language: "bash",
    languageLabel: "Shell",
    safety: "Review before running",
    provenance: { ...gitProvenance, sourceUrl: "https://git-scm.com/docs/git-reflog" },
    parameters: [
      { id: "commit", label: "Recovered commit", type: "string", defaultValue: "HEAD@{1}", required: true, escape: "shell-single-quoted" },
      { id: "branch", label: "Recovery branch", type: "string", defaultValue: "recovery/lost-work", required: true, escape: "shell-single-quoted" },
    ],
    template: `git status --short
git reflog --date=iso --all

git show --stat --oneline '{{commit}}'
git diff '{{commit}}^' '{{commit}}'

git branch '{{branch}}' '{{commit}}'
git log --oneline --decorate -5 '{{branch}}'`,
    notes: [
      "This creates a branch and does not move the current branch or working tree.",
      "Reflog entries are local and expire according to repository configuration.",
      "Verify the commit contents before pushing or merging the recovery branch.",
    ],
  },
  {
    kind: "snippet",
    slug: "git-create-worktree",
    title: "Git create an isolated worktree",
    summary: "Preview repository state, fetch the base branch, and create a linked worktree with a new branch.",
    category: "Git",
    subjects: ["git", "worktree", "branches", "parallel work"],
    language: "bash",
    languageLabel: "Shell",
    safety: "Changes data or configuration",
    provenance: { ...gitProvenance, sourceUrl: "https://git-scm.com/docs/git-worktree" },
    parameters: [
      { id: "base", label: "Base revision", type: "string", defaultValue: "origin/main", required: true, escape: "shell-single-quoted" },
      { id: "branch", label: "New branch", type: "string", defaultValue: "feature/my-change", required: true, escape: "shell-single-quoted" },
      { id: "path", label: "Worktree path", type: "string", defaultValue: "../worktrees/my-change", required: true, escape: "shell-single-quoted", sensitive: true },
    ],
    template: `git status --short
git worktree list
git fetch --prune origin
git show --no-patch --oneline '{{base}}'

git worktree add -b '{{branch}}' '{{path}}' '{{base}}'
git -C '{{path}}' status --short --branch`,
    notes: [
      "The target path must not already contain unrelated files.",
      "A branch can normally be checked out in only one linked worktree at a time.",
      "Remove a worktree with git worktree remove only after confirming its working tree is clean.",
    ],
  },
  {
    kind: "snippet",
    slug: "git-compare-file-across-branches",
    title: "Git compare a file across revisions",
    summary: "Inspect one file across two revisions without changing the index or working tree.",
    category: "Git",
    subjects: ["git", "diff", "branches", "inspection"],
    language: "bash",
    languageLabel: "Shell",
    safety: "Read-only",
    provenance: gitProvenance,
    parameters: [
      { id: "from", label: "From revision", type: "string", defaultValue: "main", required: true, escape: "shell-single-quoted" },
      { id: "to", label: "To revision", type: "string", defaultValue: "HEAD", required: true, escape: "shell-single-quoted" },
      { id: "path", label: "Repository-relative file", type: "string", required: true, escape: "shell-single-quoted", placeholder: "src/app.cs" },
    ],
    template: `git rev-parse --verify '{{from}}^{commit}'
git rev-parse --verify '{{to}}^{commit}'

git diff --stat '{{from}}' '{{to}}' -- '{{path}}'
git diff '{{from}}' '{{to}}' -- '{{path}}'

# Print either version without changing the working tree.
git show '{{from}}:{{path}}'
git show '{{to}}:{{path}}'`,
    notes: [
      "All commands are read-only and leave the current checkout unchanged.",
      "Revision and path inputs are quoted, but they still need to refer to objects in the current repository.",
      "Use --follow with git log separately when investigating file renames.",
    ],
  },
  {
    kind: "snippet",
    slug: "git-bisect-manual",
    title: "Git manual bisect starter",
    summary: "Start a bounded binary search between a known bad and known good revision, with an explicit reset command.",
    category: "Git",
    subjects: ["git", "bisect", "debugging", "regression"],
    language: "bash",
    languageLabel: "Shell",
    safety: "Changes data or configuration",
    provenance: { ...gitProvenance, sourceUrl: "https://git-scm.com/docs/git-bisect" },
    parameters: [
      { id: "bad", label: "Known bad revision", type: "string", defaultValue: "HEAD", required: true, escape: "shell-single-quoted" },
      { id: "good", label: "Known good revision", type: "string", required: true, escape: "shell-single-quoted", placeholder: "v1.2.3" },
    ],
    template: `git status --short
git show --no-patch --oneline '{{bad}}'
git show --no-patch --oneline '{{good}}'

git bisect start
git bisect bad '{{bad}}'
git bisect good '{{good}}'

# Test the checked-out revision, then run one command:
# git bisect good
# git bisect bad
# git bisect skip

# Always leave bisect mode when finished.
git bisect reset`,
    notes: [
      "Begin with a clean working tree because bisect changes the checked-out revision.",
      "The generated reset command is shown for recovery; do not run it until the search is finished or intentionally cancelled.",
      "Use git bisect run only with a deterministic test command and understood exit codes.",
    ],
  },
  {
    kind: "snippet",
    slug: "dotnet-package-audit",
    title: ".NET package inventory and audit",
    summary: "List direct and transitive packages, then check outdated, deprecated, and vulnerable dependencies separately.",
    category: ".NET",
    subjects: ["dotnet", "nuget", "packages", "security"],
    language: "bash",
    languageLabel: "Shell",
    safety: "Read-only",
    provenance: { ...dotnetProvenance, sourceUrl: "https://learn.microsoft.com/dotnet/core/tools/dotnet-package-list" },
    parameters: [
      { id: "project", label: "Project or solution", type: "string", defaultValue: "MySolution.sln", required: true, escape: "shell-single-quoted" },
    ],
    template: `dotnet --info
dotnet package list '{{project}}' --include-transitive
dotnet package list '{{project}}' --outdated --include-transitive
dotnet package list '{{project}}' --deprecated --include-transitive
dotnet package list '{{project}}' --vulnerable --include-transitive`,
    notes: [
      "The noun-first dotnet package list form requires .NET 10 SDK 10.0.100 or later; older SDKs use dotnet list <project> package.",
      "Package audit results depend on configured sources and the vulnerability information they expose.",
      "Review release notes and compatibility before changing package versions.",
    ],
  },
  {
    kind: "snippet",
    slug: "dotnet-multitarget-project",
    title: ".NET multi-target project property group",
    summary: "Generate a focused SDK-style property group for an explicitly selected set of target frameworks.",
    category: ".NET",
    subjects: ["dotnet", "multi-targeting", "msbuild", "libraries"],
    language: "xml",
    languageLabel: "XML",
    safety: "Changes data or configuration",
    provenance: dotnetProvenance,
    parameters: [
      { id: "frameworks", label: "Target frameworks", description: "Semicolon-separated TFMs supported by the installed SDK and the library.", type: "string", defaultValue: "net8.0;net10.0", required: true },
      { id: "nullable", label: "Nullable", type: "choice", defaultValue: "enable", required: true, options: [
        { label: "Enable", value: "enable" },
        { label: "Disable", value: "disable" },
      ] },
    ],
    template: `<PropertyGroup>
  <TargetFrameworks>{{frameworks}}</TargetFrameworks>
  <Nullable>{{nullable}}</Nullable>
  <ImplicitUsings>enable</ImplicitUsings>
  <Deterministic>true</Deterministic>
</PropertyGroup>`,
    notes: [
      "Use TargetFramework for one TFM and TargetFrameworks for multiple semicolon-separated TFMs.",
      "Every target should be intentional: compile, test, and package each one in CI.",
      "Do not add a TFM only to imply compatibility; verify the public API and dependency graph for that target.",
    ],
  },
  {
    kind: "snippet",
    slug: "dotnet-local-package-validation",
    title: ".NET local NuGet package validation",
    summary: "Pack into an isolated directory, inspect the produced archive, and test installation from a local source.",
    category: ".NET",
    subjects: ["dotnet", "nuget", "packaging", "validation"],
    language: "powershell",
    languageLabel: "PowerShell",
    safety: "Changes data or configuration",
    provenance: dotnetProvenance,
    parameters: [
      { id: "project", label: "Packable project", type: "string", required: true, escape: "powershell-single-quoted", placeholder: "src\\Library\\Library.csproj" },
      { id: "packageId", label: "Package ID", type: "string", required: true, escape: "powershell-single-quoted" },
      { id: "testProject", label: "Test project", type: "string", required: true, escape: "powershell-single-quoted", placeholder: "tests\\PackageConsumer\\PackageConsumer.csproj" },
    ],
    template: `$project = '{{project}}'
$packageId = '{{packageId}}'
$testProject = '{{testProject}}'
$output = Join-Path $PWD 'artifacts\\packages'

dotnet pack $project --configuration Release --output $output
Get-ChildItem -LiteralPath $output -Filter '*.nupkg' |
    Select-Object Name, Length, LastWriteTimeUtc

$package = Get-ChildItem -LiteralPath $output -Filter "$packageId.*.nupkg" |
    Sort-Object LastWriteTimeUtc -Descending |
    Select-Object -First 1

if (-not $package) { throw 'The expected package was not produced.' }

dotnet add $testProject package $packageId --source $output
dotnet restore $testProject
dotnet build $testProject --no-restore`,
    notes: [
      "Use a disposable or dedicated consumer project because dotnet add changes the project file.",
      "Inspect package metadata and archive contents before publishing to a remote feed.",
      "A successful local build does not replace testing against every supported target framework and runtime.",
    ],
  },
];
