const fs = require('node:fs');
const path = require('node:path');
const { root, loadConfig, configSource } = require('./config');

try {
  const config = loadConfig();
  fs.writeFileSync(path.join(root, 'config.js'), configSource(config));
  console.log(config.supabaseUrl ? 'Supabase browser config generated.' : 'Local config generated without Supabase; bundled content will be used.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
