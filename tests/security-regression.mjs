import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => fs.readFileSync(path, "utf8");
const sql = read("supabase/upgrade-features.sql");
const schema = read("supabase/schema.sql");
const photos = read("photos.js");
const auth = read("auth.js");
const cart = read("cart.js");
const calls = read("calls.js");

assert.match(sql, /values\s*\(\s*'omnihub-photos'\s*,\s*'omnihub-photos'\s*,\s*false\s*,/i,
  "Photo originals must be stored in a private bucket.");
assert.match(sql, /Users read own or approved OmniHub photos/i,
  "Storage reads must be limited to owners and approved listings.");
assert.match(sql, /listing\.status\s*=\s*'approved' or listing\.user_id\s*=\s*\(select auth\.uid\(\)\)/i,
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

const market = read("market.js");
assert.match(market, /add\.dataset\.productId = product\.id/,
  "Live marketplace cart buttons must carry the database product ID.");
assert.match(cart, /client\.rpc\("create_order_request"/,
  "Orders must be created through the server-side price-checking function.");
assert.doesNotMatch(cart, /from\("order_requests"\)\.insert/,
  "Browsers must not be allowed to submit client-calculated order totals.");
assert.match(sql, /create or replace function public\.create_order_request/i,
  "The database must expose a server-side order request function.");
assert.match(sql, /sum\s*\(\s*price\s*\*\s*quantity\s*\)/i,
  "Order totals must be calculated from current database product prices.");
assert.match(sql, /grant execute on function public\.create_order_request\(jsonb\) to authenticated/i,
  "Only authenticated users should be able to call the order function.");

const photoUpload = photos.indexOf('.upload(path,file');
const photoInsert = photos.indexOf('.from("photo_listings").insert', photoUpload);
const photoSignedUrl = photos.indexOf('.createSignedUrl(path,3600)', photoUpload);
assert.ok(photoUpload >= 0 && photoInsert > photoUpload,
  "Photo listing metadata must be inserted after a successful private upload.");
assert.ok(photoSignedUrl === -1 || photoSignedUrl > photoInsert,
  "Signed photo URLs must not be requested before the listing row exists, because storage RLS checks listing ownership.");

const orderFunctionStart = sql.indexOf("create or replace function public.create_order_request");
const orderFunctionEnd = sql.indexOf("$;", orderFunctionStart) + 3;
const orderFunction = sql.slice(orderFunctionStart, orderFunctionEnd);
assert.match(orderFunction, /security definer\s+set search_path = ''/i,
  "Order creation must run through a locked-down database function.");
assert.match(orderFunction, /returning inserted_order\.id into v_order_id/i,
  "The order function must return the inserted order ID.");
assert.match(sql, /revoke insert on public\.order_requests from anon, authenticated/i,
  "Clients must not directly insert arbitrary order totals.");
assert.doesNotMatch(sql, /create policy "Buyers create own order requests"/i,
  "Order creation must not be exposed through a permissive insert policy.");

for (const table of ["learning_progress", "order_requests", "travel_reviews", "task_submissions", "photo_listings"]) {
  const declarations = sql.split("create table if not exists public." + table).length - 1;
  assert.equal(declarations, 1, `Feature migration must define public.${table} exactly once.`);
}
assert.equal(sql.split("create or replace function public.create_order_request").length - 1, 1,
  "The feature migration must define the order function exactly once.");

assert.match(calls, /getUserMedia\\(/,
  "Audio/video calls must request real microphone or camera media.");
assert.match(calls, /new RTCPeerConnection\\(/,
  "Calls must establish a real WebRTC peer connection.");
assert.ok(calls.includes('table: "call_signals"'),
  "Calls must subscribe to authenticated signaling events.");
assert.match(calls, /sendSignal\\("offer"/,
  "Call initiation must send a WebRTC offer to the recipient.");
assert.match(calls, /sendSignal\\("answer"/,
  "Call acceptance must return a WebRTC answer.");
assert.match(sql, /create table if not exists public\\.call_signals/i,
  "The database migration must create the private call signaling table.");
assert.ok(sql.includes("Call participants read their signals"),
  "Only call participants may read signaling messages.");
assert.ok(sql.includes("Signed-in users send call signals"),
  "Only authenticated callers may create signaling messages.");
assert.match(indexHtml(), /calls\\.js/,
  "The published page must load the real call module.");

function indexHtml() { return read("index.html"); }
