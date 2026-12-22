// Sally Music Classes: email Sally the moment a registration request (or a
// "I paid" tap) lands, so she can approve right away and the student's
// private Bit button appears.
//
// Wiring (SETUP.md): Supabase Database Webhook on INSERT into
// public.notification_outbox -> this Edge Function, with header
// x-notify-secret matching the NOTIFY_WEBHOOK_SECRET function secret.
//
// Required function secrets (Supabase dashboard -> Edge Functions -> Secrets;
// never commit values): NOTIFY_WEBHOOK_SECRET, RESEND_API_KEY,
// NOTIFY_EMAIL_TO (Sally's inbox), NOTIFY_EMAIL_FROM (verified sender).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.
// Optional: ADMIN_URL (defaults to the live admin page),
// NOTIFY_WEBHOOK_URL (generic POST, e.g. Make/n8n; minimal payload, no PII).

const env = (k: string) => Deno.env.get(k) ?? "";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env("SUPABASE_SERVICE_ROLE_KEY"),
      authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`,
      "content-type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`rest ${path}: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const expected = env("NOTIFY_WEBHOOK_SECRET");
  if (!expected || req.headers.get("x-notify-secret") !== expected) {
    return json({ error: "unauthorized" }, 401);
  }
  if (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")) {
    return json({ error: "supabase env missing" }, 503);
  }

  let body: any = {};
  try { body = await req.json(); } catch { /* empty body = sweep pending */ }
  const outboxId = body?.record?.id ?? body?.outbox_id ?? null;

  const rows = await rest(
    `notification_outbox?status=eq.pending&order=created_at.asc&limit=20` +
      (outboxId ? `&id=eq.${encodeURIComponent(outboxId)}` : ""),
  );
  if (!rows?.length) return json({ sent: 0 });

  const adminUrl = env("ADMIN_URL") ||
    "https://sallymtech.github.io/Sally-Music-Classes/admin.html";
  let sent = 0;

  for (const row of rows) {
    try {
      const regs = await rest(
        `registrations?id=eq.${row.registration_id}` +
          `&select=status,start_month,students(full_name,phone),slots(starts_at,ends_at)`,
      );
      const reg = regs?.[0];
      if (!reg) throw new Error("registration missing");
      const name = reg.students?.full_name ?? "";
      const phone = reg.students?.phone ?? "";
      const slot = `${String(reg.slots?.starts_at ?? "").slice(0, 5)}–${
        String(reg.slots?.ends_at ?? "").slice(0, 5)}`;
      const isRequest = row.event_type === "registration_requested";
      const subject = isRequest
        ? `طلب تسجيل جديد بانتظار موافقتك — ${name} (الجمعة ${slot})`
        : `الطالب أبلغ أنه دفع عبر Bit — ${name} (الجمعة ${slot})`;
      const html = `<div dir="rtl" lang="ar" style="font-family:sans-serif">
        <h2>${esc(subject)}</h2>
        <p>الطالب: <strong>${esc(name)}</strong><br>
        الهاتف: <span dir="ltr">${esc(phone)}</span><br>
        موعد الجمعة: ${esc(slot)}<br>
        شهر البدء: ${esc(reg.start_month)}</p>
        <p>${isRequest
          ? "افتحي لوحة الإدارة ووافقي أو ارفضي — أول ما توافقين بيظهر للطالب زر Bit على صفحة المتابعة الخاصة فيه."
          : "افتحي لوحة الإدارة وأكّدي استلام الدفعة لتثبيت التسجيل."}</p>
        <p><a href="${esc(adminUrl)}">لوحة إدارة Sally Music Classes</a></p></div>`;

      let delivered = false;
      if (env("RESEND_API_KEY") && env("NOTIFY_EMAIL_TO") && env("NOTIFY_EMAIL_FROM")) {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            authorization: `Bearer ${env("RESEND_API_KEY")}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            from: env("NOTIFY_EMAIL_FROM"),
            to: [env("NOTIFY_EMAIL_TO")],
            subject,
            html,
          }),
        });
        if (!res.ok) throw new Error(`resend: ${res.status}`);
        delivered = true;
      }
      if (env("NOTIFY_WEBHOOK_URL")) {
        const res = await fetch(env("NOTIFY_WEBHOOK_URL"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            event: row.event_type,
            registration_id: row.registration_id,
            friday_slot: slot,
            start_month: reg.start_month,
            admin_url: adminUrl,
          }),
        });
        if (!res.ok) throw new Error(`webhook: ${res.status}`);
        delivered = true;
      }
      if (!delivered) {
        // No channel configured yet: leave pending so nothing is lost.
        return json({ sent, pending: rows.length - sent, error: "no channel configured" }, 503);
      }
      await rest(`notification_outbox?id=eq.${row.id}`, {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({
          status: "sent",
          sent_at: new Date().toISOString(),
          attempts: (row.attempts ?? 0) + 1,
          last_error: null,
        }),
      });
      sent++;
    } catch (e) {
      await rest(`notification_outbox?id=eq.${row.id}`, {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({
          status: "failed",
          attempts: (row.attempts ?? 0) + 1,
          last_error: String(e).slice(0, 500),
        }),
      }).catch(() => {});
    }
  }
  return json({ sent });
});
