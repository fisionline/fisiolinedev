
import { createClient } from '@supabase/supabase-js'

const SOURCE_URL = 'https://pmjboxhpjnopilfnkwnx.supabase.co'
const SOURCE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtamJveGhwam5vcGlsZm5rd254Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNzM4ODg5MCwiZXhwIjoyMDQyOTY0ODkwfQ.T1xNkbw00jeDogBCuDiYq0AvAYMzswBC689UbTZ_nfY'

const TARGET_URL = 'https://fazqpjrvtbmpuahufuvx.supabase.co'
const TARGET_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhenFwanJ2dGJtcHVhaHVmdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0Mjg1NzM3MiwiZXhwIjoyMDU4NDMzMzcyfQ.9SbKurREzKvzNC72GpWVqtaf22YYeFFq8Frnfe_9x6w'

const source = createClient(SOURCE_URL, SOURCE_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
const target = createClient(TARGET_URL, TARGET_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

async function fetchAllAuthUsers(client: any) {
    let allUsers = []
    let page = 1
    const perPage = 50
    while (true) {
        // @ts-ignore
        const { data: { users }, error } = await client.auth.admin.listUsers({ page, perPage })
        if (error || !users || users.length === 0) break
        allUsers.push(...users)
        page++
    }
    return allUsers
}

async function run() {
    console.log('--- Migrating CLINICA Table with ID Re-mapping ---')

    // 1. Fetch Source Clinics
    console.log('Fetching Source CLINICA data...')
    const { data: sourceClinics, error: sourceError } = await source.from('CLINICA').select('*')
    if (sourceError) {
        console.error('Error fetching source CLINICA:', sourceError)
        return
    }
    console.log(`Found ${sourceClinics.length} clinics in Source.`)

    // 2. Fetch Source Users to map Old ID -> Email
    console.log('Fetching Source Auth Users for mapping...')
    const sourceUsers = await fetchAllAuthUsers(source)
    const sourceMap = new Map() // ID -> Email
    sourceUsers.forEach(u => sourceMap.set(u.id, u.email))
    console.log(`Loaded ${sourceUsers.length} source users.`)

    // 3. Fetch Target Users to map Email -> New ID
    console.log('Fetching Target Auth Users for mapping...')
    const targetUsers = await fetchAllAuthUsers(target)
    const targetMap = new Map() // Email -> ID
    targetUsers.forEach(u => targetMap.set(u.email, u.id))
    console.log(`Loaded ${targetUsers.length} target users.`)

    // 4. Transform Data
    const clinicsToInsert = []
    const failedMapping = []

    for (const clinic of sourceClinics) {
        const oldUserId = clinic.user_id

        let newUserId = null
        if (oldUserId) {
            const email = sourceMap.get(oldUserId)
            if (email) {
                newUserId = targetMap.get(email)
            }
        }

        if (newUserId) {
            clinicsToInsert.push({
                ...clinic,
                user_id: newUserId
            })
        } else {
            console.warn(`Skipping Clinic ${clinic.id}: Could not map user_id ${oldUserId}`)
            failedMapping.push(clinic.id)
        }
    }

    console.log(`Ready to insert ${clinicsToInsert.length} clinics.`)

    // 5. Insert (Upsert)
    if (clinicsToInsert.length > 0) {
        const { error: insertError } = await target.from('CLINICA').upsert(clinicsToInsert)
        if (insertError) {
            console.error('Error inserting CLINICA data:', insertError)
        } else {
            console.log('Successfully migrated CLINICA data!')
        }
    }
}

run()
