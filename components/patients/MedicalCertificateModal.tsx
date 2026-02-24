import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { X, Printer } from 'lucide-react';

interface MedicalCertificateModalProps {
    patientId?: string;
    patientName: string;
    onClose: () => void;
    color: string;
    documentType?: string;
}

export const MedicalCertificateModal: React.FC<MedicalCertificateModalProps> = ({ patientId, patientName, onClose, color, documentType = 'Atestado' }) => {
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [professional, setProfessional] = useState<any>(null);
    const [clinic, setClinic] = useState<any>(null);
    const [formData, setFormData] = useState({
        dataAtendimento: new Date().toISOString().split('T')[0],
        horaInicio: new Date().toTimeString().slice(0, 5),
        horaTermino: new Date().toTimeString().slice(0, 5),
        diasAfastamento: '0',
        cpfCnpj: '',
        motivo: '',
        incluirAssinatura: true
    });

    const isDeclaration = documentType === 'Declaração de Comparecimento';
    const title = isDeclaration ? 'DECLARAÇÃO DE COMPARECIMENTO' : 'ATESTADO';
    const buttonText = isDeclaration ? 'Gerar Declaração' : 'Gerar Atestado';

    useEffect(() => {
        fetchProfessionalData();
    }, []);

    const fetchProfessionalData = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Fetch Pro Data
            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .single();

            if (userError) throw userError;
            setProfessional(userData);

            // Fetch Clinic Data (for Logo)
            const { data: clinicData, error: clinicError } = await supabase.rpc('get_clinic_for_user', {
                target_user_id: user.id
            });

            if (clinicError) console.error(clinicError);
            if (clinicData) setClinic(clinicData);

        } catch (error) {
            console.error('Error fetching data:', error);
        }
    };

    const handleGenerate = async () => {
        if (!patientId || !professional) return;
        setGenerating(true);

        try {
            // 1. Save to Database
            const { error } = await supabase.from('Documentos').insert({
                IDPACINETE: patientId,
                tipo: documentType,
                conteudo: formData,
                profissional_nome: professional.nome,
                user_id: professional.id
            });

            if (error) throw error;

            // 2. Generate PDF (Print Window)
            printCertificate();

            onClose();
        } catch (error) {
            console.error('Error generating certificate:', error);
            alert('Erro ao gerar documento.');
        } finally {
            setGenerating(false);
        }
    };

    const printCertificate = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert('Por favor, permita popups para gerar o PDF.');
            return;
        }

        const formatDate = (dateString: string) => {
            const [year, month, day] = dateString.split('-');
            return `${day}/${month}/${year}`;
        };

        const today = new Date().toLocaleDateString('pt-BR');
        const dateAtend = formatDate(formData.dataAtendimento);

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>${title} - ${patientName}</title>
                <style>
                    body { font-family: 'Arial', sans-serif; padding: 40px; color: #333; line-height: 1.6; }
                    .container { max-width: 800px; margin: 0 auto; }
                    
                    /* Header */
                    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 60px; }
                    .logo-container { width: 150px; }
                    .logo { max-width: 100%; max-height: 80px; object-fit: contain; }
                    
                    .doctor-info { flex: 1; text-align: center; padding: 0 20px; }
                    .doctor-name { font-size: 22px; font-weight: bold; margin: 0; color: #000; }
                    .crefito { font-size: 14px; font-weight: bold; margin-top: 5px; color: #555; }
                    
                    .contacts { width: 150px; text-align: right; font-size: 12px; color: #666; }
                    .contact-item { display: flex; align-items: center; justify-content: flex-end; gap: 5px; margin-bottom: 4px; }
                    
                    /* Title */
                    .doc-title { text-align: center; font-size: 24px; font-weight: bold; margin-bottom: 50px; text-transform: uppercase; letter-spacing: 1px; }
                    
                    /* Content */
                    .content { font-size: 16px; text-align: justify; margin-bottom: 40px; line-height: 1.8; }
                    .highlight { font-weight: bold; }
                    
                    .observation { margin-bottom: 60px; }
                    .obs-title { font-weight: bold; margin-bottom: 5px; }
                    
                    /* Date and Location */
                    .location-date { margin-bottom: 80px; }
                    
                    /* Signature */
                    .signature-block { width: 300px; border-top: 1px solid #000; padding-top: 10px; margin-top: 20px; }
                    .signature-img { height: 80px; display: block; margin-bottom: -20px; mix-blend-mode: multiply; }
                    .signer-name { font-size: 14px; font-weight: bold; }
                    .signer-role { font-size: 12px; color: #555; }
                    .signer-crefito { font-size: 12px; font-weight: bold; margin-top: 2px; }

                    @media print {
                        @page { margin: 2cm; }
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <div class="logo-container">
                            ${clinic?.LogoLight ? `<img src="${clinic.LogoLight}" class="logo" alt="Logo" />` : ''}
                        </div>
                        <div class="doctor-info">
                            <h1 class="doctor-name">Dr(a) ${professional.nome || ''}</h1>
                            <p class="crefito">${professional.council_number || ''}</p>
                        </div>
                        <div class="contacts">
                            ${professional.whatsapp ? `<div class="contact-item"><span>📱</span> ${professional.whatsapp}</div>` : ''}
                            ${professional.email ? `<div class="contact-item"><span>📧</span> ${professional.email}</div>` : ''}
                        </div>
                    </div>

                    <h2 class="doc-title">${title}</h2>

                    <div class="content">
                        <p>
                            ${isDeclaration ? 'Declaro' : 'Atesto'} para os devidos fins que O(A) SR(A) 
                            <span class="highlight">${patientName}</span>, 
                            ${formData.cpfCnpj ? `CPF <span class="highlight">${formData.cpfCnpj}</span>,` : ''}
                            esteve sob tratamento fisioterapêutico sob meus cuidados profissionais no período das 
                            <span class="highlight">${formData.horaInicio}</span> às <span class="highlight">${formData.horaTermino}</span> 
                            horas do dia <span class="highlight">${dateAtend}</span>${formData.diasAfastamento && formData.diasAfastamento !== '0' ? `, necessitando o(a) mesmo(a) de <span class="highlight">${formData.diasAfastamento} dia(s)</span> de repouso` : '.'}
                        </p>
                    </div>

                    ${formData.motivo ? `
                    <div class="observation">
                        <div class="obs-title">Motivo/ Observação</div>
                        <p>${formData.motivo}</p>
                    </div>
                    ` : ''}

                    <div class="location-date">
                        ${professional.cidade ? `${professional.cidade} - ${professional.estado || ''},` : ''} ${today}
                    </div>

                    <div class="signature-block">
                        ${formData.incluirAssinatura && professional.signature_url ? `
                            <img src="${professional.signature_url}" class="signature-img" />
                        ` : '<div style="height: 60px;"></div>'}
                        <div class="signer-name">Dr(a). ${professional.nome}</div>
                        <div class="signer-role">Fisioterapeuta</div>
                        <div class="signer-crefito">${professional.council_number || ''}</div>
                    </div>
                </div>
                <script>
                    window.onload = function() { window.print(); }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp">
                <div className="flex justify-between items-center p-4 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-800">{buttonText}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    {/* Patient Name (Readonly) */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                        <div className="w-full px-4 py-2 bg-gray-100 border border-gray-200 rounded-lg text-gray-600 flex justify-between items-center">
                            {patientName}
                            <div className="bg-green-100 text-green-700 p-1 rounded-full"><span className="sr-only">User</span>👤</div>
                        </div>
                    </div>

                    {/* Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Data de Atendimento</label>
                        <input
                            type="date"
                            value={formData.dataAtendimento}
                            onChange={(e) => setFormData({ ...formData, dataAtendimento: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    {/* Times */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Horário de início</label>
                            <input
                                type="time"
                                value={formData.horaInicio}
                                onChange={(e) => setFormData({ ...formData, horaInicio: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Horário de Término</label>
                            <input
                                type="time"
                                value={formData.horaTermino}
                                onChange={(e) => setFormData({ ...formData, horaTermino: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Days Off */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dias de afastamento</label>
                        <input
                            type="number"
                            placeholder="Dias de afastamento"
                            value={formData.diasAfastamento}
                            onChange={(e) => setFormData({ ...formData, diasAfastamento: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    {/* CPF */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Incluir CPF ou CNPJ</label>
                        <input
                            type="text"
                            placeholder="CPF ou CNPJ (Opcional)"
                            value={formData.cpfCnpj}
                            onChange={(e) => setFormData({ ...formData, cpfCnpj: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    {/* Reason/Obs */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Motivo/ Observação</label>
                        <textarea
                            rows={3}
                            value={formData.motivo}
                            onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none resize-none"
                        />
                    </div>

                    {/* Signature Toggle */}
                    <div className="flex items-center gap-3 pt-2">
                        <button
                            onClick={() => setFormData({ ...formData, incluirAssinatura: !formData.incluirAssinatura })}
                            className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${formData.incluirAssinatura ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                            <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.incluirAssinatura ? 'translate-x-6' : 'translate-x-0'}`} />
                        </button>
                        <span className="text-sm text-gray-700">Incluir assinatura digital no documento</span>
                    </div>

                    {/* Warning if no signature available but requested */}
                    {formData.incluirAssinatura && !professional?.signature_url && (
                        <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                            Atenção: Você ainda não configurou uma assinatura digital no seu perfil.
                        </p>
                    )}
                </div>

                <div className="p-4 border-t border-gray-100 bg-gray-50">
                    <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="w-full py-3 rounded-lg text-white font-bold text-center shadow-lg hover:brightness-110 transition-all flex justify-center items-center gap-2"
                        style={{ backgroundColor: color || '#7B61FF' }}
                    >
                        {generating ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <Printer size={20} />
                                {buttonText}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
