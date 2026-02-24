import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspect() {
    console.log('Testing connection to Supabase...');

    // Try lowercase 'planos'
    console.log("Querying 'planos'...");
    const { data: dataLower, error: errorLower } = await supabase.from('planos').select('*').limit(1);
    if (errorLower) {
        console.log("Error querying 'planos':", errorLower.message);
    } else {
        console.log("Success 'planos'. Columns:", dataLower.length > 0 ? Object.keys(dataLower[0]) : 'No rows found, cannot infer columns from data.');
    }

    // Try uppercase 'PLANOS'
    console.log("Querying 'PLANOS'...");
    const { data: dataUpper, error: errorUpper } = await supabase.from('PLANOS').select('*').limit(1);
    if (errorUpper) {
        console.log("Error querying 'PLANOS':", errorUpper.message);
    } else {
        console.log("Success 'PLANOS'. Columns:", dataUpper.length > 0 ? Object.keys(dataUpper[0]) : 'No rows found, cannot infer columns from data.');
    }
}

inspect();
