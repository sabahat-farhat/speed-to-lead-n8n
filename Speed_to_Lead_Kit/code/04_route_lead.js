// ============================================================
// node: "Route Lead" (Code) — Mode: Run Once for All Items
// Fair routing: same region → active → under capacity →
// fewest open leads → longest since last assignment.
// Falls back to any region, then to the least-loaded rep overall.
// Output = one Leads row (+ extra fields for Slack / rep update).
// ============================================================
const lead = $('Normalize & Dedupe').first().json;
const q = $('Validate & Score').first().json;
const cfg = lead.cfg;

const REGION = {
  'USA': 'North America', 'United States': 'North America', 'Canada': 'North America',
  'UK': 'Europe', 'United Kingdom': 'Europe', 'Germany': 'Europe', 'France': 'Europe', 'Netherlands': 'Europe',
  'UAE': 'Middle East & Asia', 'Saudi Arabia': 'Middle East & Asia', 'Pakistan': 'Middle East & Asia',
  'India': 'Middle East & Asia', 'Singapore': 'Middle East & Asia', 'Australia': 'Middle East & Asia',
};
const region = REGION[lead.country] || 'North America';
const num = v => Number(String(v ?? '').replace(/,/g, '')) || 0;

const reps = $('Read Reps').all().map(i => i.json).filter(r => r.rep_id)
  .map(r => ({ ...r, open: num(r.open_leads), cap: num(r.max_open_leads), last: new Date(r.last_assigned_at || 0).getTime() || 0 }));
const active = reps.filter(r => String(r.active).trim().toLowerCase() === 'yes');
if (!active.length) throw new Error('No active reps in the Reps sheet');

const fair = (a, b) => (a.open / Math.max(a.cap, 1)) - (b.open / Math.max(b.cap, 1)) || a.open - b.open || a.last - b.last;
let pool = active.filter(r => r.region === region && r.open < r.cap), route_note = `Region match (${region})`;
if (!pool.length) { pool = active.filter(r => r.open < r.cap); route_note = `No free rep in ${region} — routed cross-region`; }
if (!pool.length) { pool = active; route_note = 'All reps at capacity — assigned to least loaded (over capacity)'; }
const rep = pool.sort(fair)[0];

const now = new Date();
const draft = q.draft_reply.replace(/\{\{REP_NAME\}\}/g, rep.name);
const routing_seconds = Math.round((now - new Date(lead.received_at)) / 100) / 10;
const needs_sla = q.tier !== 'Cold';
const claimUrl = `${cfg.claim_base_url}?lead_id=${encodeURIComponent(lead.lead_id)}&rep_id=${encodeURIComponent(rep.rep_id)}`;

const icon = { Hot: '🔥', Warm: '🌤️', Cold: '🧊' }[q.tier];
const who = rep.slack_user_id ? `<@${rep.slack_user_id}>` : `*${rep.name}*`;
const slack_text =
`${icon} *${q.tier.toUpperCase()} lead* (score ${q.score}/100) → ${who}
*${lead.name}* · ${lead.company || 'n/a'} · ${lead.country} · ${lead.team_size} people · ${lead.budget}/mo
> ${lead.message.slice(0, 200)}
*What they do:* ${q.company_summary}
*Wants:* ${q.use_case}   *Intent:* ${q.intent_score}/100 — ${q.intent_reason}${q.red_flags.length ? `\n⚠️ *Flags:* ${q.red_flags.join(', ')}` : ''}
_Routing: ${route_note} · routed in ${routing_seconds}s_
${needs_sla ? `⏱️ Claim within *${cfg.sla_minutes} min* → <${claimUrl}|✋ Claim lead & see drafted reply>` : `🧊 Added to nurture — no SLA. <${claimUrl}|Open lead>`}`;

return [{
  json: {
    // ---- Leads sheet columns ----
    lead_id: lead.lead_id, received_at: lead.received_at, name: lead.name, email: lead.email, company: lead.company,
    website: lead.website, country: lead.country, region, team_size: lead.team_size, budget: lead.budget, message: lead.message,
    business_email: lead.business_email, company_summary: q.company_summary, use_case: q.use_case,
    intent_score: q.intent_score, score: q.score, tier: q.tier, ai_status: q.ai_status,
    rep_id: rep.rep_id, rep_name: rep.name, status: needs_sla ? 'Assigned' : 'Nurture',
    assigned_at: now.toISOString(), routing_seconds, claimed_at: '', response_seconds: '',
    sla_breached: needs_sla ? '' : 'N/A', escalated_at: '', draft_reply: draft,
    // ---- extras for later nodes ----
    needs_sla, sla_minutes: Number(cfg.sla_minutes) || 5, slack_text,
    slack_leads_channel: cfg.slack_leads_channel, slack_manager_channel: cfg.slack_manager_channel,
    rep_update: { rep_id: rep.rep_id, open_leads: rep.open + 1, last_assigned_at: now.toISOString() },
  },
}];
