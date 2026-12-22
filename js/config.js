// Public configuration only. The Supabase anon/publishable key is safe to expose
// when RLS is enabled. NEVER put a service-role key or password here.
window.SALLY_CONFIG={
 supabaseUrl:"",           // e.g. https://YOURPROJECT.supabase.co
 supabaseAnonKey:"",       // publishable / anon key only
 // No payment link in public code: Sally saves it in the private admin
 // settings; the DB releases it only to an approved student (migration 009).
 monthlyPriceIls:450,
 approvalHoldHours:48, // pending_approval window for Sally
 paymentWindowHours:24 // after approval, to pay via Bit
};
