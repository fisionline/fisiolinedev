import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
// Prioritize Service Role Key for server-side operations
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
    console.error('SERVER: Missing Supabase URL or Key')
    throw new Error('Missing Supabase credentials')
}

const isServiceKey = supabaseKey === process.env.SUPABASE_SERVICE_ROLE_KEY
console.log(`[SupabaseClient] Initialized with ${isServiceKey ? 'SERVICE_ROLE_KEY' : 'ANON_KEY'} (${supabaseKey.substring(0, 5)}...)`)

export const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
})
