import type { ResourceProvenance } from "./resources";

export type CopyResource = {
  kind: "template";
  slug: string;
  title: string;
  summary: string;
  category: string;
  subjects: string[];
  formatLabel: "Markdown" | "Plain text";
  content: string;
  provenance: ResourceProvenance;
};

const templateProvenance: ResourceProvenance = {
  source: "Computed Cloud editorial templates",
  reviewStatus: "Reviewed",
  lastReviewed: "2026-12-02",
};

export const copyResources: CopyResource[] = [
  {
    kind: "template",
    slug: "incident-summary",
    title: "Incident summary",
    summary: "Capture impact, timing, evidence, response, and follow-up without inventing a root cause.",
    category: "Operations",
    subjects: ["incident", "reliability", "handoff"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `# Incident summary

## What happened

[State the observed failure in concrete terms.]

## Impact

- Affected users or systems:
- Start time:
- End time or current status:
- Observed business or operational impact:

## Evidence

- Logs, alerts, or traces:
- Reproduction or confirmation:
- Relevant changes:

## Response

- Actions taken:
- Current state:
- Validation performed:

## Cause

- Confirmed cause:
- Assumptions still being tested:

## Follow-up

- [ ] Corrective action, owner, and due date
- [ ] Monitoring or detection change
- [ ] Documentation or runbook change`,
  },
  {
    kind: "template",
    slug: "architecture-decision",
    title: "Architecture decision record",
    summary: "Document a technical decision, its constraints, alternatives, and consequences.",
    category: "Architecture",
    subjects: ["architecture", "decision", "tradeoffs"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `# Architecture decision: [Decision]

## Status

[Proposed, accepted, superseded, or retired]

## Context

[Describe the constraint or problem that requires a decision.]

## Decision

[State the selected approach and the boundary of the decision.]

## Alternatives considered

### [Alternative]

- Why it was considered:
- Why it was not selected:

## Consequences

- Benefits:
- Costs and tradeoffs:
- Operational implications:
- Conditions that would cause us to revisit this decision:

## Evidence and links

- [Design, issue, benchmark, or source]`,
  },
  {
    kind: "template",
    slug: "technical-handoff",
    title: "Technical handoff",
    summary: "Hand off current state, decisions, risks, and the next concrete actions.",
    category: "Delivery",
    subjects: ["handoff", "status", "delivery"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `# Technical handoff: [Work area]

## Current state

[State what is complete, in progress, blocked, or intentionally deferred.]

## Decisions already made

- Decision:
- Reason:

## Evidence and locations

- Repository and branch:
- Pull request or task:
- Logs, queries, or output:

## Known risks and open questions

- Confirmed risk:
- Assumption:
- Open question:

## Next actions

1. [Action, owner, and expected result]
2. [Action, owner, and expected result]

## Validation needed

- [ ] Check to run
- [ ] Result that indicates success`,
  },
  {
    kind: "template",
    slug: "support-request",
    title: "Technical support request",
    summary: "Describe a vendor or platform problem with evidence, scope, and specific questions.",
    category: "Support",
    subjects: ["support", "vendor", "troubleshooting"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `# Support request: [Short problem statement]

## Requested help

[State the decision, explanation, or corrective action you need from support.]

## Observed behavior

- Expected:
- Actual:
- First observed:
- Frequency:

## Scope

- Product and version:
- Environment:
- Affected operation:
- Affected users or systems:

## Evidence

- Exact error:
- Relevant timestamps and time zone:
- Sanitized logs or screenshots:

## Checks already performed

- Check and result:

## Recent changes

- Confirmed changes:
- No known changes:

## Redaction review

- [ ] Credentials and tokens removed
- [ ] Customer and employee data removed
- [ ] Internal host names and paths reviewed`,
  },
  {
    kind: "template",
    slug: "pull-request-description",
    title: "Pull request description",
    summary: "Explain the change, why it exists, how it was tested, and what reviewers should inspect.",
    category: "Delivery",
    subjects: ["git", "review", "delivery"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `## Summary

- [User-visible or operational change]
- [Constraint or reason for the change]

## Implementation

- [Important design or file-level change]

## Validation

- [ ] Automated tests
- [ ] Production build or package validation
- [ ] Manual workflow exercised

## Review focus

- [Area where reviewer attention is most useful]

## Risk and rollback

- Risk:
- Rollback or recovery path:

## Related work

- Task, issue, specification, or incident:`,
  },
  {
    kind: "template",
    slug: "facts-assumptions-questions",
    title: "Facts, assumptions, and open questions",
    summary: "Separate confirmed evidence from working assumptions before a technical decision is made.",
    category: "Analysis",
    subjects: ["analysis", "evidence", "decision"],
    formatLabel: "Markdown",
    provenance: templateProvenance,
    content: `# Facts, assumptions, and open questions

## Confirmed facts

- Fact:
  - Evidence:
  - Source or timestamp:

## Working assumptions

- Assumption:
  - Why it is currently reasonable:
  - How it could be tested:

## Open questions

- Question:
  - Why it changes the decision:
  - Owner or next check:

## Current decision

- Decision or recommendation:
- Confidence and remaining uncertainty:`,
  },
];
