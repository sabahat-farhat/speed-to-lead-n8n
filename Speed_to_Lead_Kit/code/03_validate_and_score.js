// ============================================================
// node: "Validate & Score" (Code) — Mode: Run Once for All Items
// 1) Validates the AI's JSON against the expected shape.
//    If it's broken, uses a safe fallback instead of crashing.
// 2) Calculates the final score: 65% deterministic rules
//    (budget, team size, business email) + 35% AI intent.
// ============================================================
const lead = $('Normalize & Dedupe').first().json;
const cfg = lead.cfg;
const rawText = String($('Qualify Lead').first().json.text || '');

let ai, ai_status = 'ok';
try {
  const cleaned = rawText.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('{'), end = cleaned.lastIndexOf('}');
  ai = JSON.parse(cleaned.slice(start, end + 1));
  const okShape = typeof ai.company_summary === 'string' && typeof ai.use_case === 'string'
    && Number.isFinite(Number(ai.intent_score)) && typeof ai.draft_reply === 'string' && ai.draft_reply.length > 30;
  if (!okShape) throw new Error('AI JSON missing required fields');
  ai.intent_score = Math.max(0, Math.min(100, Math.round(Number(ai.intent_score))));
  ai.red_flags = Array.isArray(ai.red_flags) ? ai.red_flags.map(String).slice(0, 5) : [];
} catch (e) {
  ai_status = 'fallback';
  ai = {
    company_summary: 'AI qualification unavailable — review manually.',
    use_case: lead.message.slice(0, 80) || 'Not stated',
    intent_score: 50,
    intent_reason: `Fallback used: ${e.message}`,
    red_flags: ['AI output invalid'],
    draft_reply: `Hi ${lead.name.split(' ')[0] || 'there'},\n\nThanks for reaching out about ${lead.company || 'your team'}. I'd love to learn more about what you need and share how we can help. Would a 20-minute call this week work?\n\nBest,\n{{REP_NAME}}`,
  };
}

// ---- deterministic rule score (max 65) ----
const BUDGET = { '<$1k': 5, '$1k-5k': 15, '$5k-20k': 25, '$20k+': 30 };
const SIZE = { '1-10': 5, '11-50': 12, '51-200': 20, '201-1000': 25, '1000+': 25 };
const rules = (BUDGET[lead.budget] ?? 10) + (SIZE[lead.team_size] ?? 10) + (lead.business_email === 'Yes' ? 10 : 0);
const score = Math.round(rules + ai.intent_score * 0.35);

const hot = Number(cfg.hot_threshold) || 75, warm = Number(cfg.warm_threshold) || 45;
const tier = score >= hot ? 'Hot' : score >= warm ? 'Warm' : 'Cold';

return [{
  json: {
    company_summary: ai.company_summary,
    use_case: ai.use_case,
    intent_score: ai.intent_score,
    intent_reason: ai.intent_reason || '',
    red_flags: ai.red_flags,
    draft_reply: ai.draft_reply,
    rule_score: rules,
    score,
    tier,
    ai_status,
  },
}];
