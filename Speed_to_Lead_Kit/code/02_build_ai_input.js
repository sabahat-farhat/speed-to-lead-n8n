// ============================================================
// node: "Build AI Input" (Code) — Mode: Run Once for All Items
// Turns the fetched website HTML into short plain text and builds
// the qualification prompt. If the site couldn't be fetched, the
// AI is told so (enrichment is best-effort, never blocks a lead).
// ============================================================
const lead = $('Normalize & Dedupe').first().json;
const site = $('Fetch Website').first().json;

let siteText = '';
const raw = typeof site.data === 'string' ? site.data : '';
if (raw) {
  siteText = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&amp;|&#\d+;|&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2500);
}
const enrichment = siteText ? 'ok' : 'unavailable';

const prompt = `You qualify inbound B2B sales leads for an outsourced sales (SDR) agency.
Return ONLY a JSON object, no markdown, no code fences, with exactly these keys:
{
  "company_summary": "one sentence on what the company does (use the website text if given, else say 'Not enough information')",
  "use_case": "one short phrase: what they want from us",
  "intent_score": 0-100 integer: how serious and ready to buy they seem, based ONLY on their message and company,
  "intent_reason": "one short sentence",
  "red_flags": ["short strings", "empty array if none"],
  "draft_reply": "a warm, specific 70-110 word first-reply email from {{REP_NAME}} that references their need and proposes a 20-minute call this week. Plain text. Start with 'Hi <first name>,' and end with '{{REP_NAME}}'."
}
Do not invent facts about the company that are not in the text below.

LEAD:
Name: ${lead.name}
Company: ${lead.company}
Country: ${lead.country}
Team size: ${lead.team_size}
Monthly budget: ${lead.budget}
Business email: ${lead.business_email}
Message: ${lead.message}

WEBSITE TEXT (${enrichment}):
${siteText || '(could not fetch website)'}`;

return [{ json: { prompt, enrichment } }];
