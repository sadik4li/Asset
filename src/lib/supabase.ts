import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://msfmieuejonswhvjieyu.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
