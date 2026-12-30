import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("index.html", "utf8");
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual(duplicates, [], "HTML element IDs must be unique.");

const knownIds = new Set(ids);
const anchors = [...html.matchAll(/href=["']#([^"']+)["']/g)].map((match) => match[1]);
for (const anchor of anchors) {
  assert.ok(knownIds.has(anchor), `In-page link #${anchor} must point to an existing element.`);
}

const localAssets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((path) => path && !/^(?:https?:|#|mailto:|data:|javascript:)/i.test(path));
for (const asset of new Set(localAssets)) {
  const cleanPath = decodeURIComponent(asset.split(/[?#]/, 1)[0]);
  assert.ok(fs.existsSync(cleanPath), `Referenced local asset is missing: ${cleanPath}`);
}

assert.match(html, /<html lang="en">/i, "The page should declare its document language.");
assert.match(html, /<meta name="viewport"/i, "The page should include a mobile viewport.");

const photoQueries = [...html.matchAll(/data-photo-query="([^"]+)"/g)].map((match) => match[1]);
assert.ok(photoQueries.length >= 20, "The photo library should expose its complete category directory.");
assert.ok(photoQueries.every((query) => !/\\bOR\\b/.test(query)), "Photo category queries must use Openverse-supported pipe OR syntax.");
console.log(`OmniHub site integrity checks passed: ${ids.length} unique IDs, ${new Set(anchors).size} valid in-page links, ${new Set(localAssets).size} local assets.`);
