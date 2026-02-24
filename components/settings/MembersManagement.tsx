
import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import {
    Users,
    Plus,
    Search,
    MoreVertical,
    Mail,
    Smartphone,
    Shield,
    Trash2,
    Edit2,
    CheckCircle2,
    XCircle,
    Loader2,
    UserPlus,
    X,
    User,
    Zap,
    Lock
} from 'lucide-react';

interface Member {
    id: string;
    nome: string;
    email: string;
    whatsapp: string | null;
    cargo: string;
    is_active: boolean;
    user_type: 'owner' | 'member';
    avatar_url: string | null;
    created_at: string;
    telefone?: string;
}

export const MembersManagement: React.FC = () => {
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Form State
    const [formData, setFormData] = useState({
        nome: '',
        email: '',
        whatsapp: '',
        cargo: 'Fisioterapeuta',
        password: '',
    });

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            setCurrentUser(user);

            // Fetch users associated with this owner or the owner themselves
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .or(`id.eq.${user.id},owner_id.eq.${user.id}`)
                .order('user_type', { ascending: false }); // Owner first

            if (error) throw error;
            setMembers(data || []);
        } catch (err: any) {
            console.error('Error loading members:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateMember = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError(null);

        try {
            if (!currentUser) throw new Error('Usuário não autenticado');

            // 1. Create via API (which uses Service Role Key to manage Auth)
            const response = await fetch(`${API_URL}/api/members/create`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    owner_id: currentUser.id,
                    IdClinica: currentUser.id // Legacy support
                }),
            });

            const result = await response.json();

            if (result.status === 'error') {
                throw new Error(result.message || 'Erro ao criar membro');
            }

            // 2. Success
            setIsModalOpen(false);
            setFormData({
                nome: '',
                email: '',
                whatsapp: '',
                cargo: 'Fisioterapeuta',
                password: '',
            });
            loadData();
        } catch (err: any) {
            console.error('Error creating member:', err);
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const toggleMemberStatus = async (id: string, currentStatus: boolean) => {
        try {
            const { error } = await supabase
                .from('users')
                .update({ is_active: !currentStatus })
                .eq('id', id);

            if (error) throw error;
            setMembers(members.map(m => m.id === id ? { ...m, is_active: !currentStatus } : m));
        } catch (err: any) {
            alert('Erro ao atualizar status: ' + err.message);
        }
    };

    const filteredMembers = members.filter(m =>
        m.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.cargo?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                        <Users className="text-indigo-600" size={28} />
                        Gestão da Equipe
                    </h2>
                    <p className="text-sm text-slate-500 font-medium">
                        Gerencie os profissionais e usuários que têm acesso ao sistema.
                    </p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
                >
                    <UserPlus size={18} />
                    ADICIONAR PROFISSIONAL
                </button>
            </div>

            {/* Search and Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar por nome, e-mail ou cargo..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full h-11 pl-11 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 transition-all"
                    />
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-100">
                    <Shield size={14} />
                    {members.length} USUÁRIOS ATIVOS
                </div>
            </div>

            {/* Members Table */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Usuário</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contato</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Cargo</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Acesso</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <Loader2 className="text-indigo-600 animate-spin" size={32} />
                                            <p className="text-sm text-slate-400 font-medium">Carregando sua equipe...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredMembers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                                                <Users size={32} />
                                            </div>
                                            <p className="text-sm text-slate-400 font-medium">Nenhum profissional encontrado.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredMembers.map((member) => (
                                    <tr key={member.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center border border-indigo-200 overflow-hidden shadow-sm">
                                                    {member.avatar_url ? (
                                                        <img src={member.avatar_url} alt={member.nome} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="text-xs font-bold">{member.nome?.substring(0, 2).toUpperCase()}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-700">{member.nome}</p>
                                                    <div className="flex items-center gap-1.5">
                                                        {member.user_type === 'owner' ? (
                                                            <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-100 rounded text-[9px] font-black uppercase tracking-wider">
                                                                <Zap size={8} /> Proprietário
                                                            </span>
                                                        ) : (
                                                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded text-[9px] font-black uppercase tracking-wider">
                                                                Membro
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                                    <Mail size={12} className="text-slate-400" />
                                                    {member.email}
                                                </div>
                                                {member.whatsapp && (
                                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                                        <Smartphone size={12} className="text-slate-400" />
                                                        {member.whatsapp}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-bold text-slate-600 px-3 py-1 bg-slate-100 rounded-lg">
                                                {member.cargo || 'Não definido'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => toggleMemberStatus(member.id, member.is_active)}
                                                className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${member.is_active
                                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                                                    : 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100'
                                                    }`}
                                            >
                                                {member.is_active ? (
                                                    <>
                                                        <CheckCircle2 size={12} /> ATIVO
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle size={12} /> INATIVO
                                                    </>
                                                )}
                                            </button>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-center gap-2">
                                                <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Editar">
                                                    <Edit2 size={18} />
                                                </button>
                                                {member.user_type !== 'owner' && (
                                                    <button className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all" title="Excluir">
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Member Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" onClick={() => setIsModalOpen(false)} />

                    <div className="relative bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-zoomIn">
                        {/* Modal Header */}
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-inner">
                                    <UserPlus size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-800">Novo Profissional</h3>
                                    <p className="text-xs text-slate-500 font-medium">Cadastre um novo membro para sua clínica.</p>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-all">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleCreateMember} className="p-8 space-y-6">
                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-medium animate-shake">
                                    <XCircle size={20} />
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-5">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input
                                            type="text"
                                            required
                                            placeholder="Ex: Dra. Ana Silva"
                                            value={formData.nome}
                                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                                            className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail de Acesso</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input
                                            type="email"
                                            required
                                            placeholder="ana.silva@exemplo.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">WhatsApp</label>
                                        <div className="relative">
                                            <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder="(00) 00000-0000"
                                                value={formData.whatsapp}
                                                onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                                                className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Cargo</label>
                                        <div className="relative">
                                            <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                            <select
                                                value={formData.cargo}
                                                onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                                                className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:border-indigo-400 transition-all appearance-none cursor-pointer"
                                            >
                                                <option>Fisioterapeuta</option>
                                                <option>Recepcionista</option>
                                                <option>Administrador</option>
                                                <option>Estagiário</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha Temporária</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input
                                            type="password"
                                            required
                                            placeholder="Defina uma senha inicial"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 transition-all"
                                        />
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-medium ml-1">O profissional poderá alterar a senha após o primeiro acesso.</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-6 py-3 text-slate-500 font-bold hover:text-slate-800 transition-all"
                                >
                                    CANCELAR
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex items-center gap-2 px-10 py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSaving ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            SALVANDO...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={18} />
                                            CADASTRAR PROFISSIONAL
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
