import React, { useState, useEffect } from 'react';
import {
    ChevronDown, ChevronUp, User, Activity, Clipboard, FileText, Calendar, DollarSign,
    Video, Stethoscope, FileUp, Cloud, Search, Plus, Filter, ArrowLeft, MoreVertical,
    Trash2, Edit, CheckSquare, X, Phone, Printer, Save, Camera, Paperclip
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BirthdayConfirmationModal } from './BirthdayConfirmationModal';
import { GoniometryModal } from './GoniometryModal';
import { GoniometryForm } from './GoniometryForm';
import { PerimetryModal } from './PerimetryModal';
import { PerimetryForm } from './PerimetryForm';
import { MuscleStrengthModal } from './MuscleStrengthModal';
import { MuscleStrengthForm } from './MuscleStrengthForm';
import { ReflexesModal } from './ReflexesModal';
import { ReflexesForm } from './ReflexesForm';
import { CervicalTestsModal } from './CervicalTestsModal';
import { CervicalTestsForm } from './CervicalTestsForm';
import { UpperLimbTestsModal } from './UpperLimbTestsModal';
import { UpperLimbTestsForm } from './UpperLimbTestsForm';
import { LumbarTestsModal } from './LumbarTestsModal';
import { LumbarTestsForm } from './LumbarTestsForm';
import { LowerLimbTestsModal } from './LowerLimbTestsModal';
import { LowerLimbTestsForm } from './LowerLimbTestsForm';
import { PosturalAssessmentModal } from './PosturalAssessmentModal';
import { PosturalAssessmentForm } from './PosturalAssessmentForm';
import { RespiratoryAssessmentModal } from './RespiratoryAssessmentModal';
import { RespiratoryAssessmentForm } from './RespiratoryAssessmentForm';
import { CoordinationBalanceModal } from './CoordinationBalanceModal';
import { CoordinationBalanceForm } from './CoordinationBalanceForm';
import { PainInventoryModal } from './PainInventoryModal';
import { PainInventoryForm } from './PainInventoryForm';
import { BergScaleModal } from './BergScaleModal';
import { BergScaleForm } from './BergScaleForm';
import { PhysiotherapyAssessmentModal } from './PhysiotherapyAssessmentModal';
import { PhysiotherapyAssessmentForm } from './PhysiotherapyAssessmentForm';
import { CustomAssessmentModal } from './CustomAssessmentModal';
import { CustomAssessmentForm } from './CustomAssessmentForm';
import { ChineseAssessmentModal } from './ChineseAssessmentModal';
import { ChineseAssessmentForm } from './ChineseAssessmentForm';
import { DermatofunctionalAssessmentModal } from './DermatofunctionalAssessmentModal';
import { DermatofunctionalAssessmentForm } from './DermatofunctionalAssessmentForm';
import { PatientCustomEvaluations } from './PatientCustomEvaluations';
import { EvolutionTab } from './EvolutionTab';
import { DocumentsTab } from './DocumentsTab';
import { PatientFinancial } from './PatientFinancial';
import { PatientAppointments } from './PatientAppointments';
import { TeleconsultationTab } from './TeleconsultationTab';
import { supabase } from '../../supabaseClient';
import { maskCPF, maskRG, maskMobile, maskLandline, unmask, validateMobile, maskCEP, fetchAddressByCEP } from '../../utils/masks';
import { useTheme } from '../shared/ThemeContext';

interface MedicalRecordProps {
    patientId?: string;
    onBack?: () => void;
}

// Menu Items Configuration
const MENU_ITEMS = [
    { id: 'dados', label: 'Dados Pessoais', icon: <User size={20} /> },
    { id: 'plano', label: 'Plano Terapêutico', icon: <Clipboard size={20} /> },
    { id: 'diagnostico', label: 'Diagnóstico', icon: <Stethoscope size={20} /> },
    { id: 'avaliacao', label: 'Avaliação Clínica', icon: <Activity size={20} /> },
    { id: 'exame', label: 'Exame Clínico / Físico', icon: <Activity size={20} /> },
    { id: 'testes', label: 'Testes Específicos', icon: <Clipboard size={20} /> },
    { id: 'teleconsulta', label: 'Teleconsulta', icon: <Video size={20} /> },
    { id: 'evolucao', label: 'Evolução', icon: <Activity size={20} /> }, // Using Activity as Monitor icon replacement
    { id: 'financeiro', label: 'Relatório Financeiro', icon: <DollarSign size={20} /> },
    { id: 'agendamento', label: 'Agendamento', icon: <Calendar size={20} /> },
    { id: 'documentos', label: 'Documentos', icon: <FileText size={20} /> },
    { id: 'personalizada', label: 'Avaliação Personalizada', icon: <Stethoscope size={20} /> },
];

const SPECIFIC_TESTS_LIST = [
    'Goniometria',
    'Perimetria',
    'Força Muscular',
    'Reflexos Tendinosos',
    'Testes Funcionais para a Região Cervical',
    'Testes Funcionais para o Membro Superior',
    'Testes Funcionais para a Coluna Lombar',
    'Testes Funcionais para o Membro Inferior',
    'Avaliação Postural',
    'Avaliação Respiratória',
    'Testes de Coordenação e Equilibrio',
    'Inventário de Dor',
    'Escala de Berg',
    'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)',
    'Avaliação Personalizada',
    'Ficha de avaliação da medicina tradicional chinesa',
    'Ficha de avaliação Dermatofuncional'
];

