const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase credentials in .env file');
    console.error('Required: VITE_SUPABASE_URL and (SUPABASE_SERVICE_ROLE_KEY or VITE_SUPABASE_ANON_KEY)');
    process.exit(1);
}

console.log('🔗 Connecting to Supabase...');
console.log('   URL:', supabaseUrl);

const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function checkTable() {
    try {
        console.log('🔍 Checking if FINANCEIRO table exists...\n');

        const { data, error } = await supabase
            .from('FINANCEIRO')
            .select('id')
            .limit(1);

        if (!error) {
            console.log('✅ FINANCEIRO table already exists and is accessible!');
            console.log('📊 Table is ready to use.\n');
            return true;
        }

        if (error.code === '42P01' || error.message.includes('relation') || error.message.includes('does not exist')) {
            console.log('❌ FINANCEIRO table does not exist in the database.\n');
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            console.log('📋 TO FIX: Apply the migration manually\n');
            console.log('Option 1 - Supabase Dashboard (Recommended):');
            console.log('  1. Go to: https://supabase.com/dashboard');
            console.log('  2. Select your project');
            console.log('  3. Click "SQL Editor" in the sidebar');
            console.log('  4. Click "New Query"');
            console.log('  5. Copy the entire SQL from:');
            console.log('     c:\\Projeto Code IA\\FisioDevelop\\server\\src\\db\\migrations\\20260211_create_financeiro.sql');
            console.log('  6. Paste and click "Run"\n');
            console.log('Option 2 - Supabase CLI:');
            console.log('  cd "c:\\Projeto Code IA\\FisioDevelop\\server"');
            console.log('  npx supabase link');
            console.log('  npx supabase db push\n');
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
            return false;
        }

        if (error.message.includes('schema cache')) {
            console.log('⚠️  Schema cache error - table might exist but schema needs refresh\n');
            console.log('Try refreshing the Supabase schema:');
            console.log('  1. Go to Supabase Dashboard');
            console.log('  2. Settings → API');
            console.log('  3. Click "Refresh Schema Cache"\n');
            return false;
        }

        console.error('❌ Unexpected error:', error.message);
        console.error('   Code:', error.code);
        console.error('   Details:', error.details, '\n');
        return false;

    } catch (err) {
        console.error('❌ Unexpected error:', err.message, '\n');
        return false;
    }
}

checkTable().then(exists => {
    process.exit(exists ? 0 : 1);
});
