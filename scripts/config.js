const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function readEnvFile() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    result[match[1]] = value;
  }
  return result;
}

function isSecretKey(key) {
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload.role === 'service_role';
  } catch { return false; }
}

function loadConfig({ requireConfigured = false } = {}) {
  const file = readEnvFile();
  const supabaseUrl = (process.env.SUPABASE_URL ?? file.SUPABASE_URL ?? '').trim();
  const supabasePublishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY ?? file.SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  if (supabasePublishableKey && isSecretKey(supabasePublishableKey)) throw new Error('Use a Supabase publishable key. Secret and service_role keys must never be included in a static site.');
  if (Boolean(supabaseUrl) !== Boolean(supabasePublishableKey)) throw new Error('Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in .env.');
  if (supabaseUrl) {
    if (/^postgres(?:ql)?:\/\//i.test(supabaseUrl)) throw new Error('SUPABASE_URL must be the HTTPS Project URL from Supabase Settings → API, not a PostgreSQL connection string.');
    let url;
    try { url = new URL(supabaseUrl); } catch { throw new Error('SUPABASE_URL must be a valid HTTPS URL.'); }
    if (url.protocol !== 'https:') throw new Error('SUPABASE_URL must use HTTPS.');
  }
  if (requireConfigured && !supabaseUrl) throw new Error('Supabase configuration is missing. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before deployment.');
  return { supabaseUrl, supabasePublishableKey };
}

function configSource(config) {
  return `// Generated from .env or GitHub Actions variables. Do not edit directly.\nwindow.PORTFOLIO_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
}

module.exports = { root, loadConfig, configSource };
