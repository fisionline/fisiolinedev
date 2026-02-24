
import './env-config'
import { supabase } from './client'

async function test() {
    console.log('Testing Supabase connection...');
    const { data, error } = await supabase
        .from('PLANOS')
        .select('*')

    if (error) {
        console.error('Error:', error);
    } else {
        console.log('Success! Count:', data.length);
        console.log('First Item Keys:', Object.keys(data[0]));
        console.log('First Item:', JSON.stringify(data[0], null, 2));
    }
}

test();
