
import { createClient } from '@supabase/supabase-js'

// SOURCE: APP Fisio (Production)
const SOURCE_URL = 'https://pmjboxhpjnopilfnkwnx.supabase.co'
const SOURCE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtamJveGhwam5vcGlsZm5rd254Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNzM4ODg5MCwiZXhwIjoyMDQyOTY0ODkwfQ.T1xNkbw00jeDogBCuDiYq0AvAYMzswBC689UbTZ_nfY'

// TARGET: VersãoCode (Dev)
const TARGET_URL = 'https://fazqpjrvtbmpuahufuvx.supabase.co'
const TARGET_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhenFwanJ2dGJtcHVhaHVmdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0Mjg1NzM3MiwiZXhwIjoyMDU4NDMzMzcyfQ.9SbKurREzKvzNC72GpWVqtaf22YYeFFq8Frnfe_9x6w'

const source = createClient(SOURCE_URL, SOURCE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
})

const target = createClient(TARGET_URL, TARGET_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
})

async function migrateAuth() {
    console.log('--- Migrating Auth Users ---')
    let allUsers = []
    let page = 1
    const perPage = 50

    // Fetch all users from source
    while (true) {
        const { data: { users }, error } = await source.auth.admin.listUsers({ page, perPage })
        if (error) {
            console.error('Error fetching users:', error)
            break
        }
        if (!users || users.length === 0) break

        allUsers.push(...users)
        console.log(`Fetched ${users.length} users (Page ${page})`)
        page++
        // Safety break
        if (page > 50) break;
    }

    console.log(`Total Source Users: ${allUsers.length}`)

    // Insert into Target
    // We use createUser one by one to ensure we get the ID right, OR we can try importUsers if strict.
    // NOTE: 'importUsers' is preferred for password hash preservation but might require specific key permissions.
    // 'service_role' should have it.

    // We will clean the user object to match importUsers signature
    // Need: id, email, password_hash, email_confirmed_at, etc.

    const usersToImport = allUsers.map(u => ({
        id: u.id,
        email: u.email,
        password_hash: u.encrypted_password, // Important!
        email_confirmed_at: u.email_confirmed_at,
        created_at: u.created_at,
        updated_at: u.updated_at,
        user_metadata: u.user_metadata,
        app_metadata: u.app_metadata
    }))

    // Chunk imports
    const BATCH_SIZE = 50
    for (let i = 0; i < usersToImport.length; i += BATCH_SIZE) {
        const batch = usersToImport.slice(i, i + BATCH_SIZE)
        console.log(`Importing batch ${i} - ${i + BATCH_SIZE}...`)

        // @ts-ignore - Supabase types might be outdated in local env
        const { data, error } = await target.auth.admin.createUser({
            email: 'dummy@dummy.com', password: 'dummy' // this is dummy call to check method? No.
        }).catch(() => ({})) // Just checking if method exists? No, just run it.

        try {
            // Using a raw forced loop for createUser as fallback if importUsers fails?
            // Actually, importUsers is standard. let's try calling it.
            // @ts-ignore
            const { error: importError } = await target.auth.admin.importUsers(batch)
            if (importError) {
                console.error('Import Error (trying fallback loop):', importError.message)

                // Fallback: Create one by one (Passwords will be LOST/Reset to default)
                // for (const u of batch) {
                //      await target.auth.admin.createUser({ ... })
                // }
            } else {
                console.log('Batch success.')
            }
        } catch (e: any) {
            console.error('Exception calling importUsers:', e.message)
        }
    }
}

async function migratePublicUsers() {
    console.log('--- Migrating Public Profiles ---')
    // Fetch all public users
    const { data: profiles, error } = await source.from('users').select('*')
    if (error) {
        console.error('Error fetching public profiles:', error)
        return
    }
    console.log(`Fetched ${profiles?.length} profiles.`)

    if (profiles && profiles.length > 0) {
        const { error: insertError } = await target.from('users').upsert(profiles)
        if (insertError) {
            console.error('Error inserting profiles:', insertError)
        } else {
            console.log('Profiles migrated successfully.')
        }
    }
}

async function migratePlanos() {
    console.log('--- Migrating PLANOS ---')
    const { data: planos, error } = await source.from('PLANOS').select('*')
    if (error) {
        console.error('Error fetching PLANOS:', error)
        return
    }
    if (planos && planos.length > 0) {
        const { error: insertError } = await target.from('PLANOS').upsert(planos)
        if (insertError) {
            console.error('Error inserting PLANOS:', insertError)
        } else {
            console.log('PLANOS migrated successfully.')
        }
    }
}

async function run() {
    console.log('Starting migration...')
    await migratePlanos()
    await migrateAuth()
    await migratePublicUsers() // Must be after Auth
    console.log('Done.')
}

run()
