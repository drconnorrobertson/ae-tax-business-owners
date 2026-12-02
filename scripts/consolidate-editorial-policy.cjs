'use strict';
const fs = require('node:fs');
const path = require('node:path');

const publicDirectory = path.resolve(__dirname, '../public');
const editorialPolicy = 'https://www.aetaxadvisors.com/editorial-policy/';
const legacyPath = '/editorial-standards/';
const redirect = require('../vercel.json').redirects.find(rule => rule.source === legacyPath);

if (!redirect?.permanent || redirect.destination !== editorialPolicy) {
  throw new Error('The old editorial standards page needs a permanent redirect.');
}

function updateDiscovery(file) {
  const name = path.basename(file);
  if (!name.endsWith('.html') && !/^sitemap.*\.xml$/.test(name)) return;
  const original = fs.readFileSync(file, 'utf8');
  const updated = name.endsWith('.html')
    ? original.replace(/(\bhref\s*=\s*["'])\/editorial-standards\/(?=["'])/gi, '$1' + editorialPolicy)
    : original.replace(/<url>\s*<loc>https:\/\/[^/<]+\/editorial-standards\/<\/loc>[\s\S]*?<\/url>\s*/g, '');
  if (updated !== original) fs.writeFileSync(file, updated);
}

fs.rmSync(path.join(publicDirectory, legacyPath, 'index.html'), {force: true});
for (const file of fs.readdirSync(publicDirectory, {recursive: true, withFileTypes: true})) {
  if (file.isFile()) updateDiscovery(path.join(file.parentPath, file.name));
}
