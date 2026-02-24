const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

async function testRevenueCreation() {
    console.log('🧪 Testing Revenue Creation via API\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    try {
        const supabase = createClient(supabaseUrl, supabaseKey);

        // Step 1: Get session (you need to be logged in)
        console.log('Step 1: Checking authentication...');
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !session) {
            console.log('❌ Not authenticated. Please login first.');
            console.log('\n📝 To login, run this in your browser console:');
            console.log('   await supabase.auth.signInWithPassword({');
            console.log('     email: "your@email.com",');
            console.log('     password: "yourpassword"');
            console.log('   })');
            console.log('\nThen run this test again.');
            return;
        }

        console.log('✅ Authenticated as:', session.user.email);
        console.log('   User ID:', session.user.id);
        console.log('');

        // Step 2: Prepare test data
        console.log('Step 2: Preparing test data...');
        const testRevenue = {
            descricao: 'Teste automatizado - Receita',
            valor: 150.00,
            data: new Date().toISOString().split('T')[0],
            vencimento: new Date().toISOString().split('T')[0],
            categoria: 'Teste',
            forma_pagamento: 'PIX',
            observacoes: 'Criado via teste automatizado'
        };
        console.log('✅ Test data:', JSON.stringify(testRevenue, null, 2));
        console.log('');

        // Step 3: Call API endpoint
        console.log('Step 3: Calling API endpoint...');
        const API_URL = process.env.VITE_API_URL || 'http://localhost:3001';
        console.log('   URL:', `${API_URL}/api/financeiro/receita`);

        const response = await fetch(`${API_URL}/api/financeiro/receita`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify(testRevenue)
        });

        const result = await response.json();
        console.log('   Status:', response.status);
        console.log('   Response:', JSON.stringify(result, null, 2));
        console.log('');

        // Step 4: Verify result
        console.log('Step 4: Verifying result...');
        if (result.status === 'success') {
            console.log('✅ SUCCESS! Revenue created successfully!');
            console.log('   Transaction ID:', result.data?.id);
            console.log('');

            // Step 5: Verify in database
            console.log('Step 5: Verifying in database...');
            const { data: dbData, error: dbError } = await supabase
                .from('FINANCEIRO')
                .select('*')
                .eq('id', result.data.id)
                .single();

            if (dbError) {
                console.log('⚠️  Could not verify in database:', dbError.message);
            } else {
                console.log('✅ Verified in database!');
                console.log('   Record:', JSON.stringify(dbData, null, 2));
            }
        } else {
            console.log('❌ FAILED! Error creating revenue:');
            console.log('   Message:', result.message);
            console.log('   Error:', result.error);
        }

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n📊 TEST SUMMARY:');
        console.log('   Status:', result.status === 'success' ? '✅ PASSED' : '❌ FAILED');
        console.log('   Endpoint:', `POST ${API_URL}/api/financeiro/receita`);
        console.log('   Auth:', '✅ Valid session token');
        console.log('   Data:', '✅ Valid revenue data');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    } catch (error) {
        console.log('\n❌ UNEXPECTED ERROR:');
        console.log('   Message:', error.message);
        console.log('   Stack:', error.stack);
    }
}

testRevenueCreation();
