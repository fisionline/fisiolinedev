import React, { useEffect, useState } from 'react';
import { MapPin, Save, Check } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useTheme } from '../shared/ThemeContext';

export const ClinicSettings: React.FC = () => {
    const { refreshTheme } = useTheme();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);

    const [formData, setFormData] = useState({
        id: '',
        NomeInstituicao: '',
        CNPJ: '',
        EmailOficial: '',
        Telefone: '',
        CEP: '',
        Cidade: '',
        Estado: '',
        Rua: '',
        Numero: '',
        EnderecoGeografico: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase.rpc('get_clinic_for_user', {
                target_user_id: user.id
            });

            if (data) {
                setFormData({
                    id: data.id,
                    NomeInstituicao: data.NomeInstituicao || '',
                    CNPJ: data.CNPJ || '',
                    EmailOficial: data.EmailOficial || '',
                    Telefone: data.Telefone || '',
                    CEP: data.CEP || '',
                    Cidade: data.Cidade || '',
                    Estado: data.Estado || '',
                    Rua: data.Rua || '',
                    Numero: data.Numero || '',
                    EnderecoGeografico: data.EnderecoGeografico || ''
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/clinic`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.status !== 'success') throw new Error(result.message);

            setSuccess(true);
            await refreshTheme(); // Update context if name changed
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            alert('Erro ao salvar dados.');
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };



    if (loading) return <div className="p-8 text-center text-slate-400">Carregando dados da clínica...</div>;

    return (
        <div className="space-y-10">
            {/* Basic Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Nome da Instituição</label>
                    <input
                        name="NomeInstituicao"
                        value={formData.NomeInstituicao}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">CNPJ</label>
                    <input
                        name="CNPJ"
                        value={formData.CNPJ}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">E-mail Oficial</label>
                    <input
                        name="EmailOficial"
                        value={formData.EmailOficial}
                        onChange={handleChange}
                        type="email"
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Telefone / Contato</label>
                    <input
                        name="Telefone"
                        value={formData.Telefone}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                    />
                </div>
            </div>

            {/* Geography Section */}
            <div className="space-y-6 pt-6 border-t border-slate-100">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <MapPin size={20} className="text-[#7B61FF]" /> Endereço Geográfico
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-slate-700">CEP</label>
                        <input name="CEP" value={formData.CEP} onChange={handleChange} type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all" />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                        <label className="text-sm font-bold text-slate-700">Cidade</label>
                        <input name="Cidade" value={formData.Cidade} onChange={handleChange} type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all" />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-slate-700">Estado</label>
                        <input name="Estado" value={formData.Estado} onChange={handleChange} type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all" />
                    </div>
                    <div className="col-span-3 space-y-1.5">
                        <label className="text-sm font-bold text-slate-700">Rua</label>
                        <input name="Rua" value={formData.Rua} onChange={handleChange} type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all" />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-slate-700">Número</label>
                        <input name="Numero" value={formData.Numero} onChange={handleChange} type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all" />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 flex items-center gap-1">
                        Endereço Completo <span className="text-[10px] text-slate-400 font-normal">(Para visualização no mapa)</span>
                    </label>
                    <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            name="EnderecoGeografico"
                            value={formData.EnderecoGeografico}
                            onChange={handleChange}
                            placeholder="Digite o endereço completo para buscar no mapa"
                            type="text"
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#7B61FF] outline-none transition-all"
                        />
                    </div>
                </div>

                {/* Google Maps Iframe */}
                <div className="w-full aspect-[21/9] bg-slate-100 rounded-3xl overflow-hidden relative border border-slate-200 shadow-inner">
                    <iframe
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        scrolling="no"
                        marginHeight={0}
                        marginWidth={0}
                        src={`https://maps.google.com/maps?q=${encodeURIComponent(formData.EnderecoGeografico || 'Brasil')}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                        title="Clinic Location"
                        className="w-full h-full opacity-90 hover:opacity-100 transition-opacity"
                    ></iframe>
                </div>
            </div>

            {/* Footer / Save Action */}
            <div className="pt-6 border-t border-slate-100 flex justify-end gap-3">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`flex items-center gap-2 px-10 py-3.5 rounded-2xl font-black text-base transition-all shadow-xl active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed ${success ? 'bg-emerald-500 text-white' : 'bg-[#7B61FF] text-white hover:bg-[#6A51E6] shadow-indigo-100'}`}
                >
                    {success ? <Check size={20} strokeWidth={3} /> : <Save size={20} />}
                    {success ? 'SALVO!' : saving ? 'SALVANDO...' : 'SALVAR DADOS'}
                </button>
            </div>
        </div>
    );
};
