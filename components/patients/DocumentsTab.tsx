import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { FileText, Printer, Trash2, Plus } from 'lucide-react';
import { MedicalCertificateModal } from './MedicalCertificateModal';

interface DocumentsTabProps {
    patientId: string;
    patientName: string;
    color: string;
}

export const DocumentsTab: React.FC<DocumentsTabProps> = ({ patientId, patientName, color }) => {
    const [selectedType, setSelectedType] = useState<string>('Declaração de Comparecimento');
    const [documents, setDocuments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showCertificateModal, setShowCertificateModal] = useState(false);

    useEffect(() => {
        if (patientId) {
            fetchDocuments();
        }
    }, [patientId]);

    const fetchDocuments = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('Documentos')
                .select('*')
                .eq('IDPACINETE', patientId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setDocuments(data || []);
        } catch (error) {
            console.error('Error fetching documents:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este documento?')) return;
        try {
            const { error } = await supabase.from('Documentos').delete().eq('id', id);
            if (error) throw error;
            fetchDocuments();
        } catch (error) {
            console.error('Error deleting document:', error);
            alert('Erro ao excluir documento.');
        }
    };

    const handleCreateDocument = () => {
        if (selectedType === 'Atestados' || selectedType === 'Declaração de Comparecimento') {
            setShowCertificateModal(true);
        } else {
            alert('Tipo de documento em desenvolvimento');
        }
    };

    return (
        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Documentos</h3>

                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Escolha um tipo de documento
                    </label>
                    <div className="flex gap-4">
                        <select
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value)}
                            className="flex-1 px-4 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        >
                            <option value="Declaração de Comparecimento">Declaração de Comparecimento</option>
                            <option value="Atestados">Atestados/Declarações</option>
                            <option value="Receituário">Receituário</option>
                            <option value="Solicitação de exames">Solicitação de exames</option>
                            <option value="Parecer Fisioterapêutico">Parecer Fisioterapêutico</option>
                            <option value="Encaminhamento">Encaminhamento</option>
                            <option value="Termo de Consentimento">Termo de Consentimento</option>
                            <option value="Termo de Uso de Imagem">Termo de Uso de Imagem</option>
                        </select>
                        <button
                            onClick={handleCreateDocument}
                            className="px-6 py-2 text-white font-bold rounded-lg shadow-md hover:brightness-110 transition-all flex items-center gap-2"
                            style={{ backgroundColor: color }}
                        >
                            <Plus size={18} />
                            Gerar
                        </button>
                    </div>
                </div>

                <div>
                    <h4 className="text-sm font-bold text-gray-600 mb-4">
                        Documentos já gerados para o paciente {patientName}
                    </h4>

                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : documents.length > 0 ? (
                        <div className="space-y-3">
                            {documents.map((doc) => (
                                <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-500">
                                            <FileText size={20} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800">{doc.tipo}</p>
                                            <p className="text-xs text-gray-500">
                                                Gerado em {new Date(doc.created_at).toLocaleDateString()} por {doc.profissional_nome || 'Profissional'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-white rounded-full transition-all"
                                            title="Imprimir novamente"
                                            onClick={() => alert('Visualização do histórico em desenvolvimento')}
                                        >
                                            <Printer size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(doc.id)}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-white rounded-full transition-all"
                                            title="Excluir"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                            <FileText size={32} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-gray-500">Nenhum documento gerado ainda.</p>
                        </div>
                    )}
                </div>
            </div>

            {showCertificateModal && (
                <MedicalCertificateModal
                    patientId={patientId}
                    patientName={patientName}
                    documentType={selectedType}
                    onClose={() => {
                        setShowCertificateModal(false);
                        fetchDocuments();
                    }}
                    color={color}
                />
            )}
        </div>
    );
};
