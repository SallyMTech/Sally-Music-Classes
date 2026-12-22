// Public configuration only. The Supabase anon/publishable key is safe to expose
// when RLS is enabled. NEVER put a service-role key or password here.
window.SALLY_CONFIG={
 supabaseUrl:"https://aolcfibkpvwaoiusmaeo.supabase.co", // Sally project created 2026-12-22 (public URL, not a secret)
 supabaseAnonKey:"",       // TODO activation: paste publishable/anon key only; empty = central registration stays OFF
 // No payment link in public code: Sally saves it in the private admin
 // settings; the DB releases it only to an approved student (migration 009).
 monthlyPriceIls:450,
 approvalHoldHours:48, // pending_approval window for Sally
 paymentWindowHours:24 // after approval, to pay via Bit
};
