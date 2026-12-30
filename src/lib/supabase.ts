import { createClient } from '@supabase/supabase-js'
// The single place Supabase is configured. Environment variables override these.
// The publishable key is safe in a browser; row level security protects the data.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://qaqizvszvvtwxpwrkkge.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_I3jjNIdRCZpUrPVVnH8oJA_u_O2aBn7')
