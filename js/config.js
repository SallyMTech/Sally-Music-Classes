// Public configuration only. The Supabase anon/publishable key is safe to expose
// when RLS is enabled. NEVER put a service-role key or password here.
window.SALLY_CONFIG={
 supabaseUrl:"",           // e.g. https://YOURPROJECT.supabase.co
 supabaseAnonKey:"",       // publishable / anon key only
 // No payment link in public code: Sally sends Bit details privately after approval.
 monthlyPriceIls:450,
 approvalHoldHours:48, // pending_approval window for Sally
 paymentWindowHours:24 // after approval, to pay via Bit
};
