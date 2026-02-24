
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: './server/.env' });

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function listPlans() {
    const { data, error } = await supabase
        .from('PLANOS')
        .select('*');

    if (error) {
        console.error('Error fetching plans:', error);
    } else {
        if (data && data.length > 0) {
            const first = data[0];
            console.log('--- KEYS START ---');
            Object.keys(first).forEach(k => console.log(k));
            console.log('--- KEYS END ---');
            console.log('--- DATA DUMP ---');
            data.forEach(p => {
                console.log(`ID: ${p.id} | Internal: ${(p as any).planosInterno} | Cycle: ${(p as any).planosCiclo} | Price: ${(p as any).planosValor} | Active: ${(p as any).planosAtivo}`);
            });
            console.log('--- END DUMP ---');
        } else {
            console.log('No plans found.');
        }
    }
}

listPlans();
