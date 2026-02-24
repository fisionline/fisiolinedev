const fs = require('fs');
const path = require('path');

// Mapeamento dos arquivos para seus novos diretórios (nome -> subdiretório)
const fileMap = {
    // Auth
    'Login': 'auth', 'LoginPage': 'auth', 'ForgotPasswordPage': 'auth',
    'ResetPassword': 'auth', 'ResetPasswordPage': 'auth', 'UpdatePassword': 'auth',
    'ChangePasswordModal': 'auth', 'WelcomeModal': 'auth',

    // Finance
    'FinancePage': 'finance', 'Financial': 'finance', 'FinanceTransactionModal': 'finance',
    'LaunchForm': 'finance', 'LaunchTable': 'finance', 'ManagementFinancePage': 'finance',
    'CheckoutPage': 'finance', 'CheckoutWizard': 'finance',

    // Patients
    'PatientsList': 'patients', 'MedicalRecord': 'patients', 'EvaluationsList': 'patients',
    'BeneficiaryForm': 'patients', 'BeneficiaryTable': 'patients', 'BeneficiaryServiceHubModal': 'patients',

    // Calendar
    'Agenda': 'calendar', 'CalendarGrid': 'calendar', 'AppointmentModal': 'calendar',
    'EventDetailsModal': 'calendar', 'DayView': 'calendar', 'WeekView': 'calendar', 'YearView': 'calendar',

    // Stock
    'StockDashboard': 'stock', 'ProductForm': 'stock', 'ProductTable': 'stock',
    'CategoryForm': 'stock', 'CategoryTable': 'stock', 'SectorForm': 'stock',
    'SectorTable': 'stock', 'AddCategoryModal': 'stock', 'AddUnitModal': 'stock',

    // Plans
    'Planos': 'plans', 'PlanDetailsModal': 'plans', 'RenewalPlanSelector': 'plans',
    'ManagementSubscriptionsPage': 'plans',

    // Management
    'AdminPanel': 'management', 'ManagementDashboard': 'management',
    'ManagementLeadsPage': 'management', 'ManagementOngsPage': 'management',
    'MembersManagement': 'management', 'ReportsPage': 'management',
    'RouteForm': 'management', 'RoutePage': 'management', 'RouteTable': 'management',
    'ExitForm': 'management', 'ExitTable': 'management',

    // Support
    'Support': 'support', 'SupportPage': 'support', 'ZapFisio': 'support',

    // Settings
    'Settings': 'settings', 'SettingsPage': 'settings', 'Profile': 'settings',
    'UserProfilePage': 'settings', 'PrivacyPolicyPage': 'settings', 'TermsOfUsePage': 'settings',

    // Shared
    'Sidebar': 'shared', 'ErrorPage': 'shared', 'NotFound': 'shared',
    'NotificationPopover': 'shared', 'UnitSelectionModal': 'shared', 'LandingPage': 'shared',
    'ThemeContext': 'shared', 'Dashboard': 'shared', 'Sidebar-Atualz-Soluções': 'shared', 'NotFound-Atualz-Soluções': 'shared',

    // Patients (Additions)
    'ProceduresList': 'patients',

    // Finance (Additions)
    'CancelRequestModal': 'finance'
};

const rootDir = process.cwd();

// Lista de arquivos que NÃO mudaram de lugar (para saber se o path original estava certo)
// Basicamente tudo na raiz, em services, utils, types, etc.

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

function updateImports() {
    walkDir(rootDir, (filePath) => {
        if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts')) return;
        if (filePath.includes('scripts\\fix_imports')) return;

        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;

        // Determinar onde esse arquivo ESTAVA originalmente
        // A maioria estava em components/xxx.tsx.
        // Se agora ele está em components/auth/xxx.tsx, ele desceu um nível.
        const fileName = path.basename(filePath, path.extname(filePath));
        const currentSubDir = fileMap[fileName]; // ex: 'auth'

        // Se o arquivo não está no mapa, assumimos que ele não se moveu (App.tsx, utils, etc)
        // Se ele está no mapa, ele se moveu de components/ -> components/SUBDIR/

        const isMovedFile = !!currentSubDir;

        // Regex para imports
        const importRegex = /(from\s+['"])(.+?)(['"])/g;

        content = content.replace(importRegex, (match, prefix, importPath, suffix) => {
            if (!importPath.startsWith('.')) return match; // Ignora libs

            // Se o arquivo onde estamos FOI MOVIDO para baixo (ex: components/auth),
            // todos os imports que saem de components (ex: ../utils, ../types) precisam de mais um "../"

            if (isMovedFile) {
                // Se o import começa com '../', isso significava "sair de components".
                // Agora estamos em components/auth, então para sair de components precisamos de "../../"
                if (importPath.startsWith('../') && !importPath.startsWith('...')) {
                    // Mas cuidado! Se o import era para outro componente "../Sidebar", ele pode ter mudado de lugar também.

                    // Vamos tentar identificar o alvo.
                    const targetName = path.basename(importPath); // ex: 'utils' ou 'Sidebar'

                    // Caso 1: Importando algo que NÃO é um componente (types, utils, hooks)
                    // Ex: "../types" (agora deve ser "../../types")
                    if (!fileMap[targetName] && !importPath.includes('components/')) {
                        // Se não é um componente mapeado, assume-se que está fora de components
                        return `${prefix}../${importPath}${suffix}`; // Adiciona um nível
                    }
                }

                // Caso 2: Importando outro COMPONENTE
                // Ex antigo: import { Sidebar } from './Sidebar' (estavam no mesmo dir)
                // Ex antigo: import { Login } from './Login'

                // Se estamos em components/auth/Login.tsx
                // E importamos './Sidebar'
                // Sidebar foi para components/shared/Sidebar
                // Novo path deve ser: '../shared/Sidebar'

                if (importPath.startsWith('./')) {
                    const targetName = path.basename(importPath);
                    if (fileMap[targetName]) {
                        const targetSubDir = fileMap[targetName];
                        if (targetSubDir !== currentSubDir) {
                            // Estão em pastas diferentes agora
                            return `${prefix}../${targetSubDir}/${targetName}${suffix}`;
                        } else {
                            // Mesma pasta, mantém ./
                            return match;
                        }
                    }
                }
            }

            return match;
        });

        // Correção específica bruta para o erro do Supabase e Types
        if (isMovedFile) {
            content = content.replace(/from '\.\.\/supabaseClient'/g, "from '../../supabaseClient'");
            content = content.replace(/from '\.\.\/utils/g, "from '../../utils");
            content = content.replace(/from '\.\.\/types'/g, "from '../../types'");
            content = content.replace(/from '\.\.\/hooks/g, "from '../../hooks");
            content = content.replace(/from '\.\.\/services/g, "from '../../services");
            content = content.replace(/from '\.\.\/contexts/g, "from '../../contexts");
        }

        if (content !== originalContent) {
            console.log(`Fixing paths in moved file: ${filePath}`);
            fs.writeFileSync(filePath, content, 'utf8');
        }
    });
}

updateImports();
console.log('Deep path fix finished.');
