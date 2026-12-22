import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const mig = read("supabase/migrations/202612220009_private_bit_notifications.sql");
const mig10 = read("supabase/migrations/202612220010_fix_status_rpc_ambiguity.sql");
const mig11 = read("supabase/migrations/202612220011_fix_pgcrypto_search_path.sql");
const mig12 = read("supabase/migrations/202612220012_fix_registration_term_check.sql");
const mig13 = read("supabase/migrations/202612220013_fix_status_ambiguity.sql");
const mig14 = read("supabase/migrations/202612220014_admin_slots_read.sql");
const mig05 = read("supabase/migrations/202612200005_security_hardening.sql");
const mig08 = read("supabase/migrations/202612210008_exact_agreement_jan_jun_2027.sql");
const mig02 = read("supabase/migrations/202612200002_terms_agreement.sql");
const edge = read("supabase/functions/notify-registration/index.ts");
const booking = read("js/booking.js");
const admin = read("js/admin.js");
const adminHtml = read("admin.html");
const index = read("index.html");
const css = read("css/styles.css");

test("Bit URL lives only in private DB settings, never public code", () => {
  assert.match(mig, /create table if not exists public\.private_payment_settings/);
  assert.match(mig, /alter table public\.private_payment_settings enable row level security/);
  assert.match(mig, /revoke all on public\.private_payment_settings from public,anon,authenticated/);
  assert.match(mig, /admin_set_bit_payment_url/);
  assert.match(mig, /admin_bit_payment_status/);
  // No actual receive-money link anywhere in the public surface.
  for (const [name, text] of [["index", index], ["booking", booking], ["admin", admin], ["adminHtml", adminHtml], ["mig", mig], ["edge", edge]]) {
    assert.doesNotMatch(text, /bitpay\.co\.il\/app\/me\//i, name);
  }
});

test("status RPC releases Bit URL only after approval, inside window", () => {
  assert.match(mig, /bit_payment_url text/);
  assert.match(mig, /case when r\.status='approved_pending_payment'\s+and r\.payment_expires_at>now\(\)/);
  assert.match(mig, /else null end/);
  assert.match(mig, /status_token_hash=encode\(digest/);
  // Approval blocked until Sally saved the private link.
  assert.match(mig, /raise exception 'bit_not_configured'/);
});

test("new request reaches Sally immediately: outbox trigger + email function", () => {
  assert.match(mig, /create table if not exists public\.notification_outbox/);
  assert.match(mig, /registrations_notify_insert/);
  assert.match(mig, /'registration_requested'/);
  assert.match(mig, /'payment_submitted'/);
  assert.match(mig, /alter publication supabase_realtime add table public\.registrations/);
  assert.match(edge, /x-notify-secret/);
  assert.match(edge, /RESEND_API_KEY/);
  assert.match(edge, /NOTIFY_EMAIL_TO/);
  assert.doesNotMatch(edge, /re_[A-Za-z0-9]{10,}/); // no hardcoded Resend key
  assert.match(admin, /postgres_changes/);
  assert.match(admin, /Notification\.requestPermission/);
});

test("student sees Bit button only when approved; label is just Bit", () => {
  assert.match(booking, /approved_pending_payment"&&canShowBit\(st\)/);
  assert.match(booking, /bitButton\(st\.bit_payment_url\)/);
  assert.match(booking, /class="bit-pay-btn"/);
  assert.match(booking, /<strong dir="ltr">Bit<\/strong>/);
  assert.doesNotMatch(booking, /ادفعوا عبر Bit من الزر|Pay with Bit button/);
  assert.match(css, /\.bit-pay-btn\{/);
  assert.match(css, /\.bit-app-icon\{/);
  // Quiet polling while pending so the button appears without refresh.
  assert.match(booking, /scheduleStatusPoll\(ref,st\.status==="pending_approval"\?10000/);
  assert.match(booking, /scheduleStatusPoll\(reg,10000\)/);
  // No static Bit button/link in the public homepage.
  assert.doesNotMatch(index, /bit-pay-btn|bitpay\.co\.il/);
});

test("admin can save private Bit link; approval error guides Sally", () => {
  assert.match(adminHtml, /id="bitCard"/);
  assert.match(adminHtml, /id="bitUrl"/);
  assert.match(admin, /admin_set_bit_payment_url/);
  assert.match(admin, /admin_bit_payment_status/);
  assert.match(admin, /bit_not_configured/);
  // The saved URL is never prefilled back into the page.
  assert.doesNotMatch(admin, /bitUrl"\)\.value\s*=\s*row/);
});

test("status RPC columns qualified (live 42702 ambiguity regression)", () => {
  // Unqualified bit_payment_url/updated_at collided with RETURNS TABLE
  // output columns and broke every status lookup live (2026-12-22).
  for (const sql of [mig, mig10]) {
    assert.match(sql, /select pps\.bit_payment_url/);
    assert.match(sql, /pps\.updated_at/);
    assert.doesNotMatch(sql, /select bit_payment_url\s/);
    assert.doesNotMatch(sql, /is not null,updated_at/);
  }
  assert.match(mig10, /grant execute on function public\.get_registration_status\(uuid,text\)\s+to anon,authenticated/);
});

test("pgcrypto digest resolves: extensions on pinned search_path (live 42883)", () => {
  // Supabase installs pgcrypto in `extensions`; functions pinning
  // search_path=public broke digest() in status/registration RPCs.
  assert.match(mig11, /set search_path = public, extensions/);
  assert.match(mig11, /pg_proc/);
});

test("registration_term check allows jan_jun_2027 (live submit 23514)", () => {
  // 002 constrained registration_term='annual'; 008 inserts
  // 'jan_jun_2027' -> every live registration failed generic error.
  assert.match(mig02, /check\(registration_term='annual'\)/);
  assert.match(mig08, /'jan_jun_2027'/);
  assert.match(mig12, /registration_term in \('annual','jan_jun_2027'\)/);
  assert.match(mig12, /drop constraint/);
});

test("status ambiguity qualified in registration RPCs (live 42702)", () => {
  // Exact-payload live probe after 012: 42702 "status" is ambiguous --
  // RETURNS TABLE(status) vs unqualified slot_assignments.status.
  assert.match(mig13, /slot_assignments\.status in \('held','active'\)/);
  assert.doesNotMatch(mig13, /where slot_id=p_slot_id and status in/);
  assert.match(mig13, /r\.status='pending_approval'/);
  assert.match(mig13, /coalesce\(r\.payment_submitted_at,v_at\)/);
  assert.match(mig13, /search_path=public,extensions/);
  assert.doesNotMatch(mig08, /where slot_id=p_slot_id and status in/);
});

test("admin dashboard can read slots; anon/public cannot (live permission denied)", () => {
  // 005 revoked slots from everyone (timetable only via availability RPC),
  // but admin.js embeds slots(starts_at,ends_at) -> Sally's dashboard died
  // with "permission denied for table slots" (2026-12-22 screenshot).
  assert.match(mig05, /revoke all on public\.slots from anon, authenticated/);
  assert.match(admin, /slots\(starts_at,ends_at\)/);
  assert.match(mig14, /create policy admin_read_slots on public\.slots\s+for select to authenticated\s+using \(public\.is_admin\(\)\)/);
  assert.match(mig14, /grant select on public\.slots to authenticated/);
  assert.match(mig14, /revoke all on public\.slots from public, anon/);
  assert.doesNotMatch(mig14, /grant [^;]*on public\.slots to (anon|public)/);
  assert.doesNotMatch(mig14, /using\s*\(\s*true\s*\)/);
});
