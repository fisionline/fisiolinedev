import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface AddPatientModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (patientId: string) => void;
}

export const AddPatientModal: React.FC<AddPatientModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        Nome: '',
        DiagClinico: '', // Mapping to DiagClínico
        DiagFisioterapeutico: '', // Mapping to DiagFisioterapêutico
        QueixaPrincipal: ''
    });

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No session');

            // Using the new API endpoint
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/patients`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    Nome: formData.Nome,
                    "DiagClínico": formData.DiagClinico,
                    "DiagFisioterapêutico": formData.DiagFisioterapeutico,
                    QueixaPrincipal: formData.QueixaPrincipal,
                    Ativo: 'true', // Default to active
                    DataNasc: '', // Optional initially
                })
            });

            const result = await response.json();

            if (response.ok) {
                onSuccess(result.data.IDP); // Assuming IDP is the ID
                onClose();
            } else {
                alert('Erro ao criar paciente: ' + (result.error || result.message));
            }

        } catch (error) {
            console.error('Error creating patient:', error);
            alert('Erro ao criar paciente');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform transition-all animate-fadeIn">
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-800">Cadastrar Paciente</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Nome</label>
                        <input
                            type="text"
                            placeholder="Nome Completo"
                            required
                            value={formData.Nome}
                            onChange={e => setFormData({ ...formData, Nome: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent transition-all placeholder:text-gray-400"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Diagnóstico Clínico</label>
                        <input
                            type="text"
                            placeholder="Diagnóstico Clínico"
                            value={formData.DiagClinico}
                            onChange={e => setFormData({ ...formData, DiagClinico: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent transition-all placeholder:text-gray-400"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Diagnóstico Fisioterapêutico</label>
                        <input
                            type="text"
                            placeholder="Diagnóstico Fisioterapêutico"
                            value={formData.DiagFisioterapeutico}
                            onChange={e => setFormData({ ...formData, DiagFisioterapeutico: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent transition-all placeholder:text-gray-400"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Queixa Principal</label>
                        <input
                            type="text"
                            placeholder="Queixa Principal"
                            value={formData.QueixaPrincipal}
                            onChange={e => setFormData({ ...formData, QueixaPrincipal: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent transition-all placeholder:text-gray-400"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold py-3.5 rounded-xl transition-all shadow-md shadow-indigo-200 mt-4 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Cadastrando...' : 'Cadastrar Paciente'}
                    </button>
                </form>
            </div>
        </div>
    );
};
