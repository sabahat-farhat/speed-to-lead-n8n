// ============================================================
// node: "Check SLA" (Code) — Mode: Run Once for All Items
// Runs after the Wait. Reads the lead's CURRENT status from the
// sheet: if nobody claimed it, it's an SLA breach → escalate.
// ============================================================
const r = $('Route Lead').first().json;
const current = $('Get Lead Status').all().map(i => i.json).find(x => x.lead_id === r.lead_id) || {};
const breached = String(current.status || '').trim() !== 'Claimed';
const now = new Date().toISOString();
return [{
  json: {
    breached,
    lead_id: r.lead_id,
    status: breached ? 'Escalated' : current.status,
    sla_breached: breached ? 'Yes' : 'No',
    escalated_at: breached ? now : '',
    manager_text: `🚨 *SLA breach* — ${r.tier} lead *${r.name}* (${r.company}, score ${r.score}) was assigned to *${r.rep_name}* ${r.sla_minutes} min ago and is still unclaimed.\nPlease reassign or follow up now. Lead ID: ${r.lead_id}`,
  },
}];
