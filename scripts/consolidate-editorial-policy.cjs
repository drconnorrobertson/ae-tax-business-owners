'use strict';
const fs = require('node:fs');
const path = require('node:path');

const publicDirectory = path.resolve(__dirname, '../public');
const editorialPolicy = 'https://www.aetaxadvisors.com/editorial-policy/';
const legacyPath = '/editorial-standards/';
const {redirects} = require('../vercel.json');
const retired = new Map(redirects
  .filter(({source, permanent}) => permanent && (source === legacyPath || source.includes('/deep-dive/') || source.startsWith('/property-files/')))
  .map(({source, destination}) => [source, destination]));

if (retired.get(legacyPath) !== editorialPolicy) {
  throw new Error('The old editorial standards page needs a permanent redirect.');
}

function directLink(route, destination) {
  const slug = route.split('/').at(-2);
  if (route.includes('/deep-dive/')) return destination + '#check-' + slug;
  if (destination === '/property-files/') return destination + '#property-' + slug;
  return destination;
}

function updateDiscovery(file) {
  const name = path.basename(file);
  if (!name.endsWith('.html') && !/^sitemap.*\.xml$/.test(name)) return;
  const original = fs.readFileSync(file, 'utf8');
  const updated = name.endsWith('.html')
    ? original
      .replace(/<li\b[^>]*\bdata-library-item\b[^>]*>[\s\S]*?<\/li>/gi, item => {
        const href = item.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
        return retired.has(href) ? '' : item;
      })
      .replace(/(\bhref\s*=\s*["'])(\/[^"']*)(?=["'])/gi, (match, opening, route) => {
        const target = retired.get(route);
        return target ? opening + directLink(route, target) : match;
      })
    : original.replace(/<url>\s*<loc>https:\/\/[^/<]+(\/[^<]*)<\/loc>[\s\S]*?<\/url>\s*/g, (entry, route) => retired.has(route) ? '' : entry);
  if (updated !== original) fs.writeFileSync(file, updated);
}

fs.rmSync(path.join(publicDirectory, legacyPath, 'index.html'), {force: true});
for (const file of fs.readdirSync(publicDirectory, {recursive: true, withFileTypes: true})) {
  if (file.isFile()) updateDiscovery(path.join(file.parentPath, file.name));
}
