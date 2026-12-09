// ============================================================
// Workflow "Claim Lead" — node: "Process Claim" (Code)
// Mode: Run Once for All Items
// Runs when a rep clicks the claim link in Slack. Records the
// response time and returns a web page with the drafted reply.
// ============================================================
const q = $('Claim Webhook').first().json.query || {};
const lead = $('Find Lead').all().map(i => i.json).find(r => r.lead_id === q.lead_id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const page = (title, color, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:Inter,Arial,sans-serif;background:#f3f6fb;margin:0;padding:40px;color:#1e2a44}
.card{max-width:720px;margin:auto;background:#fff;border-radius:14px;box-shadow:0 4px 24px rgba(30,42,68,.08);overflow:hidden}
.top{background:${color};color:#fff;padding:22px 28px}.top h1{margin:0;font-size:22px}.top p{margin:6px 0 0;opacity:.85}
.body{padding:24px 28px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;font-size:14px}
.lbl{color:#6b7489;font-size:12px}.draft{white-space:pre-wrap;background:#f7f9fc;border:1px solid #d9dfea;border-radius:10px;padding:16px;font-size:14px;line-height:1.5}
.btn{display:inline-block;background:#2f6feb;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600;margin-top:16px}</style></head>
<body><div class="card">${body}</div></body></html>`;

if (!lead) {
  return [{ json: { ok: false, html: page('Not found', '#b42318', `<div class="top"><h1>Lead not found</h1><p>${esc(q.lead_id)}</p></div>`) } }];
}
if (String(lead.status).trim() === 'Claimed') {
  return [{ json: { ok: false, html: page('Already claimed', '#b54708', `<div class="top"><h1>Already claimed</h1><p>${esc(lead.name)} was claimed by ${esc(lead.rep_name)} at ${esc(lead.claimed_at)}</p></div>`) } }];
}

const now = new Date();
const response_seconds = Math.max(0, Math.round((now - new Date(lead.assigned_at)) / 1000));
const mins = Math.floor(response_seconds / 60), secs = response_seconds % 60;
const took = mins ? `${mins}m ${secs}s` : `${secs}s`;
const lateNote = String(lead.status).trim() === 'Escalated' ? ' (after SLA breach)' : '';
const subject = `Re: ${lead.company || 'your inquiry'} — quick call this week?`;
const mailto = `mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lead.draft_reply)}`;

const html = page(`Claimed: ${lead.name}`, '#1b7f4b', `
<div class="top"><h1>✅ Lead claimed in ${took}${esc(lateNote)}</h1><p>${esc(lead.tier)} lead · score ${esc(lead.score)}/100 · assigned to ${esc(lead.rep_name)}</p></div>
<div class="body"><div class="grid">
<div><div class="lbl">Name</div>${esc(lead.name)}</div><div><div class="lbl">Company</div>${esc(lead.company)}</div>
<div><div class="lbl">Email</div>${esc(lead.email)}</div><div><div class="lbl">Country</div>${esc(lead.country)} (${esc(lead.region)})</div>
<div><div class="lbl">Team size / budget</div>${esc(lead.team_size)} · ${esc(lead.budget)}/mo</div><div><div class="lbl">Wants</div>${esc(lead.use_case)}</div>
</div><p class="lbl" style="margin-top:18px">What they do</p><div>${esc(lead.company_summary)}</div>
<p class="lbl" style="margin-top:18px">AI-drafted first reply (review before sending)</p><div class="draft">${esc(lead.draft_reply)}</div>
<a class="btn" href="${mailto}">✉️ Open draft in email</a></div>`);

return [{
  json: {
    ok: true,
    html,
    // these 4 map straight onto Leads columns in "Update Lead"
    lead_id: lead.lead_id, status: 'Claimed', claimed_at: now.toISOString(), response_seconds,
    slack_text: `✅ *${lead.rep_name}* claimed *${lead.name}* (${lead.company}) in *${took}*${lateNote}.`,
  },
}];
