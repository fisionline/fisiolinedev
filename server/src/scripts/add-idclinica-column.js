const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔧 Adding IdClinica column to FINANCEIRO table...\n');
console.log('Supabase URL:', supabaseUrl);
console.log('\n⚠️  IMPORTANT: This script cannot execute DDL commands.');
console.log('You must run the SQL manually in Supabase Dashboard.\n');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📋 COPY AND EXECUTE THIS SQL IN SUPABASE DASHBOARD:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

const sql = `
-- Add IdClinica column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'FINANCEIRO' 
        AND column_name = 'IdClinica'
    ) THEN
        ALTER TABLE public.FINANCEIRO ADD COLUMN IdClinica TEXT;
        CREATE INDEX IF NOT EXISTS idx_financeiro_idclinica ON public.FINANCEIRO(IdClinica);
        RAISE NOTICE 'Column IdClinica added successfully';
    ELSE
        RAISE NOTICE 'Column IdClinica already exists';
    END IF;
END $$;

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'FINANCEIRO'
AND column_name = 'IdClinica';
`;

console.log(sql);
console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n📍 WHERE TO RUN:');
console.log('   1. Go to: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/sql/new');
console.log('   2. Paste the SQL above');
console.log('   3. Click "RUN"');
console.log('   4. You should see: "Column IdClinica added successfully"');
console.log('\n🔄 AFTER RUNNING:');
console.log('   1. Go to: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/settings/api');
console.log('   2. Scroll down to "Schema Cache"');
console.log('   3. Click "Refresh Schema Cache"');
console.log('   4. Wait 10 seconds');
console.log('   5. Try adding a revenue again in your app');
console.log('\n✅ This will fix the error: "Could not find the \'IdClinica\' column"');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
