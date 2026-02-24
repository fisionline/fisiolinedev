import React, { useState, useEffect } from 'react';
import { Camera, Save, X } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface StandardEvolutionFormProps {
    patientId: string;
    onCancel: () => void;
    onSave: () => void;
    color: string;
}

export const StandardEvolutionForm: React.FC<StandardEvolutionFormProps> = ({ patientId, onCancel, onSave, color }) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [description, setDescription] = useState('');
    const [photo, setPhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [lastDate, setLastDate] = useState<string | null>(null);

    useEffect(() => {
        fetchLastEvolution();
    }, []);

    const fetchLastEvolution = async () => {
        const { data, error } = await supabase
            .from('EvolucoesClinicas')
            .select('data_evolucao')
            .eq('IDPACINETE', patientId)
            .order('data_evolucao', { ascending: false })
            .limit(1)
            .single();

        if (data) {
            setLastDate(data.data_evolucao);
        }
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setPhoto(file);
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const handleSave = async () => {
        if (!description) return alert('Descreva as condutas realizadas.');

        setLoading(true);
        try {
            let photoUrl = null;

            if (photo) {
                const fileExt = photo.name.split('.').pop();
                const fileName = `${patientId}/evolution_${Date.now()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from('exam-images')
                    .upload(fileName, photo);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('exam-images')
                    .getPublicUrl(fileName);

                photoUrl = publicUrl;
            }

            const { data: { user } } = await supabase.auth.getUser();

            // Fetch user profile name? Or just use email for now/placeholder
            // Ideally we fetch from 'profiles' or similar if available, or just metadata
            const professionalName = user?.user_metadata?.name || user?.email || 'Profissional';

            const { error } = await supabase.from('EvolucoesClinicas').insert({
                "IDPACINETE": patientId,
                data_evolucao: date,
                descricao: description,
                foto_url: photoUrl,
                profissional_nome: professionalName
            });

            if (error) throw error;

            onSave();
        } catch (error) {
            console.error('Error saving evolution:', error);
            alert('Erro ao salvar evolução.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 animate-fadeIn">
            {lastDate && (
                <p className="text-sm text-gray-500 mb-4">
                    O ultimo atendimento deste paciente foi <span className="font-medium text-gray-700">{new Date(lastDate).toLocaleDateString()}</span>
                </p>
            )}

            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Data da evolução</label>
                <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
            </div>

            <div className="mb-4">
                <textarea
                    placeholder="Condutas Realizadas"
                    className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none custom-scrollbar resize-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={550}
                />
                <div className="flex justify-end text-xs text-gray-400 mt-1">
                    O limite máximo de caracteres e 550
                </div>
            </div>

            <div className="flex items-center justify-between mt-6">
                <div className="flex items-center gap-2">
                    <label className="cursor-pointer p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center w-10 h-10">
                        <Camera size={20} className="text-gray-600" />
                        <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                    </label>
                    {photoPreview && (
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-gray-200 group">
                            <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                            <button
                                onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                                className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    )}
                </div>

                <div className="flex gap-2">
                    <button onClick={onCancel} className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors">
                        Cancelar
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="px-6 py-2 text-white rounded-lg hover:brightness-110 transition-all font-medium disabled:opacity-50 flex items-center gap-2"
                        style={{ backgroundColor: color }}
                    >
                        {loading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>}
                        Salvar
                    </button>
                </div>
            </div>
        </div>
    );
};
