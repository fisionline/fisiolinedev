import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

dotenv.config({ path: 'server/.env' })

// Try different possible env var names
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials!')
    console.log('VITE_SUPABASE_URL:', process.env.VITE_SUPABASE_URL ? 'Found' : 'Missing')
    console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Found' : 'Missing')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupBranding() {
    console.log('Creating clinic-branding bucket...')

    // Create bucket if it doesn't exist
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()

    if (listError) {
        console.error('Error listing buckets:', listError)
        return
    }

    const bucketExists = buckets?.some(b => b.name === 'clinic-branding')

    if (!bucketExists) {
        const { data, error } = await supabase.storage.createBucket('clinic-branding', {
            public: true,
            fileSizeLimit: 5242880, // 5MB
            allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp']
        })

        if (error) {
            console.error('Error creating bucket:', error)
        } else {
            console.log('✅ Bucket clinic-branding created successfully!')
        }
    } else {
        console.log('✅ Bucket clinic-branding already exists')
    }
}

setupBranding().then(() => {
    console.log('Setup complete!')
    process.exit(0)
}).catch(err => {
    console.error('Setup failed:', err)
    process.exit(1)
})
