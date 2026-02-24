const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectColumns() {
    console.log('🔍 Inspecionando colunas da tabela FINANCEIRO...');

    // Tenta fazer um insert fake que vai falhar, mas o erro pode nos dizer algo,
    // ou melhor, vamos tentar um RPC se possível, ou apenas um select vazio e olhar o erro.
    // Infelizmente o supabase-js client não tem um "getColumns" fácil publicamente exposto sem ser via meta-queries que exigem permissão.

    // Vamos tentar um select * limit 1 e ver se retorna erro de coluna inexistente se tentarmos filtrar por ela?
    // Não, o erro é no insert.

    // Vamos tentar inserir APENAS os campos obrigatórios primeiro e ver se vai.
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
        // Tentar login hardcoded para teste apenas se falhar sessão anônima, mas vamos assumir que precisamos de um token válido ou usar service key se tivermos (não temos service key aqui facil, e é perigoso).
        // Vamos tentar usar a anon key e ver se conseguimos erro descritivo.
        console.log('⚠️ Sem sessão autenticada. Teste limitado.');
    }

    // Insert teste sem categoria
    console.log('\nTeste 1: Insert MÍNIMO (sem opcionais)');
    try {
        const { error } = await supabase.from('FINANCEIRO').insert([{
            tipo: 'receita',
            descricao: 'TESTE DEBUG',
            valor: 1,
            data: '2026-02-11',
            // user_id precisa de auth, então vai falhar RLS ou auth se não tiver token.
            // Mas o erro que queremos ver é "column not found"
        }]);
        console.log('Resultado Teste 1:', error ? error.message : 'Sucesso (inesperado sem auth)');
    } catch (e) { console.log(e); }

    // Insert teste COM categoria
    console.log('\nTeste 2: Insert COM categoria');
    try {
        const { error } = await supabase.from('FINANCEIRO').insert([{
            tipo: 'receita',
            descricao: 'TESTE DEBUG',
            valor: 1,
            data: '2026-02-11',
            categoria: 'Teste'
        }]);
        console.log('Resultado Teste 2:', error ? error.message : 'Sucesso');
    } catch (e) { console.log(e); }

}

inspectColumns();
