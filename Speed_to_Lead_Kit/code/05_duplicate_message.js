// ============================================================
// node: "Duplicate Message" (Code) — Mode: Run Once for All Items
// Runs on the "duplicate" branch. Nothing is re-routed; the existing
// owner is told the lead came back (a strong buying signal).
// ============================================================
const l = $('Normalize & Dedupe').first().json;
return [{
  json: {
    slack_text: `🔁 *Repeat inquiry* from *${l.name}* (${l.email}, ${l.company}). Already assigned to *${l.duplicate_owner || 'a rep'}* as ${l.duplicate_of} — not routed again. They came back, so follow up fast!`,
    channel: l.cfg.slack_leads_channel,
    log: { timestamp: new Date().toISOString(), type: 'duplicate', workflow: 'Lead Intake', node: 'Normalize & Dedupe', message: `${l.email} duplicate of ${l.duplicate_of}` },
  },
}];
