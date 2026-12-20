// Public configuration only. The Supabase anon/publishable key is safe to expose
// when RLS is enabled. NEVER put a service-role key or password here.
window.SALLY_CONFIG={
 supabaseUrl:"",           // e.g. https://YOURPROJECT.supabase.co
 supabaseAnonKey:"",       // publishable / anon key only
 bitPaymentUrl:"https://www.bitpay.co.il/app/me/E6E0F997-8D2F-CF9B-971D-1DF06A00A99CFA21",
 monthlyPriceIls:450,
 approvalHoldHours:48, // pending_approval window for Sally
 paymentWindowHours:24 // after approval, to pay via Bit
};
