import React, { useState, useEffect, useRef } from 'react';
import { User, Upload, Trash2, Camera, MapPin, Mail, Award, Shield, LogOut, Key, Save, Loader } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { maskCPF, maskRG, maskCEP, maskPhone, fetchAddressByCEP } from '../../utils/masks';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { useTheme } from '../shared/ThemeContext';

interface ProfileProps {
    currentUser?: any;
    onUpdateUser?: (user: any) => void;
}

export const Profile: React.FC<ProfileProps> = ({ currentUser, onUpdateUser }) => {
    const { clinicData } = useTheme();
    const [loading, setLoading] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [uploadingSignature, setUploadingSignature] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        nome: '',
        email: '',
        whatsapp: '',
        cpf_cnpj: '',
        rg: '',
        council_number: '',
        cep: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        estado: ''
    });

    const avatarInputRef = useRef<HTMLInputElement>(null);
    const signatureInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (currentUser) {
            let logradouro = currentUser.logradouro || currentUser.endereco || '';
            // Fix for inconsistent address data (sometimes saved as JSON object string)
            if (logradouro && typeof logradouro === 'string' && logradouro.trim().startsWith('{')) {
                try {
                    const parsed = JSON.parse(logradouro);
                    if (parsed.logradouro) logradouro = parsed.logradouro;
                    // You could also recover other fields here if needed, but let's stick to logradouro fix
                } catch (e) {
                    console.warn('Failed to parse address JSON', e);
                }
            }

            setFormData({
                nome: currentUser.nome || currentUser.user_metadata?.nome || '',
                email: currentUser.email || '',
                whatsapp: maskPhone(currentUser.whatsapp || ''),
                cpf_cnpj: maskCPF(currentUser.cpf_cnpj || ''),
                rg: maskRG(currentUser.rg || ''),
                council_number: currentUser.council_number || '',
                cep: maskCEP(currentUser.cep || ''),
                logradouro: logradouro,
                numero: currentUser.numero || '',
                complemento: currentUser.complemento || '',
                bairro: currentUser.bairro || '',
                cidade: currentUser.cidade || '',
                estado: currentUser.estado || ''
            });
        }
    }, [currentUser]);

    const handleChange = (field: string, value: string) => {
        let formattedValue = value;
        if (field === 'cpf_cnpj') formattedValue = maskCPF(value);
        if (field === 'rg') formattedValue = maskRG(value);
        if (field === 'cep') formattedValue = maskCEP(value);
        if (field === 'whatsapp') formattedValue = maskPhone(value);

        setFormData(prev => ({ ...prev, [field]: formattedValue }));
    };

    const handleBlurCEP = async () => {
        if (formData.cep.replace(/\D/g, '').length === 8) {
            setLoading(true);
            const address = await fetchAddressByCEP(formData.cep);
            setLoading(false);
            if (address) {
                setFormData(prev => ({
                    ...prev,
                    logradouro: address.logradouro,
                    bairro: address.bairro,
                    cidade: address.cidade,
                    estado: address.estado,
                    complemento: address.complemento || prev.complemento
                }));
            }
        }
    };

    const handleSave = async () => {
        if (!currentUser) return;
        setLoading(true);
        setMessage(null);

        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/profile`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    nome: formData.nome,
                    whatsapp: formData.whatsapp.replace(/\D/g, ''),
                    cpf_cnpj: formData.cpf_cnpj,
                    rg: formData.rg,
                    council_number: formData.council_number,
                    cep: formData.cep,
                    logradouro: formData.logradouro,
                    numero: formData.numero,
                    complemento: formData.complemento,
                    bairro: formData.bairro,
                    cidade: formData.cidade,
                    estado: formData.estado,
                    endereco: `${formData.logradouro}, ${formData.numero} - ${formData.bairro}`
                })
            });

            const result = await response.json();
            if (result.status === 'error') throw new Error(result.message);

            setMessage({ text: 'Perfil atualizado com sucesso!', type: 'success' });
            // Trigger update in parent to refresh Sidebar/Context using existing ID
            if (onUpdateUser) await onUpdateUser({ id: currentUser.id });
        } catch (err: any) {
            console.error(err);
            setMessage({ text: 'Erro ao salvar perfil: ' + err.message, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'signature') => {
        if (!event.target.files || event.target.files.length === 0 || !currentUser) return;

        const file = event.target.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}_${type}_${Date.now()}.${fileExt}`;
        const bucket = type === 'avatar' ? 'avatars' : 'signatures';

        if (type === 'avatar') setUploadingAvatar(true);
        else setUploadingSignature(true);

        try {
            // Create bucket if not exists (Admin only usually, but let's try or trust it exists)
            // Upload
            const { error: uploadError } = await supabase.storage
                .from(bucket)
                .upload(fileName, file, { upsert: true });

            if (uploadError) throw uploadError;

            // Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from(bucket)
                .getPublicUrl(fileName);

            // Update User Record
            const updateData = type === 'avatar' ? { avatar_url: publicUrl } : { signature_url: publicUrl };

            const { error: dbError } = await supabase
                .from('users')
                .update(updateData)
                .eq('id', currentUser.id);

            if (dbError) throw dbError;

            // Notify parent to refresh currentUser data (so image appears instantly)
            if (onUpdateUser) onUpdateUser(currentUser);
            setMessage({ text: `${type === 'avatar' ? 'Foto' : 'Assinatura'} atualizada!`, type: 'success' });

        } catch (error: any) {
            console.error('Upload failed:', error);
            setMessage({ text: 'Erro no upload: ' + error.message, type: 'error' });
        } finally {
            if (type === 'avatar') setUploadingAvatar(false);
            else setUploadingSignature(false);
        }
    };

    const handleRemoveSignature = async () => {
        if (!currentUser) return;
        try {
            // Optional: Delete from storage
            await supabase.from('users').update({ signature_url: null }).eq('id', currentUser.id);
            if (onUpdateUser) onUpdateUser(currentUser);
        } catch (err) { console.error(err); }
    };

    // Logout Helper
    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    return (
        <div className="flex flex-col h-full animate-fadeIn overflow-y-auto bg-gray-50/50 pb-10">

            {/* Banner / Cover */}
            <div className="px-6 md:px-10 max-w-6xl mx-auto w-full mt-6">
                <div className="h-48 bg-gradient-to-r from-[#7B61FF] to-indigo-600 relative shrink-0 rounded-[2rem] overflow-hidden shadow-xl">
                    <div className="absolute inset-0 bg-black/10"></div>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/10 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>

                    {/* Custom Logo in Banner */}
                    {clinicData?.LogoLight && (
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-md p-4 rounded-2xl border border-white/30 shadow-lg">
                            <img
                                src={clinicData.LogoLight}
                                alt="Clinic Logo"
                                className="h-16 md:h-20 object-contain w-auto brightness-0 invert drop-shadow-sm transition-transform hover:scale-105"
                                style={{ filter: 'brightness(0) invert(1)' }}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Profile Header Container */}
            <div className="px-6 md:px-10 max-w-6xl mx-auto w-full -mt-20 relative z-10 mb-8">
                <div className="flex flex-col md:flex-row items-end gap-6">

                    {/* Avatar */}
                    <div className="relative group">
                        <div className="w-40 h-40 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden flex items-center justify-center relative">
                            {currentUser?.avatar_url ? (
                                <img src={currentUser.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <User size={64} className="text-gray-300" />
                            )}

                            {/* Hover Overlay */}
                            <div
                                onClick={() => avatarInputRef.current?.click()}
                                className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                                {uploadingAvatar ? <Loader className="animate-spin text-white" /> : <Camera className="text-white" size={32} />}
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={avatarInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, 'avatar')}
                        />
                        <button
                            onClick={() => avatarInputRef.current?.click()}
                            className="absolute bottom-2 right-2 bg-[#7B61FF] text-white p-2 rounded-full shadow-md hover:bg-[#6A51E6] transition-colors border-2 border-white"
                        >
                            <Camera size={18} />
                        </button>
                    </div>

                    {/* Name & Basic Actions */}
                    <div className="flex-1 pb-2 text-center md:text-left">
                        <h1 className="text-3xl font-bold text-gray-900">{formData.nome || 'Usuário'}</h1>
                        <p className="text-gray-500 font-medium flex items-center justify-center md:justify-start gap-2 mt-1">
                            <Award size={16} className="text-[#7B61FF]" /> Fisioterapeuta
                            {formData.council_number && (
                                <>
                                    <span className="text-gray-300 mx-1">|</span>
                                    <span className="text-gray-500">CREFITO/CRM: {formData.council_number}</span>
                                </>
                            )}
                        </p>
                    </div>

                    {/* Top Actions */}
                    <div className="flex gap-3 pb-2 w-full md:w-auto">
                        <button
                            onClick={() => setIsPasswordModalOpen(true)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold px-4 py-2.5 rounded-xl shadow-sm transition-colors"
                        >
                            <Key size={18} /> <span className="hidden sm:inline">Alterar Senha</span>
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={loading}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold px-6 py-2.5 rounded-xl shadow-md shadow-indigo-200 transition-colors disabled:opacity-50"
                        >
                            {loading ? <Loader className="animate-spin" size={18} /> : <Save size={18} />} Salvar Alterações
                        </button>
                    </div>
                </div>
                {message && (
                    <div className={`mt-4 p-3 rounded-lg text-sm font-semibold text-center ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {message.text}
                    </div>
                )}
            </div>

            {/* Main Grid Content */}
            <div className="px-6 md:px-10 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left Column (Personal Info) */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Card: Dados Pessoais */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8">
                        <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2 pb-4 border-b border-gray-100">
                            <User className="text-[#7B61FF]" size={20} /> Informações Pessoais
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2 space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">Nome Completo</label>
                                <input
                                    type="text"
                                    value={formData.nome}
                                    onChange={(e) => handleChange('nome', e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">Email (Bloqueado)</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="email"
                                        value={formData.email}
                                        disabled
                                        className="w-full pl-10 pr-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 font-medium cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">Conselho (CREFITO/CRM)</label>
                                <div className="relative">
                                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        value={formData.council_number}
                                        onChange={(e) => handleChange('council_number', e.target.value)}
                                        placeholder="Ex: 12345-F"
                                        className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">CPF</label>
                                <input
                                    type="text"
                                    value={formData.cpf_cnpj}
                                    onChange={(e) => handleChange('cpf_cnpj', e.target.value)}
                                    maxLength={14}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">RG</label>
                                <input
                                    type="text"
                                    value={formData.rg}
                                    onChange={(e) => handleChange('rg', e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">WhatsApp</label>
                                <input
                                    type="text"
                                    value={formData.whatsapp}
                                    onChange={(e) => handleChange('whatsapp', e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Card: Assinatura */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <Award className="text-[#7B61FF]" size={20} /> Assinatura Digital
                            </h3>
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${currentUser?.signature_url ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
                                {currentUser?.signature_url ? 'Ativa' : 'Pendente'}
                            </span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-6">
                            <div
                                onClick={() => signatureInputRef.current?.click()}
                                className="w-full sm:w-64 h-32 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer group relative overflow-hidden"
                            >
                                {currentUser?.signature_url ? (
                                    <img src={currentUser.signature_url} className="max-w-full max-h-full object-contain p-2" alt="Assinatura" />
                                ) : (
                                    <div className="flex flex-col items-center opacity-40">
                                        <span className="font-cursive text-xl text-gray-600 mb-1">Carregar Imagem</span>
                                        <span className="text-[10px] text-gray-400">PNG transparente</span>
                                    </div>
                                )}

                                {(uploadingSignature || (!uploadingSignature)) && (
                                    <div className={`absolute inset-0 bg-black/5 flex items-center justify-center transition-opacity ${currentUser?.signature_url ? 'opacity-0 group-hover:opacity-100' : ''}`}>
                                        {uploadingSignature ? <Loader className="animate-spin text-gray-600" /> : <span className="text-xs font-bold text-gray-600 bg-white/80 px-2 py-1 rounded">Alterar</span>}
                                    </div>
                                )}
                            </div>
                            <input
                                type="file"
                                ref={signatureInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={(e) => handleFileUpload(e, 'signature')}
                            />

                            <div className="flex-1 space-y-3 text-center sm:text-left">
                                <p className="text-sm text-gray-500 leading-relaxed">
                                    Carregue uma imagem (foto ou scan) da sua assinatura. Fundo transparente (PNG) é recomendado.
                                </p>
                                {currentUser?.signature_url && (
                                    <button onClick={handleRemoveSignature} className="text-red-500 hover:text-red-700 text-sm font-bold flex items-center justify-center sm:justify-start gap-2 transition-colors">
                                        <Trash2 size={16} /> Remover assinatura
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                </div>

                {/* Right Column (Address & Danger Zone) */}
                <div className="space-y-6">

                    {/* Card: Endereço */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2 pb-4 border-b border-gray-100">
                            <MapPin className="text-[#7B61FF]" size={20} /> Endereço
                        </h3>

                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">CEP</label>
                                <input
                                    type="text"
                                    value={formData.cep}
                                    onChange={(e) => handleChange('cep', e.target.value)}
                                    onBlur={handleBlurCEP}
                                    maxLength={9}
                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">Logradouro</label>
                                <input
                                    type="text"
                                    value={formData.logradouro}
                                    onChange={(e) => handleChange('logradouro', e.target.value)}
                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-1 space-y-1.5">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Nº</label>
                                    <input
                                        type="text"
                                        value={formData.numero}
                                        onChange={(e) => handleChange('numero', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Comp.</label>
                                    <input
                                        type="text"
                                        value={formData.complemento}
                                        onChange={(e) => handleChange('complemento', e.target.value)}
                                        placeholder="Apto..."
                                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase">Bairro</label>
                                <input
                                    type="text"
                                    value={formData.bairro}
                                    onChange={(e) => handleChange('bairro', e.target.value)}
                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Cidade</label>
                                    <input
                                        type="text"
                                        value={formData.cidade}
                                        onChange={(e) => handleChange('cidade', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Estado</label>
                                    <input
                                        type="text"
                                        value={formData.estado}
                                        onChange={(e) => handleChange('estado', e.target.value)}
                                        maxLength={2}
                                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Logout Button */}
                    <button
                        onClick={handleLogout}
                        className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-bold py-4 rounded-xl border border-red-100 transition-colors flex items-center justify-center gap-2"
                    >
                        <LogOut size={20} />
                        Sair da Conta
                    </button>
                </div>
            </div>
            <ChangePasswordModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} email={currentUser?.email} />
        </div>
    );
};