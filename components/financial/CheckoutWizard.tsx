
import React, { useState, useEffect } from 'react';
import { User, MapPin, CreditCard, CheckCircle2, ChevronRight, Loader2, ArrowRight, QrCode, FileText, ArrowLeft, ShieldCheck, AlertCircle, Lock, Copy } from 'lucide-react';
import { Plan } from '../shared/LandingPage';
import { supabase } from '../../supabaseClient';

interface CheckoutWizardProps {
    plan: Plan;
    billingCycle: 'monthly' | 'annually';
    onClose: () => void;
    onSuccess: (session?: any) => void;
    existingUserId?: string;
    existingAsaasCustomerId?: string;
    initialStep?: number;
}

type UserStatus = 'new' | 'existing_pending' | 'existing_active';

// --- UTILS ---
const formatCPFCNPJ = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 11) {
        return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
    } else {
        return digits.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
    }
};

const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');
};

const formatCEP = (value: string) => {
    return value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').replace(/(-\d{3})\d+?$/, '$1');
};

const formatCardNumber = (value: string) => {
    return value.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

// --- COMPONENT ---

export const CheckoutWizard: React.FC<CheckoutWizardProps> = ({
    plan,
    billingCycle,
    onClose,
    onSuccess,
    existingUserId,
    existingAsaasCustomerId,
    initialStep = 1
}) => {
    const [step, setStep] = useState(initialStep);
    const [loading, setLoading] = useState(false);
    const [checkingEmail, setCheckingEmail] = useState(false);
    const [emailStatus, setEmailStatus] = useState<UserStatus | null>(null);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    // Auth Data
    const [userId, setUserId] = useState<string | null>(existingUserId || null);
    const [asaasCustomerId, setAsaasCustomerId] = useState<string | null>(existingAsaasCustomerId || null);

    // Form Data
    const [formData, setFormData] = useState({
        nome: '',
        email: '',
        password: '',
        whatsapp: '',
        cpf_cnpj: '',
        cep: '',
        endereco: {
            logradouro: '',
            numero: '',
            bairro: '',
            cidade: '',
            uf: '',
            complemento: ''
        },
        paymentMethod: 'pix' as 'pix' | 'card' | 'boleto'
    });

    // Credit Card Data
    const [cardData, setCardData] = useState({
        holderName: '',
        number: '',
        expiryMonth: '',
        expiryYear: '',
        ccv: ''
    });


    const [paymentResult, setPaymentResult] = useState<any>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const price = billingCycle === 'annually' ? (plan.annualPrice || plan.monthlyPrice * 12) : plan.monthlyPrice;

    const [tempSession, setTempSession] = useState<any>(null);

    useEffect(() => {
        if (!userId || !paymentResult) return;

        const checkPaymentStatus = async () => {
            try {
                const res = await fetch(`${API_URL}/checkout/payment-status/${userId}`);
                const data = await res.json();

                if (data.status === 'success' && data.payment_status === 'active') {
                    onSuccess(tempSession);
                }
            } catch (error) {
                console.error('Erro ao verificar status:', error);
            }
        };

        const interval = setInterval(checkPaymentStatus, 3000);
        checkPaymentStatus();
        return () => clearInterval(interval);
    }, [userId, paymentResult, onSuccess, tempSession, API_URL]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        let formattedValue = value;

        if (errors[name]) setErrors(prev => { const n = { ...prev }; delete n[name]; return n; });

        if (name === 'cpf_cnpj') formattedValue = formatCPFCNPJ(value);
        if (name === 'whatsapp') formattedValue = formatPhone(value);
        if (name === 'cep') formattedValue = formatCEP(value);
        if (name === 'endereco.numero') formattedValue = value.replace(/\D/g, '');

        if (name.startsWith('endereco.')) {
            const field = name.split('.')[1];
            setFormData(prev => ({ ...prev, endereco: { ...prev.endereco, [field]: formattedValue } }));
        } else {
            setFormData(prev => ({ ...prev, [name]: formattedValue }));
        }
    };

    const handleCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        let val = value;
        if (name === 'number') val = formatCardNumber(value);
        if (name === 'ccv') val = value.replace(/\D/g, '').slice(0, 4);
        if (name === 'expiryMonth' || name === 'expiryYear') val = value.replace(/\D/g, '').slice(0, name === 'expiryYear' ? 4 : 2);

        setCardData(prev => ({ ...prev, [name]: val }));
    };

    const checkEmail = async () => {
        if (!formData.email || !formData.email.includes('@')) return;
        setCheckingEmail(true);
        try {
            const res = await fetch(`${API_URL}/checkout/check-email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: formData.email })
            });
            const data = await res.json();
            if (data.exists) {
                if (data.payment_status === 'active') {
                    setEmailStatus('existing_active');
                    setTimeout(() => { window.location.href = '/login'; }, 2000);
                } else {
                    setEmailStatus('existing_pending');
                    setUserId(data.user_id);
                    setAsaasCustomerId(data.asaas_customer_id);
                    if (data.user_data) {
                        setFormData(prev => ({
                            ...prev,
                            nome: data.user_data.nome || prev.nome,
                            whatsapp: data.user_data.whatsapp || prev.whatsapp,
                            cpf_cnpj: data.user_data.cpf_cnpj || prev.cpf_cnpj,
                            cep: data.user_data.cep || prev.cep,
                            endereco: data.user_data.endereco || prev.endereco
                        }));
                    }
                    setTimeout(() => { setStep(3); }, 1000);
                }
            } else {
                setEmailStatus('new');
            }
        } catch (error) {
            console.error(error);
        } finally {
            setCheckingEmail(false);
        }
    };

    const validateStep1 = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.nome.trim()) newErrors.nome = 'Nome obrigatório';
        if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'E-mail inválido';
        if (!userId && (!formData.password || formData.password.length < 6)) newErrors.password = 'Mínimo 6 caracteres';
        if (!formData.whatsapp.trim()) newErrors.whatsapp = 'Obrigatório';
        if (!formData.cpf_cnpj.trim()) newErrors.cpf_cnpj = 'Obrigatório';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCepBlur = async () => {
        const cep = formData.cep.replace(/\D/g, '');
        if (cep.length !== 8) return;
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/cep/${cep}`);
            const data = await res.json();
            if (data.status === 'success') {
                setFormData(prev => ({
                    ...prev,
                    endereco: {
                        ...prev.endereco,
                        logradouro: data.data.logradouro || '',
                        bairro: data.data.bairro || '',
                        cidade: data.data.localidade || '',
                        uf: data.data.uf || ''
                    }
                }));
            }
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const validateStep2 = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.cep || formData.cep.replace(/\D/g, '').length !== 8) newErrors.cep = 'CEP inválido';
        if (!formData.endereco.logradouro) newErrors.logradouro = 'Obrigatório';
        if (!formData.endereco.numero) newErrors.numero = 'Obrigatório';
        if (!formData.endereco.bairro) newErrors.bairro = 'Obrigatório';
        if (!formData.endereco.cidade) newErrors.cidade = 'Obrigatório';
        if (!formData.endereco.uf) newErrors.uf = 'Obrigatório';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateUser = async () => {
        if (!validateStep2()) return;
        if (userId && asaasCustomerId) {
            setStep(3);
            return;
        }
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/checkout/create-user`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, is_trial: (plan as any).isTrial })
            });
            const data = await res.json();
            if (data.status === 'success') {
                setUserId(data.user.id);
                setAsaasCustomerId(data.asaas_customer_id);
                setTempSession(data.credentials);
                if ((plan as any).isTrial) onSuccess(data.credentials);
                else setStep(3);
            } else alert('Erro: ' + data.message);
        } catch (err: any) { alert('Erro de conexão'); } finally { setLoading(false); }
    };

    const handlePayment = async () => {
        setLoading(true);
        try {
            const payload: any = {
                user_id: userId,
                asaas_customer_id: asaasCustomerId,
                value: price,
                billingCycle,
                method: formData.paymentMethod
            };
            if (formData.paymentMethod === 'card') {
                payload.cardInfo = {
                    creditCard: {
                        holderName: cardData.holderName,
                        number: cardData.number.replace(/\s/g, ''),
                        expiryMonth: cardData.expiryMonth,
                        expiryYear: cardData.expiryYear,
                        ccv: cardData.ccv
                    },
                    creditCardHolderInfo: {
                        name: formData.nome,
                        email: formData.email,
                        cpfCnpj: formData.cpf_cnpj.replace(/\D/g, ''),
                        postalCode: formData.cep.replace(/\D/g, ''),
                        addressNumber: formData.endereco.numero,
                        phone: formData.whatsapp.replace(/\D/g, '')
                    }
                }
            }
            const res = await fetch(`${API_URL}/checkout/subscription`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.status === 'success') {
                if (formData.paymentMethod === 'card') {
                    setPaymentResult({ billingType: 'CREDIT_CARD', processing: true });
                } else setPaymentResult(data.paymentInfo);
            } else alert('Erro: ' + data.message);
        } catch (err: any) { alert('Erro no processamento'); } finally { setLoading(false); }
    };

    if (paymentResult && formData.paymentMethod === 'pix') {
        return (
            <div className="fixed inset-0 z-[300] bg-white flex flex-col items-center justify-center p-8 animate-fadeIn">
                <div className="max-w-md w-full text-center space-y-6">
                    <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4"><QrCode size={40} /></div>
                    <h2 className="text-2xl font-black text-slate-900">Pagamento via PIX</h2>
                    <div className="bg-white p-4 border-2 border-slate-100 rounded-2xl shadow-lg mx-auto w-64 h-64 flex items-center justify-center">
                        <img src={`data:image/jpeg;base64,${paymentResult.pix.encodedImage}`} alt="QR Code PIX" className="w-full h-full object-contain" />
                    </div>
                    <div className="relative">
                        <input readOnly value={paymentResult.pix.payload} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 font-mono" />
                        <button onClick={() => navigator.clipboard.writeText(paymentResult.pix.payload)} className="absolute right-2 top-2 p-1.5 hover:bg-slate-200 rounded-lg text-slate-500"><Copy size={16} /></button>
                    </div>
                </div>
            </div>
        )
    }

    if (paymentResult && formData.paymentMethod === 'boleto') {
        return (
            <div className="fixed inset-0 z-[300] bg-white flex flex-col items-center justify-center p-8 animate-fadeIn">
                <div className="max-w-md w-full text-center space-y-6">
                    <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4"><FileText size={40} /></div>
                    <h2 className="text-2xl font-black text-slate-900">Boleto Gerado!</h2>
                    <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-300 font-mono text-sm break-all">{paymentResult.boleto.identificationField}</div>
                    <button onClick={() => navigator.clipboard.writeText(paymentResult.boleto.identificationField)} className="flex items-center justify-center gap-2 text-[#7B61FF] font-bold hover:underline"><Copy size={16} /> Copiar código</button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] font-['Inter'] text-slate-700 animate-fadeIn overflow-y-auto pb-20">
            <header className="bg-white border-b border-slate-100 h-20 flex items-center justify-between px-6 md:px-12 sticky top-0 z-50 shadow-sm">
                <div className="flex items-center gap-2">
                    <div className="bg-[#7B61FF] p-2 rounded-xl text-white"><ShieldCheck size={24} /></div>
                    <span className="text-slate-900 font-bold text-xl tracking-tight">Checkout Seguro</span>
                </div>
                <button onClick={onClose} className="text-slate-500 hover:text-red-500 font-bold text-sm py-2 px-4 rounded-lg hover:bg-red-50">Cancelar</button>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-10">
                <div className="flex items-center justify-center gap-4 mb-8">
                    {[1, 2, 3].map(s => (
                        <div key={s} className="flex items-center gap-2">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step === s ? 'bg-[#7B61FF] text-white shadow-lg' : step > s ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>{step > s ? <CheckCircle2 size={20} /> : s}</div>
                            {s < 3 && <div className={`w-16 h-1 rounded-full ${step > s ? 'bg-emerald-500' : 'bg-slate-200'}`} />}
                        </div>
                    ))}
                </div>

                <div className="grid lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-8 space-y-6">
                        {step === 1 && (
                            <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-xl border border-slate-100 space-y-8 animate-fadeIn">
                                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><User size={24} className="text-[#7B61FF]" /> Seus Dados</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1 mb-2 block">E-mail</label>
                                        <div className="relative">
                                            <input type="email" name="email" value={formData.email} onChange={handleInputChange} onBlur={checkEmail} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                            {checkingEmail && <Loader2 className="absolute right-4 top-4 animate-spin text-[#7B61FF]" size={20} />}
                                        </div>
                                        {emailStatus === 'existing_active' && <p className="text-blue-600 text-sm mt-3 font-bold bg-blue-50 p-4 rounded-xl">Assinatura ativa! Redirecionando...</p>}
                                        {emailStatus === 'existing_pending' && <p className="text-emerald-600 text-sm mt-3 font-bold bg-emerald-50 p-4 rounded-xl">Cadastro encontrado! Indo para pagamento...</p>}
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <input type="text" name="nome" placeholder="Nome Completo" value={formData.nome} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                        <input type="text" name="whatsapp" placeholder="WhatsApp" value={formData.whatsapp} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" maxLength={15} />
                                    </div>
                                    {!userId && <input type="password" name="password" placeholder="Crie uma Senha" value={formData.password} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />}
                                    <input type="text" name="cpf_cnpj" placeholder="CPF ou CNPJ" value={formData.cpf_cnpj} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" maxLength={18} />
                                </div>
                                <div className="pt-6 flex justify-end">
                                    <button onClick={() => validateStep1() && setStep(2)} className="bg-[#7B61FF] text-white px-10 py-4 rounded-xl font-bold hover:bg-[#6A51E6] flex items-center gap-3">Próximo <ChevronRight size={24} /></button>
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-xl border border-slate-100 space-y-8 animate-fadeIn">
                                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><MapPin size={24} className="text-[#7B61FF]" /> Endereço</h2>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-3 gap-6">
                                        <input type="text" name="cep" placeholder="CEP" value={formData.cep} onChange={handleInputChange} onBlur={handleCepBlur} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                        <input type="text" name="endereco.logradouro" placeholder="Logradouro" value={formData.endereco.logradouro} onChange={handleInputChange} className="col-span-2 w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-6">
                                        <input type="text" name="endereco.numero" placeholder="Número" value={formData.endereco.numero} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                        <input type="text" name="endereco.bairro" placeholder="Bairro" value={formData.endereco.bairro} onChange={handleInputChange} className="col-span-2 w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-6">
                                        <input type="text" name="endereco.cidade" placeholder="Cidade" value={formData.endereco.cidade} onChange={handleInputChange} className="col-span-2 w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                        <input type="text" name="endereco.uf" placeholder="UF" value={formData.endereco.uf} onChange={handleInputChange} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-[#7B61FF] outline-none font-medium" />
                                    </div>
                                </div>
                                <div className="pt-6 flex justify-between">
                                    <button onClick={() => setStep(1)} className="text-slate-500 font-bold px-6 py-4 flex items-center gap-2"><ArrowLeft size={20} /> Voltar</button>
                                    <button onClick={handleCreateUser} disabled={loading} className={`text-white px-10 py-4 rounded-xl font-bold flex items-center gap-3 shadow-lg ${((plan as any).isTrial) ? 'bg-emerald-500' : 'bg-[#7B61FF]'}`}>
                                        {loading ? <Loader2 className="animate-spin" /> : <> {((plan as any).isTrial) ? 'Começar Teste Grátis' : 'Ir para Pagamento'} <ChevronRight size={24} /> </>}
                                    </button>
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-xl border border-slate-100 space-y-8 animate-fadeIn">
                                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><CreditCard size={24} className="text-[#7B61FF]" /> Pagamento</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-2 bg-slate-50 rounded-[28px]">
                                    {['pix', 'card', 'boleto'].map((method) => (
                                        <button key={method} onClick={() => setFormData(p => ({ ...p, paymentMethod: method as any }))} className={`py-8 rounded-[24px] font-bold text-sm flex flex-col items-center gap-3 transition-all ${formData.paymentMethod === method ? 'bg-white text-[#7B61FF] shadow-lg border border-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}>
                                            {method === 'pix' && <QrCode size={32} />}
                                            {method === 'card' && <CreditCard size={32} />}
                                            {method === 'boleto' && <FileText size={32} />}
                                            <span className="uppercase">{method === 'pix' ? 'PIX' : method === 'card' ? 'Cartão' : 'Boleto'}</span>
                                        </button>
                                    ))}
                                </div>

                                {formData.paymentMethod === 'card' && (
                                    <div className="bg-slate-50 p-6 rounded-3xl space-y-6">
                                        <input type="text" name="number" value={cardData.number} onChange={handleCardChange} className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-medium" placeholder="0000 0000 0000 0000" maxLength={19} />
                                        <input type="text" name="holderName" value={cardData.holderName} onChange={handleCardChange} className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-medium" placeholder="Ex: JOAO SOUZA" />
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="flex gap-4">
                                                <input type="text" name="expiryMonth" value={cardData.expiryMonth} onChange={handleCardChange} className="w-full px-4 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-medium text-center" placeholder="MM" maxLength={2} />
                                                <input type="text" name="expiryYear" value={cardData.expiryYear} onChange={handleCardChange} className="w-full px-4 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-medium text-center" placeholder="AAAA" maxLength={4} />
                                            </div>
                                            <input type="text" name="ccv" value={cardData.ccv} onChange={handleCardChange} className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-medium" placeholder="CVV" maxLength={4} />
                                        </div>
                                    </div>
                                )}

                                {paymentResult?.processing && (
                                    <div className="bg-blue-50 p-8 rounded-3xl text-center space-y-4">
                                        <Loader2 className="animate-spin text-blue-600 mx-auto" size={48} />
                                        <p className="text-blue-900 font-bold">Processando Pagamento...</p>
                                    </div>
                                )}

                                <div className="pt-6 flex justify-between items-center">
                                    <button onClick={() => setStep(2)} className="text-slate-500 font-bold px-6 py-4 flex items-center gap-2"><ArrowLeft size={20} /> Voltar</button>
                                    <button onClick={handlePayment} disabled={loading} className="bg-[#4ADE80] text-white px-10 py-5 rounded-2xl font-black text-lg shadow-xl hover:-translate-y-1 flex items-center gap-3">
                                        {loading ? <Loader2 className="animate-spin" /> : <>Finalizar Assinatura <ArrowRight size={24} /></>}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-white rounded-[32px] shadow-2xl border border-slate-100 sticky top-28 overflow-hidden">
                            <div className="p-8">
                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2"><FileText size={20} className="text-[#7B61FF]" /> Resumo</h3>
                                <div className="bg-[#7B61FF] rounded-[24px] p-8 text-white space-y-2 relative overflow-hidden shadow-lg">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                                    <span className="text-xs font-black uppercase tracking-widest opacity-80 block">Plano Selecionado</span>
                                    <h4 className="text-3xl font-black tracking-tight">{plan.name}</h4>
                                    <div className="flex items-baseline gap-1 mt-4">
                                        {(plan as any).isTrial ? (
                                            <span className="text-2xl font-black">Teste Grátis (7 dias)</span>
                                        ) : (
                                            <>
                                                <span className="text-sm font-bold opacity-80">R$</span>
                                                <span className="text-5xl font-black tracking-tighter">{price.toFixed(2).replace('.', ',')}</span>
                                                <span className="text-sm font-bold opacity-80">/{billingCycle === 'annually' ? 'ano' : 'mês'}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="bg-slate-50 p-6 flex gap-4 items-start border-t border-slate-100">
                                <ShieldCheck size={24} className="text-[#7B61FF] shrink-0" />
                                <p className="text-xs text-slate-600 font-medium"><strong>Garantia incondicional:</strong> 7 dias para testar ou seu dinheiro de volta.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};
