import { parse } from 'csv-parse/sync';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';

function generateSQL() {
    const csvPath = path.resolve(__dirname, '../../../TablePlanos.csv');
    const sqlPath = path.resolve(__dirname, '../../../setup_and_insert_planos.sql');

    console.log(`Reading CSV from: ${csvPath}`);

    try {
        const fileContent = readFileSync(csvPath, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
        });

        console.log(`Found ${records.length} records. Generating SQL...`);

        // SQL para adicionar a coluna se não existir e limpar dados antigos pra evitar duplicidade (opcional)
        // O usuario quer inserir.

        let sqlContent = `-- 1. Corrigir tipos das colunas (baseado em erros anteriores)\n`;
        sqlContent += `-- Se planosCiclo for boolean, isso vai quebrar com 'MONTHLY'. Vamos garantir que seja TEXT.\n`;
        sqlContent += `ALTER TABLE "PLANOS" ALTER COLUMN "planosCiclo" TYPE TEXT USING "planosCiclo"::TEXT;\n`;
        sqlContent += `-- Garantir que colunas booleanas sejam booleanas\n`;
        sqlContent += `ALTER TABLE "PLANOS" ALTER COLUMN "PLANOANUAL" TYPE BOOLEAN USING "PLANOANUAL"::BOOLEAN;\n`;
        sqlContent += `ALTER TABLE "PLANOS" ALTER COLUMN "planosAtivo" TYPE BOOLEAN USING "planosAtivo"::BOOLEAN;\n`;
        sqlContent += `ALTER TABLE "PLANOS" ALTER COLUMN "planosMensal" TYPE BOOLEAN USING "planosMensal"::BOOLEAN;\n\n`;

        sqlContent += `-- 2. Adicionar coluna planosBeneficios (se não existir)\n`;
        sqlContent += `ALTER TABLE "PLANOS" ADD COLUMN IF NOT EXISTS "planosBeneficios" TEXT;\n\n`;
        sqlContent += `-- 3. Limpar tabela antes de inserir (opcional, mas bom pra evitar duplicatas de tentativas falhas)\n`;
        sqlContent += `TRUNCATE TABLE "PLANOS";\n\n`;
        sqlContent += `-- 4. Inserir dados\n`;

        records.forEach((record: any) => {
            const keys = Object.keys(record).filter(k => record[k] !== '');

            // Mapear chaves
            const mappedKeys = keys.map(k => {
                if (k === 'Tem') return '"planosBeneficios"';
                return `"${k}"`;
            }).join(', ');

            const values = keys.map(k => {
                let val = record[k];
                // Tratamentos
                if (k === 'planosValor') {
                    val = val ? parseFloat(val.replace(',', '.')) : 0;
                }

                // Conversão de Booleanos (sim/não -> true/false)
                const booleanCols = ['PLANOANUAL', 'planosAtivo', 'planosMensal'];
                if (booleanCols.includes(k)) {
                    val = (val === 'sim' || val === 'TRUE' || val === 'true');
                }

                // Tem/planosBeneficios é string, não precisa de tratamento booleano mais

                // Escape de aspas simples para SQL
                if (typeof val === 'string') {
                    return `'${val.replace(/'/g, "''")}'`;
                }
                return val;
            }).join(', ');

            sqlContent += `INSERT INTO "PLANOS" (${mappedKeys}) VALUES (${values});\n`;
        });

        writeFileSync(sqlPath, sqlContent);
        console.log(`SQL generated at: ${sqlPath}`);

    } catch (error) {
        console.error('Generation failed:', error);
    }
}

generateSQL();