export const MedicalRecord: React.FC<MedicalRecordProps> = ({ patientId, onBack }) => {
    const { clinicData } = useTheme();
    const [activeTab, setActiveTab] = useState<string>('dados');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [patient, setPatient] = useState<any>(null);
    const [formData, setFormData] = useState<any>({});
    const examFileInputRef = React.useRef<HTMLInputElement>(null);

    // Logging helper
    const logAction = async (action: string, details: any = {}) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || !clinicData?.id) return;

            const { error } = await supabase.from('system_logs').insert({
                clinic_id: clinicData.id,
                user_id: user.id,
                action: action,
                details: details,
                resource: 'MedicalRecord'
            });
            if (error) console.error('Error logging:', error);
        } catch (e) {
            console.error('Failed to log action:', e);
        }
    };

    const handleExamUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!event.target.files || event.target.files.length === 0 || !patientId) return;
        const file = event.target.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${patientId}/${Date.now()}.${fileExt}`;

        try {
            const { error: uploadError } = await supabase.storage
                .from('exam-images')
                .upload(fileName, file);

            if (uploadError) {
                console.error('Error uploading:', uploadError);
                alert('Erro ao fazer upload da imagem.');
                return;
            }

            const { data: { publicUrl } } = supabase.storage
                .from('exam-images')
                .getPublicUrl(fileName);

            const newExam = {
                url: publicUrl,
                name: file.name,
                date: new Date().toLocaleDateString('pt-BR')
            };

            const currentExams = formData.meusExamesComplementares || [];
            const updatedExams = [...currentExams, newExam];

            setFormData((prev: any) => ({
                ...prev,
                meusExamesComplementares: updatedExams
            }));

            // Log upload
            logAction('upload_exam', { patientId, fileName: file.name });

        } catch (error) {
            console.error('Error handling upload:', error);
            alert('Erro ao processar upload.');
        }
    };

    const handleRemoveExam = (index: number) => {
        const currentExams = [...(formData.meusExamesComplementares || [])];
        currentExams.splice(index, 1);
        setFormData((prev: any) => ({
            ...prev,
            meusExamesComplementares: currentExams
        }));
    };
    const [errors, setErrors] = useState<any>({});
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [showTestSelectionModal, setShowTestSelectionModal] = useState(false);
    const [selectedTest, setSelectedTest] = useState<string | null>(null);
    const [showResults, setShowResults] = useState<string | null>(null);
    const [showGoniometryModal, setShowGoniometryModal] = useState(false);
    const [goniometryCount, setGoniometryCount] = useState(0);
    const [showPerimetryModal, setShowPerimetryModal] = useState(false);
    const [perimetryCount, setPerimetryCount] = useState(0);
    const [showMuscleStrengthModal, setShowMuscleStrengthModal] = useState(false);
    const [muscleStrengthCount, setMuscleStrengthCount] = useState(0);
    const [showReflexesModal, setShowReflexesModal] = useState(false);
    const [reflexesCount, setReflexesCount] = useState(0);
    const [showCervicalTestsModal, setShowCervicalTestsModal] = useState(false);
    const [cervicalTestsCount, setCervicalTestsCount] = useState(0);
    const [showUpperLimbTestsModal, setShowUpperLimbTestsModal] = useState(false);
    const [upperLimbTestsCount, setUpperLimbTestsCount] = useState(0);
    const [showLumbarTestsModal, setShowLumbarTestsModal] = useState(false);
    const [lumbarTestsCount, setLumbarTestsCount] = useState(0);
    const [showLowerLimbTestsModal, setShowLowerLimbTestsModal] = useState(false);
    const [lowerLimbTestsCount, setLowerLimbTestsCount] = useState(0);
    const [showPosturalAssessmentModal, setShowPosturalAssessmentModal] = useState(false);
    const [posturalAssessmentCount, setPosturalAssessmentCount] = useState(0);
    const [showRespiratoryAssessmentModal, setShowRespiratoryAssessmentModal] = useState(false);
    const [respiratoryAssessmentCount, setRespiratoryAssessmentCount] = useState(0);
    const [showCoordinationBalanceModal, setShowCoordinationBalanceModal] = useState(false);
    const [coordinationBalanceCount, setCoordinationBalanceCount] = useState(0);
    const [showPainInventoryModal, setShowPainInventoryModal] = useState(false);
    const [painInventoryCount, setPainInventoryCount] = useState(0);
    const [showBergScaleModal, setShowBergScaleModal] = useState(false);
    const [bergScaleCount, setBergScaleCount] = useState(0);
    const [showPhysiotherapyAssessmentModal, setShowPhysiotherapyAssessmentModal] = useState(false);
    const [physiotherapyAssessmentCount, setPhysiotherapyAssessmentCount] = useState(0);
    const [showCustomAssessmentModal, setShowCustomAssessmentModal] = useState(false);
    const [customAssessmentCount, setCustomAssessmentCount] = useState(0);
    const [showChineseAssessmentModal, setShowChineseAssessmentModal] = useState(false);
    const [chineseAssessmentCount, setChineseAssessmentCount] = useState(0);
    const [showDermatofunctionalAssessmentModal, setShowDermatofunctionalAssessmentModal] = useState(false);
    const [dermatofunctionalAssessmentCount, setDermatofunctionalAssessmentCount] = useState(0);
    const [showBirthdayModal, setShowBirthdayModal] = useState(false);
    const [birthdayCheckData, setBirthdayCheckData] = useState<{ name: string, phone: string, birthDate: string } | null>(null);

    const handleBirthdayConfirm = async () => {
        if (!birthdayCheckData) return;
        setLoading(true); // Re-use loading or separate state?
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // Send immediately (will trigger recursion in backend)
            await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/whatsapp/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    patientName: birthdayCheckData.name,
                    phone: birthdayCheckData.phone,
                    message: `Parabéns ${birthdayCheckData.name}! A Clínica deseja um feliz aniversário! 🎉🎂`, // Default message or fetch template?
                    scheduledAt: new Date().toISOString(), // Now
                    type: 'birthday'
                })
            });

            alert('Mensagem enviada com sucesso!');
            setShowBirthdayModal(false);
        } catch (error) {
            console.error('Error sending birthday message:', error);
            alert('Erro ao enviar mensagem.');
        } finally {
            setLoading(false);
        }
    };

    const handleBirthdayCancel = async () => {
        if (!birthdayCheckData) return;
        // Schedule for next year
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const nextDate = new Date();
            nextDate.setFullYear(nextDate.getFullYear() + 1);
            // Ensure we set it to the birthday date next year, not just "now + 1 year" if today is birthday.
            // Actually, if today is birthday, next birthday is today + 1 year.
            // But if I edited the birthdate to be "tomorrow", I should schedule for tomorrow.
            // The modal ONLY appears if today is birthday.
            // So next birthday is indeed today + 1 year.

            await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/whatsapp/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    patientName: birthdayCheckData.name,
                    phone: birthdayCheckData.phone,
                    message: `Parabéns ${birthdayCheckData.name}! A Clínica deseja um feliz aniversário! 🎉🎂`,
                    scheduledAt: nextDate.toISOString(),
                    type: 'birthday'
                })
            });
            setShowBirthdayModal(false);
        } catch (error) {
            console.error('Error scheduling next birthday:', error);
        }
    };



    const fetchPatientData = React.useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/patients/${patientId}`, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`
                }
            });

            if (response.ok) {
                const result = await response.json();
                setPatient(result.data);

                // Fetch AVALIACAO data
                let evalData: any = null;
                const { data: evalResult } = await supabase
                    .from('AVALIACAO')
                    .select('*')
                    .eq('IDPACINETE', patientId)
                    .single();
                evalData = evalResult;

                // Fetch Goniometria Count
                const { count: goniCount } = await supabase
                    .from('Goniometria')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setGoniometryCount(goniCount || 0);

                // Fetch Perimetria Count
                const { count: periCount } = await supabase
                    .from('Perimetria')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setPerimetryCount(periCount || 0);

                // Fetch Muscle Strength Count
                const { count: msCount } = await supabase
                    .from('ForcaMuscular')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setMuscleStrengthCount(msCount || 0);

                // Fetch Reflexes Count
                const { count: rfCount } = await supabase
                    .from('ReflexosTendinosos')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setReflexesCount(rfCount || 0);

                // Fetch Cervical Tests Count
                const { count: ctCount } = await supabase
                    .from('TestesCervical')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setCervicalTestsCount(ctCount || 0);

                // Fetch Upper Limb Tests Count
                const { count: ulCount } = await supabase
                    .from('TestesMembrosSuperiores')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setUpperLimbTestsCount(ulCount || 0);

                // Fetch Lumbar Tests Count
                const { count: lbCount } = await supabase
                    .from('TestesColunaLombar')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setLumbarTestsCount(lbCount || 0);

                // Fetch Lower Limb Tests Count
                const { count: llCount } = await supabase
                    .from('TestesMembrosInferiores')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setLowerLimbTestsCount(llCount || 0);

                // Fetch Postural Assessment Count
                const { count: paCount } = await supabase
                    .from('AvaliacaoPostural')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setPosturalAssessmentCount(paCount || 0);

                // Fetch Respiratory Assessment Count
                const { count: raCount } = await supabase
                    .from('AvaliacaoRespiratoria')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setRespiratoryAssessmentCount(raCount || 0);

                // Fetch Coordination Count
                const { count: cbCount } = await supabase
                    .from('TesteCoordenacaoEquilibrio')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setCoordinationBalanceCount(cbCount || 0);

                // Fetch Pain Inventory Count
                const { count: piCount } = await supabase
                    .from('InventarioDor')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setPainInventoryCount(piCount || 0);

                // Fetch Berg Scale Count
                const { count: bsCount } = await supabase
                    .from('EscalaBerg')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setBergScaleCount(bsCount || 0);

                // Fetch Physiotherapy Assessment Count
                const { count: physioCount } = await supabase
                    .from('AvaliacaoFisioterapeutica')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setPhysiotherapyAssessmentCount(physioCount || 0);

                // Fetch Custom Assessment Count
                const { count: caCount } = await supabase
                    .from('AvaliacoesPersonalizadas')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setCustomAssessmentCount(caCount || 0);

                // Fetch Chinese Assessment Count
                const { count: chineseCount } = await supabase
                    .from('FichaMTC')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setChineseAssessmentCount(chineseCount || 0);

                // Fetch Dermatofunctional Assessment Count
                const { count: dermatofunctionalCount } = await supabase
                    .from('FichaDermatofuncional')
                    .select('*', { count: 'exact', head: true })
                    .eq('IDPACINETE', patientId);
                setDermatofunctionalAssessmentCount(dermatofunctionalCount || 0);

                // Merge patient and evaluation data
                const mergedData = { ...result.data };
                if (evalData) {
                    // Plano Terapêutico
                    mergedData.AvaliaTratamento = evalData.AvaliaTratamento || '';
                    mergedData.AvaliaRecursosTerapia = evalData.AvaliaRecursosTerapia || '';
                    mergedData.ObjetivosTratamento = evalData.ObjetivosTratamento || '';
                    mergedData.AvaliaHistoriaClinica = evalData.AvaliaHistoriaClinica || '';
                    mergedData.AvaliaTabagista = evalData.AvaliaTabagista || '';
                    mergedData.AvaliaSedentario = evalData.AvaliaSedentario || '';
                    mergedData.Consumobebidaalcoolica = evalData.Consumobebidaalcoolica || '';
                    mergedData.AvaliaOutros = evalData.AvaliaOutros || '';
                    mergedData.Avaliahabitosdevidaoutros = evalData.Avaliahabitosdevidaoutros || '';
                    mergedData.AvaliaHistoriaDoencaAtual = evalData.AvaliaHistoriaDoencaAtual || '';
                    mergedData.AvaliaHistoriaDoencaPregressa = evalData.AvaliaHistoriaDoencaPregressa || '';
                    mergedData.AntecedentesPessoais = evalData.AntecedentesPessoais || '';
                    mergedData.AntecedentesFamiliares = evalData.AntecedentesFamiliares || '';
                    mergedData.AvaliaTratamentosRealizados = evalData.AvaliaTratamentosRealizados || '';

                    // Exame Físico / Clínico (New Mapping)
                    mergedData.pressaoArterial = evalData.pressaoArterial || '';
                    mergedData.FrequenciaCardiaca = evalData.FrequenciaCardiaca || '';
                    mergedData.RequenciaRespiratoria = evalData.RequenciaRespiratoria || '';
                    mergedData.AvaliaTemperatura = evalData.AvaliaTemperatura || '';
                    mergedData.Deambulando = evalData.Deambulando || '';
                    mergedData.DeambulandocomApoio = evalData.DeambulandocomApoio || '';
                    mergedData.Cadeiraderodas = evalData.Cadeiraderodas || '';
                    mergedData.Claudicando = evalData.Claudicando || '';
                    mergedData.AvaliaInternado = evalData.AvaliaInternado || '';
                    mergedData.AvaliaOrientado = evalData.AvaliaOrientado || '';
                    mergedData.AvaliaRestritoaoleito = evalData.AvaliaRestritoaoleito || '';
                    mergedData.AvaliaTipodeMarcha = evalData.AvaliaTipodeMarcha || '';
                    mergedData.ExamesComplementaresbool = evalData.ExamesComplementaresbool || '';
                    mergedData.ExamesComplementares = evalData.ExamesComplementares || '';
                    mergedData.Medicamentosbool = evalData.Medicamentosbool || '';
                    mergedData.AvaliaMedicamentos = evalData.AvaliaMedicamentos || '';
                    mergedData.AvaliarealizouCirurgia = evalData.AvaliarealizouCirurgia || '';
                    mergedData.Cirurgias = evalData.Cirurgias || '';
                    mergedData.AvaliaInspecaoNormal = evalData.AvaliaInspecaoNormal || '';
                    mergedData.AvaliaInspecaoEdema = evalData.AvaliaInspecaoEdema || '';
                    mergedData.AvaliaInspecaoCicatrizacao = evalData.AvaliaInspecaoCicatrizacao || '';
                    mergedData.AvaliaInspecaoEritemas = evalData.AvaliaInspecaoEritemas || '';
                    mergedData.AvaliaInspecaoOutros = evalData.AvaliaInspecaoOutros || '';
                    mergedData.AvaliaSemiologia = evalData.AvaliaSemiologia || '';
                    mergedData.EscalaDor = evalData.EscalaDor || '';

                    // Parse List of Exams
                    let loadedExams = [];
                    try {
                        if (evalData.meusExamesComplementares) {
                            loadedExams = typeof evalData.meusExamesComplementares === 'string'
                                ? JSON.parse(evalData.meusExamesComplementares)
                                : evalData.meusExamesComplementares;
                        }
                    } catch (e) {
                        console.error('Error parsing loaded exams:', e);
                    }
                    mergedData.meusExamesComplementares = Array.isArray(loadedExams) ? loadedExams : [];

                    // Flatten Goniometria JSON
                    if (evalData.Goniometria) {
                        Object.keys(evalData.Goniometria).forEach(key => {
                            mergedData[key] = evalData.Goniometria[key];
                        });
                    }
                }

                setFormData({
                    ...mergedData, // Spread all merged data including Goniometry keys
                    Nome: mergedData.Nome || '',
                    DataNasc: mergedData.DataNasc || '',
                    RG: maskRG(mergedData.RG || ''),
                    PacienteCPF: maskCPF(mergedData.PacienteCPF || ''),
                    Sexo: mergedData.Sexo || '',
                    EstadoCivil: mergedData.EstadoCivil || '',
                    Profissao: mergedData.Profissao || '',
                    Convenio: mergedData.Convenio || '',
                    Celular: maskMobile(mergedData.Celular || ''),
                    TelefoneFixo: maskLandline(mergedData.TelefoneFixo || ''),
                    Email: mergedData.Email || '',
                    Foto: mergedData.Foto || null,
                    Ativo: mergedData.Ativo,
                    created_at: mergedData.created_at,
                    Peso: mergedData.Peso || '',
                    PacienteAltura: mergedData.PacienteAltura || '',
                    CEP: maskCEP(mergedData.CEP || ''),
                    Endereco: mergedData.Endereco || '',
                    NumEnd: mergedData.NumEnd || '',
                    Complemento: mergedData.Complemento || '',
                    Bairro: mergedData.Bairro || '',
                    Cidade: mergedData.Cidade || '',
                    UF: mergedData.UF || '',
                    Observacoes: mergedData.Observacoes || '',
                    // Therapeutic Plan (from AVALIACAO)
                    AvaliaTratamento: mergedData.AvaliaTratamento || '',
                    AvaliaRecursosTerapia: mergedData.AvaliaRecursosTerapia || '',
                    ObjetivosTratamento: mergedData.ObjetivosTratamento || '',
                    // Legacy fields (kept for compatibility)
                    Objetivos: mergedData.Objetivos || '',
                    Recursos: mergedData.Recursos || '',
                    Condutas: mergedData.Condutas || '',
                    DiagnosticoClinico: mergedData.DiagnosticoClinico || '',
                    DiagnosticoFisio: mergedData.DiagnosticoFisio || '',
                    QueixaPrincipal: mergedData.QueixaPrincipal || '',
                    HistoriaClinica: mergedData.HistoriaClinica || '',
                    Tabagismo: mergedData.Tabagismo || false,
                    Sedentarismo: mergedData.Sedentarismo || false,
                    Alcool: mergedData.Alcool || false,
                    OutrosHabitos: mergedData.OutrosHabitos || false,
                    HistoriaDoencaAtual: mergedData.HistoriaDoencaAtual || '',
                    HistoriaDoencaPregressa: mergedData.HistoriaDoencaPregressa || '',
                    AntecedentesPessoais: mergedData.AntecedentesPessoais || '',
                    AntecedentesFamiliares: mergedData.AntecedentesFamiliares || '',
                    TratamentosRealizados: mergedData.TratamentosRealizados || '',
                    PA: mergedData.PA || '',
                    FC: mergedData.FC || '',
                    FR: mergedData.FR || '',
                    Temp: mergedData.Temp || '',
                    ApresentacaoDeambulando: mergedData.ApresentacaoDeambulando || false,
                    ApresentacaoApoio: mergedData.ApresentacaoApoio || false,
                    ApresentacaoCadeiraRodas: mergedData.ApresentacaoCadeiraRodas || false,
                    ApresentacaoClaudicando: mergedData.ApresentacaoClaudicando || false,
                    ApresentacaoInternado: mergedData.ApresentacaoInternado || false,
                    ApresentacaoOrientado: mergedData.ApresentacaoOrientado || false,
                    ApresentacaoLeito: mergedData.ApresentacaoLeito || false,
                    TipoMarcha: mergedData.TipoMarcha || '',
                    ExamesComplementares: mergedData.ExamesComplementares || false,
                    UsaMedicamentos: mergedData.UsaMedicamentos || false,
                    RealizouCirurgia: mergedData.RealizouCirurgia || false,
                    InspecaoNormal: mergedData.InspecaoNormal || false,
                    InspecaoEdema: mergedData.InspecaoEdema || false,
                    InspecaoCicatrizacao: mergedData.InspecaoCicatrizacao || false,
                    InspecaoEritemas: mergedData.InspecaoEritemas || false,
                    InspecaoOutros: mergedData.InspecaoOutros || false,
                    Semiologia: mergedData.Semiologia || '',
                    IntensidadeDor: mergedData.IntensidadeDor || ''
                });
            }
        } catch (error) {
            console.error('Error fetching patient:', error);
            alert('Erro ao carregar paciente');
        } finally {
            setLoading(false);
        }
    }, [patientId]);

    useEffect(() => {
        if (patientId) {
            fetchPatientData();
        }

        // Realtime Subscription
        const channel = supabase.channel(`medical_record_${patientId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'PACIENTES',
                    filter: `IDP=eq.${patientId}`
                },
                (payload) => {
                    console.log('🔄 [Realtime] Patient data changed:', payload);
                    fetchPatientData();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'AVALIACAO',
                    filter: `IDPACINETE=eq.${patientId}`
                },
                (payload) => {
                    console.log('🔄 [Realtime] Evaluation data changed:', payload);
                    fetchPatientData();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [patientId, fetchPatientData]);

    const validateForm = () => {
        const newErrors: any = {};

        // Celular Validation
        if (!validateMobile(formData.Celular || '')) {
            newErrors.Celular = 'Digite o número com DDD sem o zero. Exemplo: 43996570342 (e não 043...).';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateForm()) {
            return;
        }

        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // Clone formData for modification
            const allData = { ...formData };

            // --- AVALIACAO TABLE DATA ---
            const evaluationFields = [
                // Plano Terapêutico
                'AvaliaTratamento', 'AvaliaRecursosTerapia', 'ObjetivosTratamento',
                // Avaliação Clínica
                'AvaliaHistoriaClinica', 'AvaliaTabagista', 'AvaliaSedentario',
                'Consumobebidaalcoolica', 'AvaliaOutros', 'Avaliahabitosdevidaoutros',
                'AvaliaHistoriaDoencaAtual', 'AvaliaHistoriaDoencaPregressa',
                'AntecedentesPessoais', 'AntecedentesFamiliares', 'AvaliaTratamentosRealizados',
                // Exame Físico / Clínico
                'pressaoArterial', 'FrequenciaCardiaca', 'RequenciaRespiratoria', 'AvaliaTemperatura',
                'Deambulando', 'DeambulandocomApoio', 'Cadeiraderodas', 'Claudicando',
                'AvaliaInternado', 'AvaliaOrientado', 'AvaliaRestritoaoleito',
                'AvaliaTipodeMarcha',
                'ExamesComplementaresbool', 'ExamesComplementares',
                'Medicamentosbool', 'AvaliaMedicamentos',
                'AvaliarealizouCirurgia', 'Cirurgias',
                'AvaliaInspecaoNormal', 'AvaliaInspecaoEdema', 'AvaliaInspecaoCicatrizacao',
                'AvaliaInspecaoEritemas', 'AvaliaInspecaoOutros',
                'AvaliaSemiologia', 'EscalaDor', 'meusExamesComplementares'
            ];
            const evalPayload: any = {
                IDPACINETE: patientId
            };

            // Extract evaluation fields
            evaluationFields.forEach(field => {
                if (allData[field] !== undefined) {
                    if (field === 'meusExamesComplementares') {
                        evalPayload[field] = JSON.stringify(allData[field] || []);
                    } else {
                        evalPayload[field] = allData[field];
                    }
                }
            });

            // Extract Goniometry fields into JSON
            const goniometryData: any = {};
            Object.keys(allData).forEach(key => {
                if (key.startsWith('Goniometria_')) {
                    goniometryData[key] = allData[key];
                }
            });
            if (Object.keys(goniometryData).length > 0) {
                evalPayload.Goniometria = goniometryData;
            }

            // --- UPSERT AVALIACAO ---
            console.log('📊 AVALIACAO Payload:', evalPayload);

            const { data: existingEval, error: selectError } = await supabase
                .from('AVALIACAO')
                .select('id')
                .eq('IDPACINETE', patientId)
                .single();

            console.log('📊 Existing AVALIACAO:', existingEval, 'Error:', selectError);

            if (existingEval) {
                console.log('📊 Updating existing AVALIACAO...');
                const { error: updateError } = await supabase
                    .from('AVALIACAO')
                    .update(evalPayload)
                    .eq('id', existingEval.id);
                if (updateError) {
                    console.error('❌ Erro ao atualizar AVALIACAO:', updateError);
                } else {
                    console.log('✅ AVALIACAO atualizada com sucesso!');
                }
            } else {
                console.log('📊 Creating new AVALIACAO...');
                const { data: insertResult, error: insertError } = await supabase
                    .from('AVALIACAO')
                    .insert(evalPayload)
                    .select();
                if (insertError) {
                    console.error('❌ Erro ao inserir AVALIACAO:', insertError);
                } else {
                    console.log('✅ AVALIACAO criada com sucesso!', insertResult);
                }
            }

            // Log Evaluation Save (frontend direct action)
            logAction('save_clinical_evaluation', { patientId, isNew: !existingEval });

            // --- PATIENTS TABLE (existing logic) ---
            const {
                Objetivos, Recursos, Condutas,
                HistoriaClinica, Tabagismo, Sedentarismo, Alcool, OutrosHabitos,
                HistoriaDoencaAtual, HistoriaDoencaPregressa, TratamentosRealizados,
                PA, FC, FR, Temp, ApresentacaoDeambulando, ApresentacaoApoio, ApresentacaoCadeiraRodas, ApresentacaoClaudicando,
                ApresentacaoInternado, ApresentacaoOrientado, ApresentacaoLeito, TipoMarcha, ExamesComplementares, UsaMedicamentos,
                RealizouCirurgia, InspecaoNormal, InspecaoEdema, InspecaoCicatrizacao, InspecaoEritemas, InspecaoOutros, Semiologia, IntensidadeDor,
                AvaliaTratamento, AvaliaRecursosTerapia, ObjetivosTratamento,
                DiagnosticoClinico, DiagnosticoFisio,
                // AVALIACAO fields - exclude from patients save
                AvaliaHistoriaClinica, AvaliaTabagista, AvaliaSedentario, Consumobebidaalcoolica,
                AvaliaOutros, Avaliahabitosdevidaoutros, AvaliaHistoriaDoencaAtual, AvaliaHistoriaDoencaPregressa,
                AntecedentesPessoais, AntecedentesFamiliares, AvaliaTratamentosRealizados,
                pressaoArterial, FrequenciaCardiaca, RequenciaRespiratoria, AvaliaTemperatura,
                Deambulando, DeambulandocomApoio, Cadeiraderodas, Claudicando,
                AvaliaInternado, AvaliaOrientado, AvaliaRestritoaoleito, AvaliaTipodeMarcha,
                ExamesComplementaresbool, Medicamentosbool, AvaliaMedicamentos,
                AvaliarealizouCirurgia, Cirurgias,
                AvaliaInspecaoNormal, AvaliaInspecaoEdema, AvaliaInspecaoCicatrizacao,
                AvaliaInspecaoEritemas, AvaliaInspecaoOutros, AvaliaSemiologia, EscalaDor, meusExamesComplementares,
                ...dataToSave
            } = allData;

            // Remove Goniometry keys from patient save
            Object.keys(dataToSave).forEach(key => {
                if (key.startsWith('Goniometria_') || key.startsWith('Avalia')) {
                    delete dataToSave[key];
                }
            });

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/patients/${patientId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify(dataToSave)
            });

            if (response.ok) {
                // alert('Dados salvos com sucesso!'); // Commented out to not block confetti? No, keep it.
                // Actually, let's delay alert or put it before?
                // If I alert first, execution pauses.
                // Let's alert first, then check birthday.

                // Birthday Check Logic
                const birthDate = dataToSave.DataNasc;
                if (birthDate && dataToSave.Celular) {
                    const today = new Date();
                    const [yyyy, mm, dd] = birthDate.split('-');
                    // Check if month and day match today
                    // Note: mm is 01-12, getMonth() is 0-11
                    if (parseInt(mm) === today.getMonth() + 1 && parseInt(dd) === today.getDate()) {
                        console.log('🎉 Birthday detected!');
                        // Trigger Confetti
                        confetti({
                            particleCount: 150,
                            spread: 70,
                            origin: { y: 0.6 },
                            zIndex: 9999
                        });

                        setBirthdayCheckData({
                            name: dataToSave.Nome,
                            phone: dataToSave.Celular,
                            birthDate: birthDate
                        });
                        setShowBirthdayModal(true);

                        // Don't fetch yet so modal stays? 
                        // Actually fetching refreshes data but doesn't unmount if we handle state right.
                    } else {
                        // Not today, schedule for next occurrence
                        // Need to check if already scheduled?
                        // For now, let's just schedule/update.
                        // Ideally we should use a "Schedule Birthday" function that handles upsert logic in backend or here.
                        // Given we don't want to spam backend on every save, maybe only if birthdate CHANGED?
                        // For now, simplicity: Only handle "Today" case with modal.
                        // Automation for "Next Year" requires checking if it's already scheduled.
                        // I'll leave the "Always Schedule" logic for a backend trigger or explicit action to avoid duplicates.
                        // The user asked specifically for: 
                        // "se a data de nascimento for igual a o dia que esta sendo salvo o sistema deve perguntar"
                        // The recursion is handled by scheduler.

                        // What if birthday is TOMORROW?
                        // We should schedule it.
                        // Let's implement full scheduling logic later or if requested.
                        // For now, focusing on the "Today" prompt as requested.
                    }
                }

                alert('Dados salvos com sucesso!');
                fetchPatientData();
            } else {
                alert('Erro ao salvar dados do paciente');
            }
        } catch (error) {
            console.error('Error updating patient:', error);
            alert('Erro ao salvar dados');
        } finally {
            setSaving(false);
        }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        setUploadingPhoto(true);

        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error("No session");

            const fileExt = file.name.split('.').pop();
            const fileName = `${patientId}-${Math.random()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('patient-photos')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('patient-photos')
                .getPublicUrl(filePath);

            // Update local state immediately to show preview
            setFormData((prev: any) => ({ ...prev, Foto: publicUrl }));

            // Log photo upload
            logAction('upload_patient_photo', { patientId, fileName: file.name });

        } catch (error: any) {
            console.error('Error uploading photo:', error);
            alert(`Erro ao fazer upload da foto: ${error.message || error.error_description || JSON.stringify(error)}`);
        } finally {
            setUploadingPhoto(false);
        }
    };

    const handleCepBlur = async (cep: string) => {
        if (!cep) return;

        try {
            const address = await fetchAddressByCEP(cep);
            if (address) {
                setFormData((prev: any) => ({
                    ...prev,
                    Endereco: address.logradouro || prev.Endereco,
                    Bairro: address.bairro || prev.Bairro,
                    Cidade: address.cidade || prev.Cidade,
                    UF: address.estado || prev.UF
                }));
                setErrors((prev: any) => ({ ...prev, CEP: null }));
            } else {
                setErrors((prev: any) => ({ ...prev, CEP: 'CEP inválido ou não encontrado.' }));
            }
        } catch (e) {
            console.error('Error fetching CEP:', e);
            setErrors((prev: any) => ({ ...prev, CEP: 'Erro ao buscar CEP.' }));
        }
    };

    const handleInputChange = (field: string, value: any) => {
        let finalValue = value;

        // Apply masks on input
        if (field === 'RG') finalValue = maskRG(value);
        if (field === 'PacienteCPF') finalValue = maskCPF(value);
        if (field === 'Celular') finalValue = maskMobile(value);
        if (field === 'TelefoneFixo') finalValue = maskLandline(value);
        if (field === 'CEP') finalValue = maskCEP(value);
        // Let's use generic mask if available or just raw text for now as user didn't strict mask CEP yet.

        setFormData((prev: any) => ({ ...prev, [field]: finalValue }));

        // Clear error when user types
        if (errors[field]) {
            setErrors((prev: any) => ({ ...prev, [field]: null }));
        }
    };

    if (loading) {
        return <div className="flex h-screen w-full items-center justify-center bg-[#F3F4F6]">Carregando prontuário...</div>;
    }

    if (!patient && !loading) {
        return <div className="flex h-screen w-full items-center justify-center bg-[#F3F4F6]">Paciente não encontrado. <button onClick={onBack} className="ml-2 underline">Voltar</button></div>;
    }

    return (
        <div className="flex h-screen w-full bg-[#F3F4F6] overflow-hidden">

            {/* --- Sidebar Menu (Purple) --- */}
            <aside
                className="w-72 text-white flex flex-col shrink-0 overflow-y-auto no-scrollbar transition-colors duration-300"
                style={{ backgroundColor: clinicData?.CorPrimaria || '#7B61FF' }}
            >
                {/* Header Logo Area */}
                <div className="p-6 pb-2">
                    <div className="flex items-center gap-2 mb-8">
                        {/* Static Logo always */}
                        <img src="/logo.png" alt="Fisionline" className="h-9 object-contain brightness-0 invert" />
                    </div>

                    {onBack && (
                        <button
                            onClick={onBack}
                            className="flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm font-medium mb-4"
                        >
                            <ArrowLeft size={16} /> Voltar para lista
                        </button>
                    )}
                </div>

                {/* Navigation Items */}
                <nav className="flex-1 px-2 pb-6 space-y-1">
                    {MENU_ITEMS.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                className={`
                       w-full flex items-center gap-4 px-6 py-3.5 text-left transition-all relative
                       ${isActive
                                        ? 'text-white font-bold shadow-inner'
                                        : 'text-white/80 hover:bg-white/10 hover:text-white font-medium'}
                    `}
                                style={isActive ? { backgroundColor: 'rgba(255, 255, 255, 0.15)' } : {}}
                            >
                                {isActive && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-white rounded-r-full"></div>
                                )}
                                <span className={isActive ? 'opacity-100' : 'opacity-80'}>{item.icon}</span>
                                <span className="truncate">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </aside>

            {/* --- Main Content Area --- */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F3F4F6]">

                {/* Top Bar / Patient Header */}
                <div className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center shadow-sm shrink-0 z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200">
                            {formData.Foto ? <img src={formData.Foto} className="w-full h-full object-cover" /> : <User size={24} className="text-gray-400" />}
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                {formData.Nome}
                                <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold border ${formData.Ativo === 'true' || formData.Ativo === true ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-red-100 text-red-700 border-red-200'}`}>
                                    {formData.Ativo === 'true' || formData.Ativo === true ? 'ATIVO' : 'INATIVO'}
                                </span>
                            </h1>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                                {/* Calculate age if possible, for now static or derived from DataNasc if needed */}
                                <span className="flex items-center gap-1"><Calendar size={14} /> {formData.DataNasc ? formData.DataNasc : '-'}</span>
                                <span className="flex items-center gap-1"><Activity size={14} /> {formData.Profissao}</span>
                                <span className="flex items-center gap-1"><Phone size={14} /> {formData.Celular}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 items-center">
                        {/* Clinic Custom Logo */}
                        {clinicData?.LogoLight && (
                            <div className="mr-4 pr-4 border-r border-gray-100 hidden md:block">
                                <img
                                    src={clinicData.LogoLight}
                                    alt="Clinic Logo"
                                    className="h-8 object-contain"
                                />
                            </div>
                        )}
                        <button
                            onClick={() => window.print()}
                            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 font-medium transition-colors text-sm"
                        >
                            <Printer size={16} /> Imprimir
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex items-center gap-2 px-6 py-2 text-white rounded-lg hover:brightness-110 font-bold shadow-md transition-colors text-sm disabled:opacity-70"
                            style={{ backgroundColor: clinicData?.CorPrimaria || '#7B61FF' }}
                        >
                            <Save size={16} /> {saving ? 'Salvando...' : 'Salvar'}
                        </button>
                    </div>
                </div>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">

                    {/* --- DADOS PESSOAIS --- */}
                    {activeTab === 'dados' && (
                        <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">

                            {/* Status Card */}
                            <div className="bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col h-full animate-fadeIn overflow-hidden p-6 md:flex-row justify-between items-center gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center ${formData.Ativo === 'true' || formData.Ativo === true ? 'border-emerald-500' : 'border-red-500'}`}>
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${formData.Ativo === 'true' || formData.Ativo === true ? 'bg-emerald-100' : 'bg-red-100'}`}>
                                            <div className={`w-4 h-4 rounded-full ${formData.Ativo === 'true' || formData.Ativo === true ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className={`font-bold text-lg ${formData.Ativo === 'true' || formData.Ativo === true ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {formData.Ativo === 'true' || formData.Ativo === true ? 'Cadastro ativo' : 'Cadastro Inativo'}
                                        </h3>
                                        <div className="flex items-center gap-3 text-sm text-gray-500 font-medium">
                                            <span>Desde {formData.created_at ? new Date(formData.created_at).toLocaleDateString() : '-'}</span>
                                            {formData.DataNasc && (
                                                <>
                                                    <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                                    <span>Aniversário: {formData.DataNasc}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleInputChange('Ativo', formData.Ativo === 'true' || formData.Ativo === true ? 'false' : 'true')}
                                    className="bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold text-sm px-6 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap"
                                >
                                    {formData.Ativo === 'true' || formData.Ativo === true ? 'Desativar Cadastro' : 'Ativar Cadastro'}
                                </button>
                            </div>

                            {/* Identification Section */}
                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-50">
                                    <h3 className="text-lg font-bold text-gray-800">Identificação</h3>
                                    <button className="text-gray-500 hover:text-[#7B61FF] text-sm font-bold underline">
                                        Gerar PDF
                                    </button>
                                </div>

                                <div className="flex flex-col md:flex-row gap-8">
                                    {/* Photo Column */}
                                    <div className="w-full md:w-64 shrink-0">
                                        <label className="w-full aspect-square bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 hover:border-[#7B61FF] hover:text-[#7B61FF] transition-all cursor-pointer group relative overflow-hidden">
                                            {formData.Foto ? (
                                                <img src={formData.Foto} className="w-full h-full object-cover rounded-xl" />
                                            ) : (
                                                <>
                                                    {uploadingPhoto ? <Activity className="animate-spin mb-2" size={32} /> : <Camera size={32} className="mb-2" />}
                                                    <span className="text-sm font-bold">{uploadingPhoto ? 'Enviando...' : 'Foto do Paciente'}</span>
                                                </>
                                            )}
                                            <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                                        </label>
                                    </div>

                                    {/* Fields Column */}
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Nome</label>
                                            <input
                                                type="text"
                                                value={formData.Nome}
                                                onChange={(e) => handleInputChange('Nome', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>
                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Data Nascimento</label>
                                            <input
                                                type="date"
                                                value={formData.DataNasc || ''}
                                                onChange={(e) => handleInputChange('DataNasc', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>

                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">RG</label>
                                            <input
                                                type="text"
                                                placeholder="RG"
                                                value={formData.RG}
                                                onChange={(e) => handleInputChange('RG', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>
                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">CPF</label>
                                            <input
                                                type="text"
                                                placeholder="CPF"
                                                value={formData.PacienteCPF}
                                                onChange={(e) => handleInputChange('PacienteCPF', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>

                                        {/* Gender Radio */}
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Sexo</label>
                                            <div className="flex gap-6">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="sexo"
                                                        checked={formData.Sexo === 'Masculino'}
                                                        onChange={() => handleInputChange('Sexo', 'Masculino')}
                                                        className="w-4 h-4 text-[#7B61FF] border-gray-300 focus:ring-[#7B61FF]"
                                                    />
                                                    <span className="text-gray-700">Masculino</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="sexo"
                                                        checked={formData.Sexo === 'Feminino'}
                                                        onChange={() => handleInputChange('Sexo', 'Feminino')}
                                                        className="w-4 h-4 text-[#7B61FF] border-gray-300 focus:ring-[#7B61FF]"
                                                    />
                                                    <span className="text-gray-700">Feminino</span>
                                                </label>
                                            </div>
                                        </div>

                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Estado Civil</label>
                                            <select
                                                value={formData.EstadoCivil}
                                                onChange={(e) => handleInputChange('EstadoCivil', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            >
                                                <option value="">Selecione uma opção</option>
                                                <option value="Solteiro(a)">Solteiro(a)</option>
                                                <option value="Casado(a)">Casado(a)</option>
                                                <option value="Divorciado(a)">Divorciado(a)</option>
                                                <option value="Viúvo(a)">Viúvo(a)</option>
                                            </select>
                                        </div>

                                        <div className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Profissão</label>
                                            <input
                                                type="text"
                                                placeholder="Profissão"
                                                value={formData.Profissao}
                                                onChange={(e) => handleInputChange('Profissao', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Convênio</label>
                                            <input
                                                type="text"
                                                placeholder="Convênio"
                                                value={formData.Convenio}
                                                onChange={(e) => handleInputChange('Convenio', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Contact Section */}
                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-lg font-bold text-gray-800 mb-6 pb-2 border-b border-gray-50">Informações de contato</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Celular <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            placeholder="(xx) xxxxx-xxxx"
                                            value={formData.Celular}
                                            onChange={(e) => handleInputChange('Celular', e.target.value)}
                                            onBlur={validateForm}
                                            className={`w-full px-4 py-2.5 bg-white border ${errors.Celular ? 'border-red-500 bg-red-50' : 'border-gray-300'} rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all`}
                                        />
                                        {errors.Celular && <p className="text-xs text-red-500 font-bold mt-1">{errors.Celular}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Telefone</label>
                                        <input
                                            type="text"
                                            placeholder="(xx) xxxxx-xxxx"
                                            value={formData.TelefoneFixo}
                                            onChange={(e) => handleInputChange('TelefoneFixo', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>

                                    <div className="md:col-span-2">

                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">E-mail</label>
                                        <input
                                            type="email"
                                            value={formData.Email}
                                            onChange={(e) => handleInputChange('Email', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Biometrics Section */}
                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-lg font-bold text-gray-800 mb-6 pb-2 border-b border-gray-50">Dados Biométricos</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Peso (kg)</label>
                                        <input
                                            type="text"
                                            value={formData.Peso || ''}
                                            onChange={(e) => handleInputChange('Peso', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Altura (cm)</label>
                                        <input
                                            type="text"
                                            value={formData.PacienteAltura || ''}
                                            onChange={(e) => handleInputChange('PacienteAltura', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Address Section */}
                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-lg font-bold text-gray-800 mb-6 pb-2 border-b border-gray-50">Dados de endereço</h3>
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    <div className="md:col-span-3">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">CEP</label>
                                        <input
                                            type="text"
                                            value={formData.CEP || ''}
                                            onChange={(e) => handleInputChange('CEP', e.target.value)}
                                            onBlur={(e) => handleCepBlur(e.target.value)}
                                            className={`w-full px-4 py-2.5 bg-white border ${errors.CEP ? 'border-red-500 bg-red-50' : 'border-gray-300'} rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all`}
                                        />
                                        {errors.CEP && <p className="text-xs text-red-500 font-bold mt-1">{errors.CEP}</p>}
                                    </div>
                                    <div className="md:col-span-6">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Endereço</label>
                                        <input
                                            type="text"
                                            value={formData.Endereco || ''}
                                            onChange={(e) => handleInputChange('Endereco', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                    <div className="md:col-span-3">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Nº</label>
                                        <input
                                            type="text"
                                            value={formData.NumEnd || ''}
                                            onChange={(e) => handleInputChange('NumEnd', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>

                                    <div className="md:col-span-12">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Complemento</label>
                                        <input
                                            type="text"
                                            value={formData.Complemento || ''}
                                            onChange={(e) => handleInputChange('Complemento', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>

                                    <div className="md:col-span-12">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Bairro</label>
                                        <input
                                            type="text"
                                            value={formData.Bairro || ''}
                                            onChange={(e) => handleInputChange('Bairro', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>

                                    <div className="md:col-span-6">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Cidade</label>
                                        <input
                                            type="text"
                                            value={formData.Cidade || ''}
                                            onChange={(e) => handleInputChange('Cidade', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                    <div className="md:col-span-6">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Estado</label>
                                        <input
                                            type="text"
                                            value={formData.UF || ''}
                                            onChange={(e) => handleInputChange('UF', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Observations Section */}
                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-lg font-bold text-gray-800 mb-6 pb-2 border-b border-gray-50">Observações</h3>
                                <div className="w-full">
                                    <textarea
                                        rows={6}
                                        value={formData.Observacoes || ''}
                                        onChange={(e) => handleInputChange('Observacoes', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all resize-y"
                                    />
                                </div>
                            </div>
                        </div>
                    )}




                    {/* --- PLANO TERAPÊUTICO --- */}
                    {activeTab === 'plano' && (
                        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-gray-800">Plano Terapêutico</h3>
                                <button className="text-[#7B61FF] hover:text-[#6A51E6] underline font-medium text-sm">
                                    Gerar PDF
                                </button>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Objetivos do tratamento</label>
                                    <input
                                        type="text"
                                        value={formData.ObjetivosTratamento || ''}
                                        onChange={(e) => handleInputChange('ObjetivosTratamento', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Recursos terapêuticos</label>
                                    <input
                                        type="text"
                                        value={formData.AvaliaRecursosTerapia || ''}
                                        onChange={(e) => handleInputChange('AvaliaRecursosTerapia', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Condutas do tratamento</label>
                                    <input
                                        type="text"
                                        value={formData.AvaliaTratamento || ''}
                                        onChange={(e) => handleInputChange('AvaliaTratamento', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div className="pt-4">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                                    >
                                        {saving ? (
                                            <>
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                                Salvando...
                                            </>
                                        ) : (
                                            'Salvar alterações'
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- DIAGNÓSTICO --- */}
                    {activeTab === 'diagnostico' && (
                        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-gray-800">Diagnóstico</h3>
                                <button className="text-[#7B61FF] hover:text-[#6A51E6] underline font-medium text-sm">
                                    Gerar PDF
                                </button>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Clínico</label>
                                    <textarea
                                        rows={3}
                                        value={formData['DiagClínico'] || ''}
                                        onChange={(e) => handleInputChange('DiagClínico', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Fisioterapêutico</label>
                                    <textarea
                                        rows={3}
                                        value={formData['DiagFisioterapêutico'] || ''}
                                        onChange={(e) => handleInputChange('DiagFisioterapêutico', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Queixa Principal</label>
                                    <textarea
                                        rows={3}
                                        value={formData.QueixaPrincipal || ''}
                                        onChange={(e) => handleInputChange('QueixaPrincipal', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div className="pt-4">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                                    >
                                        {saving ? (
                                            <>
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                                Salvando...
                                            </>
                                        ) : (
                                            'Salvar alterações'
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}



                    {/* --- AVALIAÇÃO CLÍNICA --- */}
                    {activeTab === 'avaliacao' && (
                        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-gray-800">Avaliação Clínica</h3>
                                <button className="text-[#7B61FF] hover:text-[#6A51E6] underline font-medium text-sm">
                                    Gerar PDF
                                </button>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">História Clínica / Anamnese</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Dados relativos à doença"
                                        value={formData.AvaliaHistoriaClinica || ''}
                                        onChange={(e) => handleInputChange('AvaliaHistoriaClinica', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div className="border-t border-gray-200 pt-6">
                                    <label className="block text-sm font-bold text-gray-700 mb-4">Hábitos de Vida</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                        {[
                                            { id: 'AvaliaTabagista', label: 'Tabagismo' },
                                            { id: 'AvaliaSedentario', label: 'Sedentarismo' },
                                            { id: 'Consumobebidaalcoolica', label: 'Consumo de bebida alcoólica' },
                                            { id: 'AvaliaOutros', label: 'Outro(s)' },
                                        ].map((item) => (
                                            <div key={item.id} className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => handleInputChange(item.id, formData[item.id] === 'true' ? '' : 'true')}
                                                        className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${formData[item.id] === 'true' ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                                    >
                                                        <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-200 ease-in-out ${formData[item.id] === 'true' ? 'translate-x-6' : 'translate-x-0'}`} />
                                                    </button>
                                                    <span className="text-gray-700 text-sm">{item.label}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {formData.AvaliaOutros === 'true' && (
                                        <div className="mt-4">
                                            <input
                                                type="text"
                                                placeholder="Descreva outro(s) hábito(s)..."
                                                value={formData.Avaliahabitosdevidaoutros || ''}
                                                onChange={(e) => handleInputChange('Avaliahabitosdevidaoutros', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">História da Doença Atual</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Duração, intensidade dos sintomas, evolução, fatores de alívio, etc..."
                                        value={formData.AvaliaHistoriaDoencaAtual || ''}
                                        onChange={(e) => handleInputChange('AvaliaHistoriaDoencaAtual', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">História da Doença Pregressa</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Informações clínicas do paciente."
                                        value={formData.AvaliaHistoriaDoencaPregressa || ''}
                                        onChange={(e) => handleInputChange('AvaliaHistoriaDoencaPregressa', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Antecedentes Pessoais</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Histórico do estado de saúde passado do paciente."
                                        value={formData.AntecedentesPessoais || ''}
                                        onChange={(e) => handleInputChange('AntecedentesPessoais', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Antecedentes Familiares</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Histórico de doenças ou condições que tenham afetado os parentes por consanguinidade do paciente."
                                        value={formData.AntecedentesFamiliares || ''}
                                        onChange={(e) => handleInputChange('AntecedentesFamiliares', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Tratamentos Realizados</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Histórico dos tratamentos já realizados pelo paciente."
                                        value={formData.AvaliaTratamentosRealizados || ''}
                                        onChange={(e) => handleInputChange('AvaliaTratamentosRealizados', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>

                                <div className="pt-4">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                                    >
                                        {saving ? (
                                            <>
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                                Salvando...
                                            </>
                                        ) : (
                                            'Salvar alterações'
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}



                    {/* --- EXAME CLÍNICO / FÍSICO --- */}
                    {activeTab === 'exame' && (
                        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-gray-800">Exame Clínico / Físico</h3>
                                <button className="text-[#7B61FF] hover:text-[#6A51E6] underline font-medium text-sm">
                                    Gerar PDF
                                </button>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-8">

                                {/* Sinais Vitais */}
                                <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-4 border-b pb-2">Sinais Vitais</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-600">Pressão Arterial:</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={formData.pressaoArterial || ''}
                                                    onChange={(e) => handleInputChange('pressaoArterial', e.target.value)}
                                                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-center"
                                                />
                                                <span className="text-xs text-gray-400">mmHg</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-600">Freq Respiratória:</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={formData.RequenciaRespiratoria || ''}
                                                    onChange={(e) => handleInputChange('RequenciaRespiratoria', e.target.value)}
                                                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-center"
                                                />
                                                <span className="text-xs text-gray-400">irpm</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-600">Freq Cardíaca:</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={formData.FrequenciaCardiaca || ''}
                                                    onChange={(e) => handleInputChange('FrequenciaCardiaca', e.target.value)}
                                                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-center"
                                                />
                                                <span className="text-xs text-gray-400">bpm</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-600">Temperatura:</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={formData.AvaliaTemperatura || ''}
                                                    onChange={(e) => handleInputChange('AvaliaTemperatura', e.target.value)}
                                                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-center"
                                                />
                                                <span className="text-xs text-gray-400">°C</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Apresentação do Paciente */}
                                <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-4 border-b pb-2">Apresentação do Paciente</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                        {[
                                            { id: 'Deambulando', label: 'Deambulando' },
                                            { id: 'AvaliaInternado', label: 'Internado' },
                                            { id: 'DeambulandocomApoio', label: 'Deambulando com apoio / auxílio' },
                                            { id: 'AvaliaOrientado', label: 'Orientado' },
                                            { id: 'Cadeiraderodas', label: 'Cadeira de rodas' },
                                            { id: 'AvaliaRestritoaoleito', label: 'Restrito ao Leito' },
                                            { id: 'Claudicando', label: 'Claudicando' },
                                        ].map((item) => (
                                            <div key={item.id} className="flex items-center gap-3">
                                                <button
                                                    onClick={() => handleInputChange(item.id, formData[item.id] === 'true' || formData[item.id] === true ? '' : 'true')}
                                                    className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData[item.id] === 'true' || formData[item.id] === true ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                                >
                                                    <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData[item.id] === 'true' || formData[item.id] === true ? 'translate-x-6' : 'translate-x-0'}`} />
                                                </button>
                                                <span className="text-sm text-gray-700">{item.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Tipo de marcha */}
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Tipo de marcha</label>
                                    <input
                                        type="text"
                                        value={formData.AvaliaTipodeMarcha || ''}
                                        onChange={(e) => handleInputChange('AvaliaTipodeMarcha', e.target.value)}
                                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>

                                {/* Toggles Simples */}
                                <div className="space-y-6">
                                    {/* Exames Complementares */}
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Exames Complementares</label>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => handleInputChange('ExamesComplementaresbool', formData.ExamesComplementaresbool === 'true' || formData.ExamesComplementaresbool === true ? '' : 'true')}
                                                className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData.ExamesComplementaresbool === 'true' || formData.ExamesComplementaresbool === true ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                            >
                                                <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.ExamesComplementaresbool === 'true' || formData.ExamesComplementaresbool === true ? 'translate-x-6' : 'translate-x-0'}`} />
                                            </button>
                                            <span className="text-sm font-medium text-gray-600">{(formData.ExamesComplementaresbool === 'true' || formData.ExamesComplementaresbool === true) ? 'Sim' : 'Não'}</span>
                                        </div>
                                        {(formData.ExamesComplementaresbool === 'true' || formData.ExamesComplementaresbool === true) && (
                                            <div className="mt-3">
                                                <div className="flex flex-col gap-4">
                                                    <div className="flex gap-4 items-center">
                                                        <button
                                                            onClick={() => examFileInputRef.current?.click()}
                                                            className="flex items-center gap-2 px-4 py-2 bg-[#4C1D95] text-white rounded-lg hover:bg-[#3b1675] transition-colors"
                                                        >
                                                            <Paperclip size={18} />
                                                            <span className="text-sm font-bold">ANEXAR EXAME</span>
                                                        </button>
                                                        <input
                                                            type="file"
                                                            ref={examFileInputRef}
                                                            className="hidden"
                                                            onChange={handleExamUpload}
                                                            accept="image/*,application/pdf"
                                                        />
                                                    </div>

                                                    <div className="w-full">
                                                        <input
                                                            type="text"
                                                            placeholder="Quais Exames Complementares?"
                                                            value={formData.ExamesComplementares || ''}
                                                            onChange={(e) => handleInputChange('ExamesComplementares', e.target.value)}
                                                            className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg"
                                                        />
                                                    </div>

                                                    {/* List of uploaded exams */}
                                                    {(formData.meusExamesComplementares && formData.meusExamesComplementares.length > 0) && (
                                                        <div className="mt-2">
                                                            <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                                                Ver exames <span className="cursor-pointer"><Video size={14} className="text-gray-400" /></span>
                                                            </h5>
                                                            <div className="space-y-2">
                                                                {formData.meusExamesComplementares.map((exam: any, index: number) => (
                                                                    <div key={index} className="flex items-center justify-between border-b pb-2">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className="w-8 h-10 bg-gray-100 flex items-center justify-center rounded overflow-hidden">
                                                                                {exam.url.includes('.pdf') ? (
                                                                                    <FileText size={16} className="text-gray-500" />
                                                                                ) : (
                                                                                    <img src={exam.url} alt="Exam" className="w-full h-full object-cover" />
                                                                                )}
                                                                            </div>
                                                                            <span className="text-sm text-gray-600">{exam.date}</span>
                                                                        </div>
                                                                        <button
                                                                            onClick={() => handleRemoveExam(index)}
                                                                            className="p-1 hover:bg-gray-100 rounded-full text-red-400 transition-colors"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Medicamentos */}
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Usa Medicamentos?</label>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => handleInputChange('Medicamentosbool', formData.Medicamentosbool === 'true' || formData.Medicamentosbool === true ? '' : 'true')}
                                                className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData.Medicamentosbool === 'true' || formData.Medicamentosbool === true ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                            >
                                                <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.Medicamentosbool === 'true' || formData.Medicamentosbool === true ? 'translate-x-6' : 'translate-x-0'}`} />
                                            </button>
                                            <span className="text-sm font-medium text-gray-600">{(formData.Medicamentosbool === 'true' || formData.Medicamentosbool === true) ? 'Sim' : 'Não'}</span>
                                        </div>
                                        {(formData.Medicamentosbool === 'true' || formData.Medicamentosbool === true) && (
                                            <div className="mt-3">
                                                <input
                                                    type="text"
                                                    placeholder="Quais medicamentos?"
                                                    value={formData.AvaliaMedicamentos || ''}
                                                    onChange={(e) => handleInputChange('AvaliaMedicamentos', e.target.value)}
                                                    className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* Cirurgia */}
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Realizou Cirurgia?</label>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => handleInputChange('AvaliarealizouCirurgia', formData.AvaliarealizouCirurgia === 'true' || formData.AvaliarealizouCirurgia === true ? '' : 'true')}
                                                className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData.AvaliarealizouCirurgia === 'true' || formData.AvaliarealizouCirurgia === true ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                            >
                                                <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.AvaliarealizouCirurgia === 'true' || formData.AvaliarealizouCirurgia === true ? 'translate-x-6' : 'translate-x-0'}`} />
                                            </button>
                                            <span className="text-sm font-medium text-gray-600">{(formData.AvaliarealizouCirurgia === 'true' || formData.AvaliarealizouCirurgia === true) ? 'Sim' : 'Não'}</span>
                                        </div>
                                        {(formData.AvaliarealizouCirurgia === 'true' || formData.AvaliarealizouCirurgia === true) && (
                                            <div className="mt-3">
                                                <input
                                                    type="text"
                                                    placeholder="Quais cirurgias?"
                                                    value={formData.Cirurgias || ''}
                                                    onChange={(e) => handleInputChange('Cirurgias', e.target.value)}
                                                    className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Inspeção / Palpação */}
                                <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-4 border-b pb-2">Inspeção / Palpação</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                        {[
                                            { id: 'AvaliaInspecaoNormal', label: 'Normal' },
                                            { id: 'AvaliaInspecaoEritemas', label: 'Eritemas' },
                                            { id: 'AvaliaInspecaoEdema', label: 'Edema' },
                                            { id: 'AvaliaInspecaoOutros', label: 'Outros' },
                                            { id: 'AvaliaInspecaoCicatrizacao', label: 'Cicatrização incompleta' },
                                        ].map((item) => (
                                            <div key={item.id} className="flex items-center gap-3">
                                                <button
                                                    onClick={() => handleInputChange(item.id, formData[item.id] === 'true' || formData[item.id] === true ? '' : 'true')}
                                                    className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData[item.id] === 'true' || formData[item.id] === true ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                                                >
                                                    <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData[item.id] === 'true' || formData[item.id] === true ? 'translate-x-6' : 'translate-x-0'}`} />
                                                </button>
                                                <span className="text-sm text-gray-700">{item.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Semiologia */}
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Semiologia</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Sinais e Sintomas da Patologia"
                                        value={formData.AvaliaSemiologia || ''}
                                        onChange={(e) => handleInputChange('AvaliaSemiologia', e.target.value)}
                                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] resize-none"
                                    />
                                </div>

                                {/* Escala EVA */}
                                <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-4">Avaliação da Intensidade da Dor</h4>
                                    <select
                                        value={formData.EscalaDor || ''}
                                        onChange={(e) => handleInputChange('EscalaDor', e.target.value)}
                                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 mb-6 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                                    >
                                        <option value="">Selecione um nível</option>
                                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                                            <option key={n} value={n}>{n} - {n === 0 ? 'Sem Dor' : n <= 3 ? 'Leve' : n <= 7 ? 'Moderada' : 'Intensa'}</option>
                                        ))}
                                    </select>

                                    {/* CSS ONLY EVA SCALE REPRESENTATION */}
                                    <div className="relative w-full h-16 rounded-lg overflow-hidden flex items-end pb-1 px-1 bg-gray-50 border border-gray-200">
                                        <div className="absolute inset-0 opacity-80" style={{ background: 'linear-gradient(to right, #4ade80, #facc15, #f87171, #991b1b)' }}></div>
                                        <div className="relative z-10 w-full flex justify-between px-2 text-white font-bold drop-shadow-md text-sm">
                                            <span>0 (Leve)</span>
                                            <span>5 (Moderada)</span>
                                            <span>10 (Intensa)</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                                    >
                                        {saving ? (
                                            <>
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                                Salvando...
                                            </>
                                        ) : (
                                            'Salvar alterações'
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- TESTES ESPECÍFICOS --- */}
                    {activeTab === 'testes' && (
                        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
                            {!selectedTest && !showResults ? (
                                <>
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-xl font-bold text-gray-800">Testes especificos</h3>
                                        <button
                                            onClick={() => setShowTestSelectionModal(true)}
                                            className="px-6 py-2 rounded-lg font-bold text-white shadow-md hover:brightness-110 transition-all flex items-center gap-2"
                                            style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                                        >
                                            + Adicionar Teste Específico
                                        </button>
                                    </div>

                                    <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                                        {SPECIFIC_TESTS_LIST.map((test, index) => (
                                            <div
                                                key={index}
                                                onClick={() => {
                                                    if (test === 'Goniometria') {
                                                        // Open the modal
                                                        setShowGoniometryModal(true);
                                                    } else if (test === 'Perimetria') {
                                                        setShowPerimetryModal(true);
                                                    } else if (test === 'Força Muscular') {
                                                        setShowMuscleStrengthModal(true);
                                                    } else if (test === 'Reflexos Tendinosos') {
                                                        setShowReflexesModal(true);
                                                    } else if (test === 'Testes Funcionais para a Região Cervical') {
                                                        setShowCervicalTestsModal(true);
                                                    } else if (test === 'Testes Funcionais para o Membro Superior') {
                                                        setShowUpperLimbTestsModal(true);
                                                    } else if (test === 'Testes Funcionais para a Coluna Lombar') {
                                                        setShowLumbarTestsModal(true);
                                                    } else if (test === 'Testes Funcionais para o Membro Inferior') {
                                                        setShowLowerLimbTestsModal(true);
                                                    } else if (test === 'Avaliação Postural') {
                                                        setShowPosturalAssessmentModal(true);
                                                    } else if (test === 'Avaliação Respiratória') {
                                                        setShowRespiratoryAssessmentModal(true);
                                                    } else if (test === 'Testes de Coordenação e Equilibrio') {
                                                        setShowCoordinationBalanceModal(true);
                                                    } else if (test === 'Inventário de Dor') {
                                                        setShowPainInventoryModal(true);
                                                    } else if (test === 'Escala de Berg') {
                                                        setShowBergScaleModal(true);
                                                    } else if (test === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)') {
                                                        setShowPhysiotherapyAssessmentModal(true);
                                                    } else if (test === 'Avaliação Personalizada') {
                                                        setActiveTab('personalizada');
                                                    } else if (test === 'Ficha de avaliação da medicina tradicional chinesa') {
                                                        setShowChineseAssessmentModal(true);
                                                    } else if (test === 'Ficha de avaliação Dermatofuncional') {
                                                        setShowDermatofunctionalAssessmentModal(true);
                                                    } else {
                                                        // No action for others yet or show message
                                                    }
                                                }}
                                                className={`px-6 py-4 transition-colors border-b border-gray-100 last:border-0 flex justify-between items-center group ${test === 'Goniometria' || test === 'Perimetria' || test === 'Força Muscular' || test === 'Reflexos Tendinosos' || test === 'Testes Funcionais para a Região Cervical' || test === 'Testes Funcionais para o Membro Superior' || test === 'Testes Funcionais para a Coluna Lombar' || test === 'Testes Funcionais para o Membro Inferior' || test === 'Avaliação Postural' || test === 'Avaliação Respiratória' || test === 'Testes de Coordenação e Equilibrio' || test === 'Inventário de Dor' || test === 'Escala de Berg' || test === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)' ? 'cursor-pointer hover:bg-gray-50' : 'cursor-default'}`}
                                            >
                                                <span className="text-gray-700 font-medium group-hover:text-gray-900">{test}</span>
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${(test === 'Goniometria' && goniometryCount > 0) ||
                                                    (test === 'Perimetria' && perimetryCount > 0) ||
                                                    (test === 'Força Muscular' && muscleStrengthCount > 0) ||
                                                    (test === 'Reflexos Tendinosos' && reflexesCount > 0) ||
                                                    (test === 'Testes Funcionais para a Região Cervical' && cervicalTestsCount > 0) ||
                                                    (test === 'Testes Funcionais para o Membro Superior' && upperLimbTestsCount > 0) ||
                                                    (test === 'Testes Funcionais para a Coluna Lombar' && lumbarTestsCount > 0) ||
                                                    (test === 'Testes Funcionais para o Membro Inferior' && lowerLimbTestsCount > 0) ||
                                                    (test === 'Avaliação Postural' && posturalAssessmentCount > 0) ||
                                                    (test === 'Avaliação Respiratória' && respiratoryAssessmentCount > 0) ||
                                                    (test === 'Testes de Coordenação e Equilibrio' && coordinationBalanceCount > 0) ||
                                                    (test === 'Inventário de Dor' && painInventoryCount > 0) ||
                                                    (test === 'Escala de Berg' && bergScaleCount > 0) ||
                                                    (test === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)' && physiotherapyAssessmentCount > 0) ||
                                                    (test === 'Avaliação Personalizada' && customAssessmentCount > 0) ||
                                                    (test === 'Ficha de avaliação da medicina tradicional chinesa' && chineseAssessmentCount > 0) ||
                                                    (test === 'Ficha de avaliação Dermatofuncional' && dermatofunctionalAssessmentCount > 0)
                                                    ? 'bg-purple-100 text-purple-600'
                                                    : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                    {test === 'Goniometria' ? goniometryCount :
                                                        test === 'Perimetria' ? perimetryCount :
                                                            test === 'Força Muscular' ? muscleStrengthCount :
                                                                test === 'Reflexos Tendinosos' ? reflexesCount :
                                                                    test === 'Testes Funcionais para a Região Cervical' ? cervicalTestsCount :
                                                                        test === 'Testes Funcionais para o Membro Superior' ? upperLimbTestsCount :
                                                                            test === 'Testes Funcionais para a Coluna Lombar' ? lumbarTestsCount :
                                                                                test === 'Testes Funcionais para o Membro Inferior' ? lowerLimbTestsCount :
                                                                                    test === 'Avaliação Postural' ? posturalAssessmentCount :
                                                                                        test === 'Avaliação Respiratória' ? respiratoryAssessmentCount :
                                                                                            test === 'Testes de Coordenação e Equilibrio' ? coordinationBalanceCount :
                                                                                                test === 'Inventário de Dor' ? painInventoryCount :
                                                                                                    test === 'Escala de Berg' ? bergScaleCount :
                                                                                                        test === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)' ? physiotherapyAssessmentCount :
                                                                                                            test === 'Avaliação Personalizada' ? customAssessmentCount :
                                                                                                                test === 'Ficha de avaliação da medicina tradicional chinesa' ? chineseAssessmentCount :
                                                                                                                    test === 'Ficha de avaliação Dermatofuncional' ? dermatofunctionalAssessmentCount : '0'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : selectedTest ? (
                                selectedTest === 'Goniometria' ? (
                                    <GoniometryForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('Goniometria').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('Goniometria')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setGoniometryCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Goniometria salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar goniometria.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Perimetria' ? (
                                    <PerimetryForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('Perimetria').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('Perimetria')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setPerimetryCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Perimetria salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar perimetria.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Força Muscular' ? (
                                    <MuscleStrengthForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('ForcaMuscular').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('ForcaMuscular')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setMuscleStrengthCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Força Muscular salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar força muscular.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Reflexos Tendinosos' ? (
                                    <ReflexesForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('ReflexosTendinosos').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('ReflexosTendinosos')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setReflexesCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Reflexos salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar reflexos.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Testes Funcionais para a Região Cervical' ? (
                                    <CervicalTestsForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('TestesCervical').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('TestesCervical')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setCervicalTestsCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação Cervical salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar testes cervicais.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Testes Funcionais para o Membro Superior' ? (
                                    <UpperLimbTestsForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('TestesMembrosSuperiores').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('TestesMembrosSuperiores')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setUpperLimbTestsCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Membros Superiores salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar testes de membros superiores.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Testes Funcionais para a Coluna Lombar' ? (
                                    <LumbarTestsForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('TestesColunaLombar').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('TestesColunaLombar')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setLumbarTestsCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Coluna Lombar salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar testes de coluna lombar.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Testes Funcionais para o Membro Inferior' ? (
                                    <LowerLimbTestsForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('TestesMembrosInferiores').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('TestesMembrosInferiores')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setLowerLimbTestsCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação de Membros Inferiores salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar testes de membros inferiores.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Avaliação Postural' ? (
                                    <PosturalAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('AvaliacaoPostural').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('AvaliacaoPostural')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setPosturalAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação Postural salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação postural.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Avaliação Respiratória' ? (
                                    <RespiratoryAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('AvaliacaoRespiratoria').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('AvaliacaoRespiratoria')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setRespiratoryAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação Respiratória salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação respiratória.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Testes de Coordenação e Equilibrio' ? (
                                    <CoordinationBalanceForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('TesteCoordenacaoEquilibrio').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('TesteCoordenacaoEquilibrio')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setCoordinationBalanceCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Inventário de Dor' ? (
                                    <PainInventoryForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('InventarioDor').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('InventarioDor')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setPainInventoryCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Escala de Berg' ? (
                                    <BergScaleForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('EscalaBerg').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('EscalaBerg')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setBergScaleCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)' ? (
                                    <PhysiotherapyAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('AvaliacaoFisioterapeutica').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('AvaliacaoFisioterapeutica')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setPhysiotherapyAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Avaliação Personalizada' ? (
                                    <CustomAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('AvaliacoesPersonalizadas').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('AvaliacoesPersonalizadas')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setCustomAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Avaliação salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar avaliação.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Ficha de avaliação da medicina tradicional chinesa' ? (
                                    <ChineseAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('FichaMTC').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('FichaMTC')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setChineseAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Ficha salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar ficha.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : selectedTest === 'Ficha de avaliação Dermatofuncional' ? (
                                    <DermatofunctionalAssessmentForm
                                        onBack={() => setSelectedTest(null)}
                                        onSave={async (data) => {
                                            try {
                                                const payload = {
                                                    IDPACINETE: patientId,
                                                    ...data
                                                };
                                                const { error } = await supabase.from('FichaDermatofuncional').insert(payload);
                                                if (error) throw error;

                                                // Refresh count
                                                const { count } = await supabase
                                                    .from('FichaDermatofuncional')
                                                    .select('*', { count: 'exact', head: true })
                                                    .eq('IDPACINETE', patientId);
                                                setDermatofunctionalAssessmentCount(count || 0);

                                                setSelectedTest(null);
                                                alert('Ficha salva com sucesso!');
                                            } catch (err) {
                                                console.error(err);
                                                alert('Erro ao salvar ficha.');
                                            }
                                        }}
                                        patientName={formData.Nome || ''}
                                        color={clinicData?.CorPrimaria || '#560bad'}
                                    />
                                ) : (
                                    <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg">
                                        Em desenvolvimento: {selectedTest}
                                    </div>
                                )
                            ) : null}

                            {/* Goniometry Modal */}
                            {showGoniometryModal && (
                                <GoniometryModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowGoniometryModal(false);
                                        // Refresh count when closed
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('Goniometria')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setGoniometryCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Perimetry Modal */}
                            {showPerimetryModal && (
                                <PerimetryModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowPerimetryModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('Perimetria')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setPerimetryCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Muscle Strength Modal */}
                            {showMuscleStrengthModal && (
                                <MuscleStrengthModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowMuscleStrengthModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('ForcaMuscular')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setMuscleStrengthCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Reflexes Modal */}
                            {showReflexesModal && (
                                <ReflexesModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowReflexesModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('ReflexosTendinosos')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setReflexesCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Cervical Tests Modal */}
                            {showCervicalTestsModal && (
                                <CervicalTestsModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowCervicalTestsModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('TestesCervical')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setCervicalTestsCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Upper Limb Tests Modal */}
                            {showUpperLimbTestsModal && (
                                <UpperLimbTestsModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowUpperLimbTestsModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('TestesMembrosSuperiores')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setUpperLimbTestsCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Lumbar Tests Modal */}
                            {showLumbarTestsModal && (
                                <LumbarTestsModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowLumbarTestsModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('TestesColunaLombar')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setLumbarTestsCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Lower Limb Tests Modal */}
                            {showLowerLimbTestsModal && (
                                <LowerLimbTestsModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowLowerLimbTestsModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('TestesMembrosInferiores')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setLowerLimbTestsCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Postural Assessment Modal */}
                            {showPosturalAssessmentModal && (
                                <PosturalAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowPosturalAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('AvaliacaoPostural')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setPosturalAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Respiratory Assessment Modal */}
                            {showRespiratoryAssessmentModal && (
                                <RespiratoryAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowRespiratoryAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('AvaliacaoRespiratoria')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setRespiratoryAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Coordination Balance Modal */}
                            {showCoordinationBalanceModal && (
                                <CoordinationBalanceModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowCoordinationBalanceModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('TesteCoordenacaoEquilibrio')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setCoordinationBalanceCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Pain Inventory Modal */}
                            {showPainInventoryModal && (
                                <PainInventoryModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowPainInventoryModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('InventarioDor')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setPainInventoryCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Berg Scale Modal */}
                            {showBergScaleModal && (
                                <BergScaleModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowBergScaleModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('EscalaBerg')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setBergScaleCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Physiotherapy Assessment Modal */}
                            {showPhysiotherapyAssessmentModal && (
                                <PhysiotherapyAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowPhysiotherapyAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('AvaliacaoFisioterapeutica')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setPhysiotherapyAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Custom Assessment Modal */}
                            {showCustomAssessmentModal && (
                                <CustomAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowCustomAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('AvaliacoesPersonalizadas')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setCustomAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Chinese Assessment Modal */}
                            {showChineseAssessmentModal && (
                                <ChineseAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowChineseAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('FichaMTC')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setChineseAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}

                            {/* Dermatofunctional Assessment Modal */}
                            {showDermatofunctionalAssessmentModal && (
                                <DermatofunctionalAssessmentModal
                                    patientId={patientId || ''}
                                    patientName={formData.Nome || 'Paciente'}
                                    onClose={() => {
                                        setShowDermatofunctionalAssessmentModal(false);
                                        const fetchCount = async () => {
                                            if (!patientId) return;
                                            const { count } = await supabase
                                                .from('FichaDermatofuncional')
                                                .select('*', { count: 'exact', head: true })
                                                .eq('IDPACINETE', patientId);
                                            setDermatofunctionalAssessmentCount(count || 0);
                                        };
                                        fetchCount();
                                    }}
                                    color={clinicData?.CorPrimaria || '#560bad'}
                                />
                            )}
                        </div>
                    )}

                    {/* --- MODAL DE SELEÇÃO DE TESTE --- */}
                    {showTestSelectionModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp">
                                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                                    <h3 className="font-bold text-gray-800">Testes Especificos</h3>
                                    <button
                                        onClick={() => setShowTestSelectionModal(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        ✕
                                    </button>
                                </div>
                                <div className="p-2 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                    {SPECIFIC_TESTS_LIST.map((test, index) => (
                                        <button
                                            key={index}
                                            onClick={() => {
                                                setShowTestSelectionModal(false);
                                                if (test === 'Goniometria') {
                                                    setSelectedTest('Goniometria');
                                                } else if (test === 'Perimetria') {
                                                    setSelectedTest('Perimetria');
                                                } else if (test === 'Força Muscular') {
                                                    setSelectedTest('Força Muscular');
                                                } else if (test === 'Reflexos Tendinosos') {
                                                    setSelectedTest('Reflexos Tendinosos');
                                                } else if (test === 'Testes Funcionais para a Região Cervical') {
                                                    setSelectedTest('Testes Funcionais para a Região Cervical');
                                                } else if (test === 'Testes Funcionais para o Membro Superior') {
                                                    setSelectedTest('Testes Funcionais para o Membro Superior');
                                                } else if (test === 'Testes Funcionais para a Coluna Lombar') {
                                                    setSelectedTest('Testes Funcionais para a Coluna Lombar');
                                                } else if (test === 'Testes Funcionais para o Membro Inferior') {
                                                    setSelectedTest('Testes Funcionais para o Membro Inferior');
                                                } else if (test === 'Avaliação Postural') {
                                                    setSelectedTest('Avaliação Postural');
                                                } else if (test === 'Avaliação Respiratória') {
                                                    setSelectedTest('Avaliação Respiratória');
                                                } else if (test === 'Testes de Coordenação e Equilibrio') {
                                                    setSelectedTest('Testes de Coordenação e Equilibrio');
                                                } else if (test === 'Inventário de Dor') {
                                                    setSelectedTest('Inventário de Dor');
                                                } else if (test === 'Escala de Berg') {
                                                    setSelectedTest('Escala de Berg');
                                                } else if (test === 'Avaliação Fisioterapêutica (Dr. Plínio Magalhães)') {
                                                    setSelectedTest('Avaliação Fisioterapêutica (Dr. Plínio Magalhães)');
                                                } else if (test === 'Avaliação Personalizada') {
                                                    setActiveTab('personalizada');
                                                } else if (test === 'Ficha de avaliação da medicina tradicional chinesa') {
                                                    setSelectedTest('Ficha de avaliação da medicina tradicional chinesa');
                                                } else if (test === 'Ficha de avaliação Dermatofuncional') {
                                                    setSelectedTest('Ficha de avaliação Dermatofuncional');
                                                } else {
                                                    alert(`O formulário de ${test} será implementado em breve.`);
                                                }
                                            }}
                                            className="w-full text-left px-4 py-3 hover:bg-gray-50 rounded-lg text-gray-600 font-medium transition-colors border-b border-gray-50 last:border-0"
                                        >
                                            {test}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- EVOLUÇÃO --- */}
                    {activeTab === 'evolucao' && (
                        <EvolutionTab
                            patientId={patientId || ''}
                            patientName={formData.Nome || 'Paciente'}
                            color={clinicData?.CorPrimaria || '#560bad'}
                        />
                    )}

                    {/* --- DOCUMENTOS --- */}
                    {activeTab === 'documentos' && (
                        <DocumentsTab
                            patientId={patientId || ''}
                            patientName={formData.Nome || 'Paciente'}
                            color={clinicData?.CorPrimaria || '#560bad'}
                        />
                    )}

                    {/* --- TELECONSULTA --- */}
                    {activeTab === 'teleconsulta' && (
                        <TeleconsultationTab
                            patientId={patientId || ''}
                            patientName={formData.Nome || 'Paciente'}
                        />
                    )}

                    {/* --- AVALIAÇÃO PERSONALIZADA --- */}
                    {activeTab === 'personalizada' && (
                        <PatientCustomEvaluations
                            patientId={patientId || ''}
                            patientName={formData.Nome || ''}
                        />
                    )}

                    {/* --- RELATÓRIO FINANCEIRO --- */}
                    {activeTab === 'financeiro' && (
                        <PatientFinancial
                            patientId={patientId || ''}
                            patientName={formData.Nome || 'Paciente'}
                            patientPhone={formData.Celular || ''}
                            color={clinicData?.CorPrimaria || '#560bad'}
                        />
                    )}

                    {/* --- AGENDAMENTO --- */}
                    {activeTab === 'agendamento' && (
                        <PatientAppointments
                            patientId={patientId || ''}
                            patientName={formData.Nome || 'Paciente'}
                            patientPhone={formData.Celular || ''}
                            color={clinicData?.CorPrimaria || '#560bad'}
                        />
                    )}

                    {/* --- Other tabs placeholders --- */}
                    {!['dados', 'plano', 'diagnostico', 'avaliacao', 'exame', 'testes', 'anamnese', 'documentos', 'evolucao', 'teleconsulta', 'personalizada', 'financeiro', 'agendamento'].includes(activeTab) && (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-50">
                            <Clipboard size={64} className="mb-4" />
                            <h3 className="text-xl font-bold">Módulo {MENU_ITEMS.find(i => i.id === activeTab)?.label}</h3>
                            <p>Em desenvolvimento...</p>
                        </div>
                    )}
                </div>
            </main >
            {/* --- Birthday Modal --- */}
            <BirthdayConfirmationModal
                isOpen={showBirthdayModal}
                onClose={handleBirthdayCancel}
                onConfirm={handleBirthdayConfirm}
                patientName={birthdayCheckData?.name || ''}
                loading={loading}
            />
        </div >
    );
};

const SectionCard = ({ title, children }: any) => (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
        <h3 className="text-gray-800 font-bold mb-4 border-b border-gray-100 pb-2">{title}</h3>
        {children}
    </div>
);
