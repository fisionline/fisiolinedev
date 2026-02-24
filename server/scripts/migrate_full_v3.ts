
import { createClient } from '@supabase/supabase-js'

const SOURCE_URL = 'https://pmjboxhpjnopilfnkwnx.supabase.co'
const SOURCE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtamJveGhwam5vcGlsZm5rd254Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNzM4ODg5MCwiZXhwIjoyMDQyOTY0ODkwfQ.T1xNkbw00jeDogBCuDiYq0AvAYMzswBC689UbTZ_nfY'

const TARGET_URL = 'https://fazqpjrvtbmpuahufuvx.supabase.co'
const TARGET_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhenFwanJ2dGJtcHVhaHVmdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0Mjg1NzM3MiwiZXhwIjoyMDU4NDMzMzcyfQ.9SbKurREzKvzNC72GpWVqtaf22YYeFFq8Frnfe_9x6w'

const source = createClient(SOURCE_URL, SOURCE_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
const target = createClient(TARGET_URL, TARGET_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function migrateAuth() {
    console.log('--- Migrating Auth Users (V3 - Manual Loop) ---')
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
        process.stdout.write(`.`)
        page++
        if (page > 50) break;
    }
    console.log(`\nTotal Source Users: ${allUsers.length}`)

    let successRecs = []

    // Manual Create User loop
    console.log('Starting sequential creation (passwords reset to "Mudar123!")...')

    for (let i = 0; i < allUsers.length; i++) {
        const u = allUsers[i]

        // Progress log every 20
        if (i % 20 === 0) process.stdout.write(`\n[${i}/${allUsers.length}] `)

        try {
            // Check if exists first? createUser might fail if email exists.
            // But we cleaned the DB.
            // Note: We cannot force UID directly in createUser options in some versions.
            // But let's try passing it in valid props if supported.
            // If not supported, the UID will be NEW, and we must MAP it to public.users!
            // WAIT. If UID generates NEW, I break the relationship with `public.users.id` (which I fetch from source).
            // Source `public.users` relies on Source `auth.users.id`.
            // If Target `auth.users` gets NEW ID, I must UPDATE `public.users` ID before inserting!
            // BUT `public.users` ID is usually also the PK.
            // So:
            // 1. Create Auth User -> Get New ID.
            // 2. Find Source Profile (by old ID or Email?). Email is safer if 1-to-1.
            // 3. Update Profile ID to New ID.
            // 4. Insert Profile.

            // This is the CRITICAL Link.

            // @ts-ignore
            const { data, error } = await target.auth.admin.createUser({
                email: u.email,
                password: 'Mudar123!',
                email_confirm: !!u.email_confirmed_at,
                user_metadata: u.user_metadata,
                app_metadata: u.app_metadata
            })

            if (error) {
                process.stdout.write('X')
                // console.error(`Error ${u.email}:`, error.message)
            } else {
                process.stdout.write('.')
                const newUser = data.user
                if (newUser) {
                    successRecs.push({
                        oldId: u.id,
                        newId: newUser.id,
                        email: u.email
                    })
                }
            }
        } catch (e) {
            process.stdout.write('E')
        }
        // sleep slightly to prevent rate limits
        // await sleep(50) 
    }
    console.log(`\nAuth Migration Complete. Success: ${successRecs.length}`)
    return successRecs
}

async function migratePublicUsers(mapping) {
    console.log('--- Migrating Public Profiles ---')
    // Fetch all profiles from source
    const { data: profiles, error } = await source.from('users').select('*')
    if (error) { console.error('Error fetching profiles:', error); return }

    console.log(`Source Profiles: ${profiles.length}`)

    // Create Map for fast lookup
    const mapOldToNew = new Map()
    mapping.forEach(m => mapOldToNew.set(m.oldId, m.newId))

    // Prepare Target Profiles
    const targetProfiles = []

    for (const p of profiles) {
        const newId = mapOldToNew.get(p.id)
        if (newId) {
            // Clone and replace ID
            const newProfile = { ...p }
            newProfile.id = newId
            // Also need to handle 'owner_id' if it refs another user?
            // "owner_id" column exists in schema.
            // We must map it too!
            if (newProfile.owner_id && mapOldToNew.has(newProfile.owner_id)) {
                newProfile.owner_id = mapOldToNew.get(newProfile.owner_id)
            } else if (newProfile.owner_id) {
                // referenced owner not found -> set null or leave (will fail FK)
                // set null to be safe
                newProfile.owner_id = null
            }

            targetProfiles.push(newProfile)
        }
    }

    console.log(`Ready to Insert Profiles: ${targetProfiles.length} (mapped IDs)`)

    // Upsert in chunks
    const BATCH_SIZE = 50
    for (let i = 0; i < targetProfiles.length; i += BATCH_SIZE) {
        const batch = targetProfiles.slice(i, i + BATCH_SIZE)
        const { error: upsertError } = await target.from('users').upsert(batch)
        if (upsertError) console.error(`Batch Error ${i}:`, upsertError.message)
        else process.stdout.write(`+`)
    }
    console.log('\nProfiles Done.')
}

async function run() {
    console.log('Starting V3 Migration (ID Mapping Strategy)...')
    const mapping = await migrateAuth()
    if (mapping.length > 0) {
        await migratePublicUsers(mapping)
    }
    console.log('Done.')
}

run()
