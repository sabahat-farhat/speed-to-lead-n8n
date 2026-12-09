# Speed-to-Lead: AI Lead Qualification & Routing (n8n)

Every inbound lead is cleaned, enriched, qualified by AI + rules, routed fairly to an SDR and posted to Slack **within seconds**, with an AI-drafted first reply. If a Hot/Warm lead isn't claimed within the SLA, the manager is alerted automatically.

▶️ **Demo:** ✏️ *Loom link*

## Architecture

```mermaid
flowchart TD
  F[Web form] --> D{Duplicate within 24h?}
  D -- yes --> DUP[Slack: repeat inquiry, not re-routed]
  D -- no --> W[Fetch company website - best effort]
  W --> AI[Gemini: summary, use case, intent, draft reply]
  AI --> V[Validate JSON schema, fallback if invalid]
  V --> S[Score = 65% rules + 35% AI intent -> Hot/Warm/Cold]
  S --> R[Fair routing: region, active, capacity, load]
  R --> SH[(Google Sheets: Leads, Reps)]
  R --> SL[Slack alert + Claim link]
  SL --> T{Hot/Warm?}
  T -- yes --> WT[Wait SLA minutes] --> C{Claimed?}
  C -- no --> M[Escalate to #sales-managers]
  CL[Rep clicks Claim] --> P[Record response time, show drafted reply]
  E[Error workflow] -.-> A[Slack alert + Error_Log]
```

## Key design decisions
- **Idempotent:** the same email within 24h is never routed twice; the owner is told the lead came back.
- **Deterministic first:** 65% of the score is rules (budget, team size, business email); AI adds an intent signal. Predictable and auditable.
- **Validated AI output:** JSON is schema-checked; on failure a safe fallback keeps the lead moving (`ai_status = fallback`).
- **Best-effort enrichment:** a dead website never blocks a lead.
- **Fair routing:** lowest load relative to capacity, then longest since last assignment; cross-region fallback.
- **Human in the loop:** AI drafts the first reply; the rep reviews before sending.
- **Config, not code:** SLA, thresholds and channels live in a Config sheet.
- **Observability:** Dashboard (avg routing time, avg claim time, SLA breaches, per-rep), Error_Log, Slack alerts.

## Results (test run)
✏️ e.g. "4 test leads: routed in __–__ seconds; 1 duplicate blocked; 1 SLA breach escalated; 1 AI failure handled by fallback."

## Stack (all free)
n8n (self-hosted) · Google Gemini (free tier) · Google Sheets · Slack (free workspace)

## Repo
`workflows/` exported n8n workflows · `code/` Code-node JavaScript · `mock-data/` Google Sheet template · `screenshots/`

## Next steps
Slack interactive buttons (needs a public URL), CRM sync (HubSpot free), rep working-hours/time-zone rules, a labelled eval set for qualification accuracy.

## Who built what
✏️ I designed and built the workflows, data model, routing and scoring logic. AI tools helped draft parts of the JavaScript, which I reviewed and tested.
