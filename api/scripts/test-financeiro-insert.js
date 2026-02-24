const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testFinanceiroInsert() {
    console.log('🔍 Testing FINANCEIRO table insert...\n');

    try {
        // Step 1: Get current user session (simulate login)
        console.log('Step 1: Getting user session...');
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            console.log('⚠️  No active session. Please login first.');
            console.log('   Run this in browser console:');
            console.log('   await supabase.auth.signInWithPassword({ email: "your@email.com", password: "yourpassword" })');
            return;
        }

        console.log('✅ User authenticated:', user.email);
        console.log('   User ID:', user.id, '\n');

        // Step 2: Check table structure
        console.log('Step 2: Checking FINANCEIRO table structure...');
        const { data: columns, error: schemaError } = await supabase
            .rpc('exec_sql', {
                sql_query: `
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = 'FINANCEIRO'
          ORDER BY ordinal_position;
        `
            });

        if (schemaError) {
            console.log('⚠️  Cannot query schema (expected - RPC not available)');
            console.log('   Proceeding with direct insert test...\n');
        } else {
            console.log('✅ Table columns:', columns);
        }

        // Step 3: Try direct insert via Supabase client
        console.log('Step 3: Testing direct insert via Supabase client...');

        const testData = {
            user_id: user.id,
            IdClinica: user.id, // Using user_id as clinic ID for test
            tipo: 'receita',
            descricao: 'Teste de receita via script',
            valor: 100.00,
            data: new Date().toISOString().split('T')[0],
            vencimento: new Date().toISOString().split('T')[0],
            status: 'pendente',
            categoria: 'Teste',
            forma_pagamento: 'Dinheiro'
        };

        console.log('   Inserting:', JSON.stringify(testData, null, 2));

        const { data: insertData, error: insertError } = await supabase
            .from('FINANCEIRO')
            .insert([testData])
            .select();

        if (insertError) {
            console.log('\n❌ INSERT ERROR:');
            console.log('   Code:', insertError.code);
            console.log('   Message:', insertError.message);
            console.log('   Details:', insertError.details);
            console.log('   Hint:', insertError.hint);

            if (insertError.message.includes('schema cache')) {
                console.log('\n💡 SOLUTION:');
                console.log('   The table exists but Supabase schema cache is outdated.');
                console.log('   Go to: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/settings/api');
                console.log('   Click: "Refresh Schema Cache" button');
                console.log('   Wait 10 seconds, then try again.');
            }

            if (insertError.message.includes('IdClinica')) {
                console.log('\n💡 SOLUTION:');
                console.log('   The column IdClinica does not exist in the table.');
                console.log('   Execute this SQL in Supabase Dashboard:');
                console.log('   ALTER TABLE public.FINANCEIRO ADD COLUMN IF NOT EXISTS IdClinica TEXT;');
            }
        } else {
            console.log('\n✅ INSERT SUCCESSFUL!');
            console.log('   Inserted record:', insertData);
        }

        // Step 4: Try via API endpoint
        console.log('\n\nStep 4: Testing via API endpoint...');
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            console.log('⚠️  No session token available');
            return;
        }

        const API_URL = process.env.VITE_API_URL || 'http://localhost:3001';
        const apiResponse = await fetch(`${API_URL}/api/financeiro/receita`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                descricao: 'Teste via API',
                valor: 150.00,
                data: new Date().toISOString().split('T')[0],
                vencimento: new Date().toISOString().split('T')[0],
                categoria: 'Teste',
                forma_pagamento: 'PIX',
                IdClinica: user.id
            })
        });

        const apiResult = await apiResponse.json();

        if (apiResult.status === 'success') {
            console.log('✅ API INSERT SUCCESSFUL!');
            console.log('   Response:', apiResult);
        } else {
            console.log('❌ API INSERT FAILED:');
            console.log('   Response:', apiResult);
        }

    } catch (error) {
        console.log('\n❌ UNEXPECTED ERROR:', error.message);
        console.log('   Stack:', error.stack);
    }
}

testFinanceiroInsert();
