import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
export function getSupabase(){
 const c=window.SALLY_CONFIG||{};
 if(!c.supabaseUrl||!c.supabaseAnonKey)return null;
 return createClient(c.supabaseUrl,c.supabaseAnonKey);}
export const isConfigured=()=>!!getSupabase();
