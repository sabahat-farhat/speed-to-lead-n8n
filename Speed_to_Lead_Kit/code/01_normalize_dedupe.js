// ============================================================
// Workflow "Lead Intake" — node: "Normalize & Dedupe" (Code)
// Mode: Run Once for All Items
// Cleans the form data, builds a lead_id, loads Config, and checks
// whether this email already came in recently (idempotency).
// ============================================================
const f = $('Lead Form').first().json;
const get = (...keys) => { for (const k of keys) if (f[k] !== undefined && f[k] !== null && String(f[k]).trim() !== '') return String(f[k]).trim(); return ''; };

// Config tab -> object
const cfg = {};
for (const r of $('Read Config').all().map(i => i.json)) if (r.key) cfg[String(r.key).trim()] = r.value;

const FREE = ['gmail.com','yahoo.com','hotmail.com','outlook.com','icloud.com','aol.com','proton.me','protonmail.com','live.com','ymail.com'];
const email = get('Work Email', 'email').toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`Invalid email submitted: "${email}"`);
const domain = email.split('@')[1];
let website = get('Company Website', 'website');
if (!website && !FREE.includes(domain)) website = domain;          // guess site from business email
if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;

const now = new Date();
const lead = {
  lead_id: 'L-' + now.toISOString().replace(/\D/g, '').slice(2, 14) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
  received_at: now.toISOString(),
  name: get('Full Name', 'name'),
  email,
  company: get('Company', 'company'),
  website,
  country: get('Country', 'country'),
  team_size: get('Team Size', 'team_size'),
  budget: get('Monthly Budget', 'budget'),
  message: get('What do you need help with?', 'message').slice(0, 1500),
  business_email: FREE.includes(domain) ? 'No' : 'Yes',
};

// ---- duplicate check ----
const hours = Number(cfg.dedupe_hours) || 24;
const existing = $('Read Leads').all().map(i => i.json)
  .filter(r => String(r.email || '').toLowerCase() === email)
  .filter(r => (now - new Date(r.received_at)) / 36e5 <= hours)
  .sort((a, b) => new Date(b.received_at) - new Date(a.received_at))[0];

return [{
  json: {
    ...lead,
    is_duplicate: !!existing,
    duplicate_of: existing ? existing.lead_id : '',
    duplicate_owner: existing ? existing.rep_name : '',
    cfg,
  },
}];
