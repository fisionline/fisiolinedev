
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkBucket() {
    console.log('Checking buckets...');
    const { data: buckets, error } = await supabase.storage.listBuckets();

    if (error) {
        console.error('Error listing buckets:', error);
        return;
    }

    const patientBucket = buckets.find(b => b.name === 'patient-photos');

    if (patientBucket) {
        console.log('✅ Bucket "patient-photos" exists.');
        console.log('Public:', patientBucket.public);
        // Check files
        const { data: files, error: listError } = await supabase.storage.from('patient-photos').list();
        if (listError) {
            console.error('Error listing files in bucket (checking permissions):', listError);
        } else {
            console.log(`✅ Can list files. Found ${files?.length || 0} files.`);
        }
    } else {
        console.error('❌ Bucket "patient-photos" does NOT exist.');
    }
}

checkBucket();
