import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import path from 'path'

// Load environment variables from the server directory
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase URL or Key')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupBucket() {
    console.log('Checking patient-photos bucket...')

    // 1. Create Bucket
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    if (listError) {
        console.error('Error listing buckets:', listError)
        return
    }

    const bucketName = 'patient-photos'
    const bucketExists = buckets?.find(b => b.name === bucketName)

    if (!bucketExists) {
        console.log(`Creating bucket: ${bucketName}...`)
        const { data, error } = await supabase.storage.createBucket(bucketName, {
            public: true,
            allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
            fileSizeLimit: 5242880 // 5MB
        })
        if (error) {
            console.error('Error creating bucket:', error)
            return
        }
        console.log('Bucket created successfully.')
    } else {
        console.log('Bucket already exists.')
    }

    // 2. Setup RLS
    console.log('Setting up RLS policies...')

    // Helper to run SQL
    const runSql = async (name: string, sql: string) => {
        const { error } = await supabase.rpc('exec_sql', { sql })
        if (error) {
            console.warn(`Policy setup via RPC failed for ${name}. Attempting direct SQL not supported in client without wrapper or manual check. Assuming policies might be manual or RPC is missing. Error:`, error.message)
            // If exec_sql RPC is defined (which I saw in previous steps), this works.
        } else {
            console.log(`Policy '${name}' applied.`)
        }
    }

    // We can't easily run SQL via JS client without a custom RPC 'exec_sql'.
    // Assuming the user has the 'exec_sql' RPC from previous context (branding setup used it).

    // Policy: Allow authenticated upload
    await runSql('Give Access', `
        -- Enable RLS logic is automatic on storage.objects usually, but we need policies.
        
        -- Public Read
        DROP POLICY IF EXISTS "Public Access to Photos" ON storage.objects;
        CREATE POLICY "Public Access to Photos" ON storage.objects FOR SELECT USING (bucket_id = '${bucketName}');

        -- Authenticated Upload
        DROP POLICY IF EXISTS "Auth Upload Photos" ON storage.objects;
        CREATE POLICY "Auth Upload Photos" ON storage.objects FOR INSERT TO authenticated 
        WITH CHECK (bucket_id = '${bucketName}');

        -- Authenticated Update/Delete (Own files? Or any if simplify for now as team)
        DROP POLICY IF EXISTS "Auth Manage Photos" ON storage.objects;
        CREATE POLICY "Auth Manage Photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = '${bucketName}');
        
        DROP POLICY IF EXISTS "Auth Delete Photos" ON storage.objects;
        CREATE POLICY "Auth Delete Photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = '${bucketName}');
    `)

    console.log('Setup complete.')
}

setupBucket()
