import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => fs.readFileSync(path, "utf8");
const sql = read("supabase/upgrade-features.sql");
const schema = read("supabase/schema.sql");
const photos = read("photos.js");
const auth = read("auth.js");
const cart = read("cart.js");

assert.match(sql, /values\s*\('omnihub-photos','omnihub-photos',false,/i,
  "Photo originals must be stored in a private bucket.");
assert.match(sql, /Users read own or approved OmniHub photos/i,
  "Storage reads must be limited to owners and approved listings.");
assert.match(sql, /listing\.status='approved' or listing\.user_id=\(select auth\.uid\(\)\)/i,
  "Pending photo files must not be readable by other users.");
assert.match(photos, /createSignedUrl\(path,3600\)/,
  "Photo previews must use temporary signed URLs.");
assert.doesNotMatch(photos, /getPublicUrl\(/,
  "Private photo uploads must not use public URLs.");
assert.match(schema, /revoke update on public\.profiles from authenticated/i,
  "Profile updates must revoke broad column update privileges.");
assert.match(schema, /grant update \(display_name, avatar_url\) on public\.profiles to authenticated/i,
  "Members may only edit approved profile columns.");
assert.match(auth, /signUp\(/, "Email registration flow should remain present.");
assert.match(auth, /signInWithPassword\(/, "Password sign-in flow should remain present.");
assert.match(cart, /order_requests/, "Cart should save order requests, not claim payment.");
console.log("OmniHub security regression checks passed.");
