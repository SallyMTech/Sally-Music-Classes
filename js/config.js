// Public configuration only. The Supabase anon/publishable key is safe to expose
// when RLS is enabled. NEVER put a service-role key or password here.
window.SALLY_CONFIG={
 supabaseUrl:"https://aolcfibkpvwaoiusmaeo.supabase.co", // Sally project created 2026-12-22 (public URL, not a secret)
 supabaseAnonKey:"sb_publishable_Hk19cyiTcKzClurGTMBfHQ_tOhKchL4", // publishable key (public, RLS-protected); migrations 001-009 live 2026-12-22
 // No payment link in public code: Sally saves it in the private admin
 // settings; the DB releases it only to an approved student (migration 009).
 monthlyPriceIls:450,
 approvalHoldHours:48, // pending_approval window for Sally
 paymentWindowHours:24 // after approval, to pay via Bit
};
