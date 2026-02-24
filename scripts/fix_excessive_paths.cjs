const fs = require('fs');
const path = require('path');

const rootDir = process.cwd();

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        if (isDirectory) {
            if (!['node_modules', '.git', 'dist', 'build', 'server'].includes(f)) {
                walkDir(dirPath, callback);
            }
        } else {
            callback(path.join(dir, f));
        }
    });
}

function fixExcessivePaths() {
    walkDir(rootDir, (filePath) => {
        if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts')) return;
        if (filePath.includes('scripts\\fix_')) return;

        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;

        // Substituir ../../../ por ../../ se o alvo for utils, types, etc.
        // O nível correto saindo de components/modulo/ é ../../ para chegar na raiz src/

        // Ex: components/calendar/WeekView.tsx
        // ../../utils/mockData (CORRETO)
        // ../../../utils/mockData (ERRADO - sobe para fora do projeto)

        // Vamos ser específicos para não quebrar casos legítimos (se existissem)
        const targets = ['utils', 'types', 'services', 'hooks', 'contexts', 'supabaseClient'];

        targets.forEach(target => {
            const wrongPath = `../../../${target}`;
            const correctPath = `../../${target}`;

            // Regex global replace
            const regex = new RegExp(wrongPath.replace(/\./g, '\\.'), 'g');
            content = content.replace(regex, correctPath);
        });

        if (content !== originalContent) {
            console.log(`Fixing excessive paths in: ${filePath}`);
            fs.writeFileSync(filePath, content, 'utf8');
        }
    });
}

fixExcessivePaths();
console.log('Excessive path fix finished.');
