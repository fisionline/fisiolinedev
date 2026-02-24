const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY; // Using anon key as client would

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    console.log('🔄 Iniciando teste de conexão com a tabela FINANCEIRO...');

    // 1. Simular Login (necessário para RLS)
    console.log('🔑 Pass 1: Verificando Sessão...');
    const { data: sessionData, error: sessionError } = await supabase.auth.signInWithPassword({
        email: 'admin@fisiodevelop.com', // Substitua por um usuário de teste válido se souber, ou use o token da sessão atual se possível
        password: 'password123'
    });

    // Como não temos a senha do usuário, vamos tentar usar a service_role key apenas para este teste de infraestrutura
    // Mas o ideal é testar com RLS. Vamos tentar listar sem logar para ver se dá erro de permissão (bom sinal) ou erro de tabela inexistente (mau sinal)

    // Check if table exists via direct query (bypass RLS for existence check if using service role, but here we act as client)
    const { error } = await supabase.from('FINANCEIRO').select('id').limit(1);

    if (error) {
        if (error.code === '42P01') {
            console.error('❌ ERRO CRÍTICO: Tabela FINANCEIRO não existe!');
            console.error('   Ação: Execute o script RESET_FINANCEIRO.sql no Supabase Dashboard.');
            return false;
        } else if (error.code === 'PGRST301' || error.message.includes('JWT')) {
            console.log('✅ Tabela existe (Erro de permissão esperado sem login).');
            return true;
        } else {
            console.error('❌ Erro desconhecido:', error.message);
            return false;
        }
    }

    console.log('✅ Tabela FINANCEIRO detectada e acessível!');
    return true;
}

testConnection();
