# Resource library taxonomy

The Resources hub groups reusable material by the job it performs, not by how long it is.

## Resource types

- Tool: an interactive browser utility that transforms or inspects visitor-provided data.
- Parameterized snippet: code or a command generated from explicit typed inputs.
- Template: a complete Markdown or plain-text structure copied without generation.
- Reference: reviewed facts, mappings, or commands that are useful without visitor inputs.
- Checklist: a bounded review or execution sequence.
- Playbook: a multi-step operational procedure with decision points and recovery guidance.

## URL rules

- Existing browser tools remain under `/tools/` and are linked from `/resources/`.
- Parameterized snippets use `/resources/<stable-slug>/`.
- Copyable templates use `/resources/templates/<stable-slug>/`.
- Future references, checklists, and playbooks should use their type as the first path segment.
- Published URLs should not change when a title or category changes.

## Discovery metadata

Each resource should have:

- a plain title and short summary;
- one resource type;
- a primary category and a small subject list;
- a language or output format when applicable;
- a safety classification when code or commands are produced;
- source, review status, and last-reviewed date.

The Resources page filters by type, language, safety, and indexed title/summary/subject text. Visitor-entered parameter values are never added to search metadata.

## Safety classes

- Read-only: intended to inspect state without changing it.
- Review before running: behavior depends on supplied code, predicates, or environment-specific inputs.
- Changes data or configuration: expected to mutate a file, database, service, or machine configuration.

Safety labels are guidance, not a sandbox. Generated code is never executed by the site. Visitors still need to review the target, identity, permissions, and generated output.

## Parameterized snippet conventions

- Use single-line inputs for names and bounded scalar values. Use multiline inputs for queries, predicates, update expressions, and other code fragments that need review in context.
- Quote SQL identifiers separately from SQL string literals. Comma-separated identifier lists are bracket-quoted one identifier at a time.
- Quote PowerShell and POSIX shell strings according to the target language.
- Use optional template blocks only when an empty value has a clear meaning, such as omitting an aggregate comparison.
- Keep fixed command choices in the resource definition instead of accepting an arbitrary executable verb.
- Prefer a visible preview guard for mutating SQL so copied output cannot change data until the visitor intentionally removes it.

## Public and private boundary

Public resources may contain product-neutral patterns, reviewed vendor documentation, and intentionally published examples. Customer-specific schema, credentials, business rules, internal host names, private operation packs, and private knowledge bundles stay out of the repository.
