// Local preview only. GitHub Pages serves the same static files in production.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const allowed = new Set(['index.html','admin.html','styles.css','admin.css','app.js','admin.js','config.js','content.json']);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf'};
const port = Number(process.env.PORT || 4173);

const server = http.createServer((request,response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname).replace(/^\/+/, '') || 'index.html'; } catch { response.writeHead(400).end(); return; }
  if (!allowed.has(pathname) && !['assets/piyush-real-photo-black-hoodie.webp','assets/Piyush_Bhavsar_Resume.pdf'].includes(pathname)) { response.writeHead(404).end('Not found'); return; }
  const target = path.join(root,pathname);
  fs.readFile(target,(error,body) => {
    if (error) { response.writeHead(404).end('Not found'); return; }
    response.writeHead(200,{'Content-Type':types[path.extname(target)] || 'application/octet-stream','Cache-Control':'no-cache'}).end(body);
  });
});
server.listen(port,'127.0.0.1',() => console.log(`Portfolio preview: http://127.0.0.1:${port}`));
module.exports = server;
