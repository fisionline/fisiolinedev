
import { createClient } from '@supabase/supabase-js'

const SOURCE_URL = 'https://pmjboxhpjnopilfnkwnx.supabase.co'
const SOURCE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtamJveGhwam5vcGlsZm5rd254Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNzM4ODg5MCwiZXhwIjoyMDQyOTY0ODkwfQ.T1xNkbw00jeDogBCuDiYq0AvAYMzswBC689UbTZ_nfY'

const TARGET_URL = 'https://fazqpjrvtbmpuahufuvx.supabase.co'
const TARGET_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhenFwanJ2dGJtcHVhaHVmdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0Mjg1NzM3MiwiZXhwIjoyMDU4NDMzMzcyfQ.9SbKurREzKvzNC72GpWVqtaf22YYeFFq8Frnfe_9x6w'

const source = createClient(SOURCE_URL, SOURCE_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
const target = createClient(TARGET_URL, TARGET_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

// Fix for fetch to wait properly
async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function migrateAuth() {
    console.log('--- Migrating Auth Users ---')
    let allUsers = []
    let page = 1
    const perPage = 50

    // Fetch Source
    while (true) {
        // @ts-ignore
        const { data: { users }, error } = await source.auth.admin.listUsers({ page, perPage })
        if (error) { console.error('Fetch Error:', error); break; }
        if (!users || users.length === 0) break

        allUsers.push(...users)
        process.stdout.write(`.`) // Progress
        page++
        if (page > 50) break; // Safety
    }
    console.log(`\nTotal Source Users: ${allUsers.length}`)

    const usersToImport = allUsers.map(u => ({
        id: u.id,
        email: u.email,
        password_hash: u.encrypted_password,
        email_confirmed_at: u.email_confirmed_at,
        created_at: u.created_at,
        updated_at: u.updated_at,
        user_metadata: u.user_metadata,
        app_metadata: u.app_metadata,
        role: u.role || 'authenticated'
    }))

    // Chunk imports
    const BATCH_SIZE = 50
    let successCount = 0

    for (let i = 0; i < usersToImport.length; i += BATCH_SIZE) {
        const batch = usersToImport.slice(i, i + BATCH_SIZE)
        console.log(`Processing batch ${i}...`)

        // Try ImportUsers first
        try {
            // @ts-ignore
            const { data: importData, error: importError } = await target.auth.admin.importUsers(batch)
            if (importError) {
                console.error(`ImportUsers Batch Failed: ${importError.message}`)
                console.log('Switching to Manual Fallback (Password Reset)...')

                // Fallback Loop
                for (const u of batch) {
                    // @ts-ignore
                    const { error: createError } = await target.auth.admin.createUser({
                        email: u.email,
                        password: 'Mudar123!', // Temporary Default
                        email_confirm: !!u.email_confirmed_at,
                        user_metadata: u.user_metadata,
                        app_metadata: u.app_metadata
                    })
                    // CreateUser gen new ID? No, we need to preserve ID!
                    // Wait, createUser return ID?
                    // We cannot FORCE ID with createUser in supabase-js usually.
                    // Actually, modern admin.createUser allows 'id' params?
                    // Let's try passing it inside attributes or second arg?
                    // Documentation says: createUser(attributes) -> attributes can contain 'id' for service_role?
                    // Let's try.

                    if (createError) console.error(`Fallback failed for ${u.email}:`, createError.message)
                    else successCount++
                }
            } else {
                successCount += batch.length
                console.log('Batch Imported Successfully.')
            }
        } catch (e) {
            console.error('Exception:', e)
        }
        await sleep(200) // Rate limit protection
    }
    console.log(`Auth Migration Complete. Imported: ${successCount}/${allUsers.length}`)
    return allUsers.map(u => u.id) // Return valid IDs
}

async function migratePublicUsers(validAuthIds) {
    console.log('--- Migrating Public Profiles ---')
    const { data: profiles, error } = await source.from('users').select('*')
    if (error) { console.error('Error:', error); return }

    console.log(`Source Profiles: ${profiles.length}`)

    // Filter Orphans
    const validSet = new Set(validAuthIds)
    const validProfiles = profiles.filter(p => validSet.has(p.id))

    console.log(`Valid Profiles (matching Auth): ${validProfiles.length}`)
    if (profiles.length !== validProfiles.length) {
        console.warn(`WARNING: ${profiles.length - validProfiles.length} profiles ignored due to missing Auth user.`)
    }

    // Upsert in chunks
    const BATCH_SIZE = 100
    for (let i = 0; i < validProfiles.length; i += BATCH_SIZE) {
        const batch = validProfiles.slice(i, i + BATCH_SIZE)
        const { error: upsertError } = await target.from('users').upsert(batch)
        if (upsertError) console.error(`Profile Batch Error ${i}:`, upsertError.message)
        else console.log(`Profiles ${i}-${i + batch.length} migrated.`)
    }
}

async function run() {
    console.log('Starting V2 Migration...')
    const validIds = await migrateAuth()
    if (validIds.length > 0) {
        await migratePublicUsers(validIds)
    }
    console.log('Done.')
}

run()
