import React, { useEffect, useState } from 'react';
import { Palette, Check, Save, Upload } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useTheme } from '../shared/ThemeContext';

export const PersonalizationSettings: React.FC = () => {
    const { refreshTheme } = useTheme();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);

    const [colors, setColors] = useState({
        CorPrimaria: '#7B61FF',
        CorSecundaria: '#153f79'
    });
    const [user, setUser] = useState<any>(null);

    // Mock images state - in real implementation, these would be URLs from storage
    const [logoLight, setLogoLight] = useState<string | null>(null);
    const [logoDark, setLogoDark] = useState<string | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const { data: { user: currentUser } } = await supabase.auth.getUser();
            if (!currentUser) return;
            setUser(currentUser);

            const { data, error } = await supabase.rpc('get_clinic_for_user', { target_user_id: currentUser.id });

            if (data) {
                setColors({
                    CorPrimaria: data.CorPrimaria || '#7B61FF',
                    CorSecundaria: data.CorSecundaria || '#153f79'
                });
                setLogoLight(data.LogoLight);
                setLogoDark(data.LogoDark);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleColorChange = (key: 'CorPrimaria' | 'CorSecundaria', value: string) => {
        setColors(prev => ({ ...prev, [key]: value }));
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'LogoLight' | 'LogoDark') => {
        if (!e.target.files || e.target.files.length === 0 || !user) return;

        const file = e.target.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}/${type}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        try {
            setSaving(true);
            console.log('[LOGO UPLOAD] Starting upload...', { file: file.name, type, path: filePath });

            const { error: uploadError } = await supabase.storage
                .from('clinic-branding')
                .upload(filePath, file);

            if (uploadError) {
                console.error('[LOGO UPLOAD] Upload error:', uploadError);
                throw uploadError;
            }

            console.log('[LOGO UPLOAD] Upload successful, getting public URL...');
            const { data } = supabase.storage.from('clinic-branding').getPublicUrl(filePath);

            if (type === 'LogoLight') setLogoLight(data.publicUrl);
            else setLogoDark(data.publicUrl);

            console.log('[LOGO UPLOAD] Saving URL to database...', data.publicUrl);

            // Auto-save the URL to DB via API
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/clinic`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ [type]: data.publicUrl })
                });

                const result = await response.json();
                console.log('[LOGO UPLOAD] API response:', result);

                if (result.status !== 'success') {
                    throw new Error(`API Error: ${result.message}`);
                }
            }

            await refreshTheme();
            console.log('[LOGO UPLOAD] Complete!');

        } catch (error: any) {
            console.error('[LOGO UPLOAD] Error details:', error);
            alert(`Erro ao fazer upload da logo: ${error.message || JSON.stringify(error)}`);
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        if (!user) return;
        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error("Sem sessão");

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/clinic`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    CorPrimaria: colors.CorPrimaria,
                    CorSecundaria: colors.CorSecundaria
                })
            });

            const result = await response.json();

            if (result.status !== 'success') throw new Error(result.message);

            await refreshTheme(); // Applies changes immediately
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            alert('Erro ao salvar cores: ' + (err as Error).message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Carregando personalização...</div>;

    return (
        <div className="space-y-10">
            {/* Logotipos Section */}
            <div className="space-y-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Palette size={20} className="text-[#7B61FF]" /> Logotipos
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Logo Light */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Logo Light (Fundo Claro)</label>
                        <div className="w-full aspect-[3/1.5] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-slate-50 overflow-hidden relative group cursor-pointer hover:border-[#7B61FF] hover:bg-indigo-50/30 transition-all">
                            {logoLight ? (
                                <img src={logoLight} alt="Logo Light" className="max-h-24 object-contain" />
                            ) : (
                                <span className="text-slate-400 text-sm font-medium">Nenhuma logo</span>
                            )}

                            <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white font-bold">
                                <Upload size={20} className="mr-2" /> Alterar
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'LogoLight')} />
                            </label>
                        </div>
                        <p className="text-xs text-slate-400">Exibido na barra lateral e login.</p>
                    </div>

                    {/* Logo Dark */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Logo Dark (Fundo Escuro)</label>
                        <div className="w-full aspect-[3/1.5] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-[#0f172a] text-slate-400 cursor-pointer hover:text-white hover:border-[#7B61FF] transition-all relative overflow-hidden group">
                            {logoDark ? (
                                <img src={logoDark} alt="Logo Dark" className="max-h-24 object-contain" />
                            ) : (
                                <span className="text-slate-500 text-sm font-medium">Nenhuma logo</span>
                            )}

                            <label className="absolute inset-0 flex items-center justify-center bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white font-bold backdrop-blur-sm">
                                <Upload size={20} className="mr-2" /> Alterar
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'LogoDark')} />
                            </label>
                        </div>
                        <p className="text-xs text-slate-400">Para temas escuros (opcional).</p>
                    </div>
                </div>
            </div>

            <div className="w-full h-px bg-slate-100 my-2"></div>

            {/* Colors Section */}
            <div className="space-y-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Palette size={20} className="text-[#7B61FF]" /> Esquema de Cores
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Primary Color */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cor Primária</label>
                        <div className="flex gap-4 items-center">
                            <input
                                type="color"
                                value={colors.CorPrimaria}
                                onChange={(e) => handleColorChange('CorPrimaria', e.target.value)}
                                className="w-16 h-16 rounded-2xl p-0 border-0 shadow-sm cursor-pointer"
                            />
                            <div className="space-y-1 flex-1">
                                <div className="text-lg font-bold text-slate-800">{colors.CorPrimaria}</div>
                                <p className="text-xs text-slate-400">Botões principais, destaques</p>
                            </div>
                        </div>
                    </div>

                    {/* Secondary Color */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cor Secundária</label>
                        <div className="flex gap-4 items-center">
                            <input
                                type="color"
                                value={colors.CorSecundaria}
                                onChange={(e) => handleColorChange('CorSecundaria', e.target.value)}
                                className="w-16 h-16 rounded-2xl p-0 border-0 shadow-sm cursor-pointer"
                            />
                            <div className="space-y-1 flex-1">
                                <div className="text-lg font-bold text-slate-800">{colors.CorSecundaria}</div>
                                <p className="text-xs text-slate-400">Elementos secundários, bordas</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="pt-6 border-t border-slate-100 flex justify-end gap-3 bottom-0">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`flex items-center gap-2 px-10 py-3.5 rounded-2xl font-black text-base transition-all shadow-xl active:scale-95 disabled:opacity-70 ${success ? 'bg-emerald-500 text-white' : 'bg-[#7B61FF] text-white hover:bg-[#6A51E6] shadow-indigo-100'}`}
                >
                    {success ? <Check size={20} strokeWidth={3} /> : <Save size={20} />}
                    {success ? 'SALVO!' : saving ? 'SALVANDO...' : 'SALVAR CORES'}
                </button>
            </div>
        </div>
    );
};
