const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableSchema() {
    console.log('🔍 Checking FINANCEIRO table schema...\n');

    try {
        // Try to get table info by attempting a select
        const { data, error } = await supabase
            .from('FINANCEIRO')
            .select('*')
            .limit(0);

        if (error) {
            console.log('❌ Error accessing table:', error.message);
            console.log('   Code:', error.code);
            console.log('   Details:', error.details);
            console.log('   Hint:', error.hint);

            console.log('\n💡 The table might not exist or has no columns.');
            console.log('   Please execute the SQL to create it properly.');
        } else {
            console.log('✅ Table exists and is accessible');
            console.log('   (No data returned, but table structure is valid)');
        }

        // Try a minimal insert to see what columns are accepted
        console.log('\n🧪 Testing minimal insert...');
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            console.log('⚠️  Not authenticated - cannot test insert');
            return;
        }

        const testInsert = {
            user_id: session.user.id,
            tipo: 'receita',
            descricao: 'TEST',
            valor: 1,
            data: '2026-02-11'
        };

        console.log('   Attempting insert with:', JSON.stringify(testInsert, null, 2));

        const { data: insertData, error: insertError } = await supabase
            .from('FINANCEIRO')
            .insert([testInsert])
            .select();

        if (insertError) {
            console.log('\n❌ Insert failed:', insertError.message);
            console.log('   This tells us which columns are missing or incorrect');

            if (insertError.message.includes('schema cache')) {
                console.log('\n💡 SOLUTION: The table exists but Supabase cache is stale');
                console.log('   1. Go to: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/settings/api');
                console.log('   2. Find "Schema Cache" section');
                console.log('   3. Click "Refresh Schema Cache"');
                console.log('   4. Wait 15 seconds');
                console.log('   5. Try again');
            }
        } else {
            console.log('\n✅ Insert successful!');
            console.log('   Inserted record:', insertData);
            console.log('\n   These columns work:');
            console.log('   - user_id');
            console.log('   - tipo');
            console.log('   - descricao');
            console.log('   - valor');
            console.log('   - data');
        }

    } catch (err) {
        console.log('\n❌ Unexpected error:', err.message);
    }
}

checkTableSchema();
