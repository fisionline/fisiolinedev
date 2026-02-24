
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import path from 'path'

// Load .env from server root
dotenv.config({ path: path.resolve(__dirname, '../.env') })

console.log('Testing Service Role Insert...')
const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log('URL:', url)
console.log('Key (masked):', key ? key.substring(0, 10) + '...' : 'MISSING')

if (!url || !key) {
    console.error('Missing credentials')
    process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

async function test() {
    // Try to insert a dummy user into public.users
    // We need a valid UUID. Using a random one.
    const dummyId = '00000000-0000-0000-0000-000000000000'

    // First, we likely need an Auth user because of Foreign Key constraints?
    // "users_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id)
    // Ah! If I try to insert into `public.users` WITHOUT an `auth.users` record, 
    // I would get a Foreign Key Violation, NOT a RLS Policy Violation.
    // UNLESS RLS is checked BEFORE FK.

    // Check if auth user exists
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(dummyId)

    if (authError || !authUser.user) {
        console.log('Dummy Auth User not found. Creating one...')
        // Create dummy auth user
        const { data, error } = await supabase.auth.admin.createUser({
            email: 'test_rls_debug@test.com',
            password: 'Password123!',
            email_confirm: true,
            user_metadata: { nome: 'Test RLS' }
        })
        if (error) {
            console.error('Failed to create Auth User:', error.message)
            // If email exists, find it
            if (error.message.includes('already registered')) {
                console.log('User exists.')
            } else {
                return;
            }
        }
        console.log('Auth user created/exists.')
    }

    // Now try insert public user
    // We need the ID of the user we just created/found
    // Let's get the ID by email to be sure
    const { data: { users } } = await supabase.auth.admin.listUsers()
    const testUser = users.find(u => u.email === 'test_rls_debug@test.com')

    if (!testUser) {
        console.error('Could not find test user')
        return
    }

    console.log(`Attempting insert for ${testUser.id}...`)

    const { error } = await supabase
        .from('users')
        .upsert({
            id: testUser.id,
            email: 'test_rls_debug@test.com',
            nome: 'Test RLS',
            payment_status: 'pending'
        })

    if (error) {
        console.error('❌ Insert Failed:', error)
        console.error('Code:', error.code)
        console.error('Details:', error.details)
        console.error('Message:', error.message)
    } else {
        console.log('✅ Insert Success!')

        // Cleanup
        await supabase.from('users').delete().eq('id', testUser.id)
        await supabase.auth.admin.deleteUser(testUser.id)
        console.log('Cleanup done.')
    }
}

test()
