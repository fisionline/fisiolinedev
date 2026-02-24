import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';
import path from 'path';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase URL or Service Role Key in .env');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function populatePlans() {
    const csvPath = path.resolve(__dirname, '../../../TablePlanos.csv');
    console.log(`Reading CSV from: ${csvPath}`);

    try {
        const fileContent = readFileSync(csvPath, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
        });

        console.log(`Found ${records.length} records. Starting insertion...`);

        const formattedRecords = records.map((record: any) => ({
            ...record,
            // Converter valores booleanos e numéricos se necessário
            // O Supabase geralmente lida bem com strings se o tipo for compatível, mas vamos tratar o básico
            planosValor: record.planosValor ? parseFloat(record.planosValor.replace(',', '.')) : 0,
            Tem: record.Tem === 'sim' || record.Tem === 'TRUE' || record.Tem === 'true',
        }));

        // Mapeamento para remover colunas vazias e normalizar chaves
        const cleanedRecords = formattedRecords.map((r: any) => {
            const clean: any = {};
            Object.keys(r).forEach(k => {
                if (r[k] !== '') {
                    clean[k.toLowerCase()] = r[k]; // Normaliza para minúsculo
                }
            });
            return clean;
        });

        console.log('Sample Record Payload:', JSON.stringify(cleanedRecords[0], null, 2));

        const { data, error } = await supabase
            .from('PLANOS')
            .insert(cleanedRecords)
            .select();

        if (error) {
            console.error('Error FULL:', error);
            console.error('Error Message:', (error as any).message);
            console.error('Error Code:', (error as any).code);
            console.error('Error Details:', (error as any).details);
            console.error('Error Hint:', (error as any).hint);
        } else {
            console.log('Successfully inserted records:', data);
        }

    } catch (error) {
        console.error('Migration failed:', error);
    }
}

populatePlans();
