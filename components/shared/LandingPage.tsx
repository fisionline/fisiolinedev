import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, MessageCircle, ArrowRight, Check, CreditCard, QrCode, ShieldCheck, X, CheckCircle2, Cloud, MapPin, FileText, User as UserIcon, Lock, ChevronDown, Star, Phone, Activity, Search, Video, Mail, Calendar, Clipboard, Monitor, DollarSign, Zap, Menu, Shield, LayoutList } from 'lucide-react';
import { PlanDetailsModal } from '../plans/PlanDetailsModal';
import { CheckoutWizard } from '../financial/CheckoutWizard';
import { supabase } from '../../supabaseClient';

// --- Componente de Contador Animado ---
const Counter: React.FC<{ end: number; duration?: number; suffix?: string; prefix?: string }> = ({ end, duration = 2000, suffix = "", prefix = "" }) => {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [isVisible, end, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}{count.toLocaleString('pt-BR')}{suffix}
    </span>
  );
};

// --- Utilitário de Animação ao Rolar ---
const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className = "" }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`transition-all duration-1000 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}>
      {children}
    </div>
  );
};

// --- Componente de FAQ (Accordion) ---
const FaqItem: React.FC<{ question: string; answer: string }> = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-gray-200">
      <button onClick={() => setIsOpen(!isOpen)} className="w-full py-5 flex items-center justify-between text-left hover:text-[#7B61FF] transition-colors group">
        <span className="font-medium text-slate-700 group-hover:text-[#7B61FF]">{question}</span>
        <ChevronDown size={20} className={`text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#7B61FF]' : ''}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100 pb-5' : 'max-h-0 opacity-0'}`}>
        <p className="text-slate-500 font-normal leading-relaxed text-sm">{answer}</p>
      </div>
    </div>
  );
};

// --- Componente de Modal de Vídeo ---
const VideoModal: React.FC<{ isOpen: boolean; onClose: () => void; videoId: string }> = ({ isOpen, onClose, videoId }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8 animate-fadeIn">
      <div
        className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm cursor-pointer"
        onClick={onClose}
      />
      <div className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full backdrop-blur-md transition-all border border-white/10"
        >
          <X size={24} />
        </button>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
          title="Vídeo de Demonstração"
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
};

// --- Componente de Modal de Detalhes da Funcionalidade ---
interface FeatureDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  feature: {
    title: string;
    description: string;
    icon: React.ReactNode;
    longDescription: string;
    benefits: string[];
    image: string;
  } | null;
  onSubscribe: () => void;
}

const FeatureDetailsModal: React.FC<FeatureDetailsModalProps> = ({ isOpen, onClose, feature, onSubscribe }) => {
  if (!isOpen || !feature) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8 animate-fadeIn">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-3xl rounded-2xl overflow-hidden shadow-xl flex flex-col max-h-[95vh] border border-slate-200">
        <div className="p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-[#7B61FF] rounded-xl">
              {feature.icon}
            </div>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{feature.title}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900 p-2 hover:bg-slate-50 rounded-lg transition-all">
            <X size={24} />
          </button>
        </div>
        <div className="p-8 overflow-y-auto space-y-8 flex-1">
          <img src={feature.image} alt={feature.title} className="w-full rounded-xl shadow-sm border border-slate-200" />
          <div className="space-y-4">
            <h4 className="text-xs font-black text-[#7B61FF] uppercase tracking-widest">Sobre a funcionalidade</h4>
            <p className="text-slate-600 leading-relaxed text-lg font-normal">{feature.longDescription}</p>
          </div>
          <div className="space-y-4">
            <h4 className="text-xs font-black text-[#7B61FF] uppercase tracking-widest">Principais Benefícios</h4>
            <ul className="grid md:grid-cols-2 gap-4">
              {feature.benefits.map((benefit, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-600 font-normal">
                  <div className="bg-emerald-50 text-emerald-500 p-1 rounded-lg shrink-0 mt-0.5"><Check size={14} /></div>
                  <span className="text-sm">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <p className="text-[#7B61FF] font-bold text-xl">Experimente grátis!</p>
              <p className="text-slate-600 text-sm font-medium">Teste todas as funções sem compromisso por uma semana.</p>
            </div>
            <button
              onClick={() => { onSubscribe(); onClose(); }}
              className="bg-[#7B61FF] text-white px-8 py-3 rounded-lg font-bold text-lg hover:bg-[#6A51E6] transition-all shadow-sm whitespace-nowrap active:scale-95"
            >
              Assinar Agora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};



export interface Plan {
  id: string | number;
  name: string;
  description: string;
  monthlyPrice?: number;
  annualPrice?: number;
  price?: number; // Dynamic price for selected cycle
  cycle?: string; // DB cycle value: MONTHLY, YEARLY, SEMIANNUALLY
  features: string[];
  color: string;
  icon: React.ReactNode;
  recommended?: boolean;
}



const FEATURES_DATA = [
  {
    title: 'Agenda Inteligente',
    description: 'Controle as faltas e agendamentos dos pacientes de forma prática e simples.',
    icon: <Calendar size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/cdn-cgi/image/w=768,h=930,f=auto,dpr=1.25,fit=contain/f1699620189190x805597134432221000/Frame%204%20%287%29.png",
    longDescription: 'A Fisionline conta com uma agenda inteligente e intuitiva para trazer facilidade e comodidade no seu dia a dia. Tenha uma visão geral de seus pacientes agendados no dia, confirme a presença e faça a evolução do atendimento de forma fluida.',
    benefits: ['Confirmação automática via WhatsApp', 'Redução de faltas em até 40%', 'Visão diária, semanal e mensal', 'Filtro por profissional e sala']
  },
  {
    title: 'Prontuário Eletrônico',
    description: 'Abandone a papelada e registre evoluções com total segurança e conformidade.',
    icon: <Clipboard size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1699621740223x209495995347055420/PSD.png",
    longDescription: 'Registre as evoluções e avaliações online com muito mais segurança e praticidade. Através da Fisionline, você registra todas as informações seguindo as normas do CREFITO. Tudo fica armazenado na nuvem e pode ser acessado de qualquer local.',
    benefits: ['Assinatura digital integrada', 'Modelos de anamnese editáveis', 'Segurança total de dados (LGPD)', 'Histórico completo do paciente']
  },
  {
    title: 'Página na Clínica',
    description: 'Uma página online aumenta a visibilidade da clínica na internet para novos pacientes.',
    icon: <Monitor size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1699625470593x501971608680087360/Group%20%281%29.png",
    longDescription: 'Uma página online profissional aumenta a visibilidade da clínica na internet, permitindo que pacientes em potencial encontrem seus serviços, localização e agendem horários diretamente pelo Google.',
    benefits: ['SEO otimizado para buscadores', 'Botão de agendamento direto', 'Galeria de fotos e localização', 'Depoimentos de pacientes integrados']
  },
  {
    title: 'Teleconsulta Integrada',
    description: 'Atenda seus pacientes à distância com total segurança e praticidade.',
    icon: <Video size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1699623903749x266234176257701860/slim-woman-doing-exercises-for-legs-with-elastic-b-2022-12-22-20-08-34-utc.png",
    longDescription: 'Realize atendimentos remotos através de uma plataforma de vídeo segura e integrada. Tenha acesso ao prontuário do paciente durante a chamada, facilitando a evolução e prescrição em tempo real.',
    benefits: ['Criptografia de ponta a ponta', 'Sem necessidade de instalação', 'Chat e compartilhamento de tela', 'Integração imediata com prontuário']
  },
  {
    title: 'Controle Financeiro',
    description: 'Aumente a rentabilidade da sua clínica com uma gestão contábil integrada.',
    icon: <DollarSign size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1699625045497x487067902186586900/Laptop%2002.png",
    longDescription: 'Tenha a gestão contábil completa integrada a agenda. Controle lançamentos, mensalidades, sessões realizadas e comissões de profissionais de forma automatizada e transparente.',
    benefits: ['Fluxo de caixa em tempo real', 'Relatórios de faturamento', 'Gestão de pacotes e sessões', 'Controle de despesas fixas e variáveis']
  },
  {
    title: 'ZapFisio Automação',
    description: 'Lembretes automáticos e comunicação ágil com seus pacientes via WhatsApp.',
    icon: <Zap size={24} />,
    image: "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1768579396252x575775247060694900/celular-whatsapp.webp?_gl=1*16hzl6k*_gcl_au*MTA4ODUyNzc0MS4xNzYxNjAwNjE1*_ga*MjEwODI0NzcwOS4xNzI0NzY1ODQ1*_ga_BFPVR2DEE2*czE3Njg1NzcyODAkbzQxMCRnMSR0MTc2ODU4MzAwNSRqMTgkbDAkaDA.",
    longDescription: 'Reduza drasticamente as faltas enviando lembretes automáticos pelo WhatsApp. Mantenha seus pacientes engajados com mensagens de aniversário e pós-atendimento totalmente personalizáveis.',
    benefits: ['Envio automático de lembretes', 'Confirmação via chat integrada', 'Mensagens de boas-vindas', 'Filtros inteligentes de destinatários']
  }
];


export const LandingPage: React.FC<{ onLoginClick: () => void }> = ({ onLoginClick }) => {
  const [fetchedPlans, setFetchedPlans] = useState<any[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [errorPlan, setErrorPlan] = useState(false);
  const [userSession, setUserSession] = useState<any>(null); // Armazena credenciais para login posterior

  const loadPlans = async () => {
    setLoadingPlans(true);
    setErrorPlan(false);
    try {
      const { data, error } = await supabase
        .from('PLANOS')
        .select('*')
        .eq('planosAtivo', true)
        .order('planosValor', { ascending: true });

      if (error) {
        console.error('Supabase error fetching plans:', error);
        setErrorPlan(true);
      } else {
        console.log('[LandingPage] Fetched plans from Supabase:', data?.length, data);
        setFetchedPlans(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch plans from Supabase', err);
      setErrorPlan(true);
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const processedPlans: Plan[] = useMemo(() => {
    if (fetchedPlans.length === 0) return [];

    // Distinct internal names to identify plan groups
    const uniqueTypes = Array.from(new Set(fetchedPlans.map((p: any) => p.planosInterno)));

    // Formatting helper
    const formatName = (name: string) => {
      if (!name) return '';
      return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    };

    const plans = uniqueTypes.map((type: any) => {
      // Find Monthly and Yearly variants in the flat DB list
      // Note: 'planosCiclo' might be 'MONTHLY', 'YEARLY', 'SEMIANNUALLY'
      const monthlyVariant = fetchedPlans.find((p: any) => p.planosInterno === type && (p.planosCiclo === 'MONTHLY' || p.planosMensal === true));
      const yearlyVariant = fetchedPlans.find((p: any) => p.planosInterno === type && (p.planosCiclo === 'YEARLY' || (p.planosCiclo === undefined && p.planosMensal === false))); // Fallback if old schema

      // We need at least one variant to show the plan
      const baseData = monthlyVariant || yearlyVariant;
      if (!baseData) return null;

      // Styling based on Internal Name (Hardcoded for aesthetics correctness)
      let style = { color: 'bg-slate-100 text-slate-600', icon: <Shield size={24} /> };
      const typeUpper = type.toUpperCase();
      if (typeUpper === 'PROFISSIONAL') {
        style = { color: 'bg-slate-100 text-slate-600', icon: <Shield size={24} /> };
      } else if (typeUpper === 'PREMIUM') {
        style = { color: 'bg-[#7B61FF] text-white', icon: <Star size={24} /> };
      } else if (typeUpper === 'PRIME') {
        style = { color: 'bg-slate-800 text-white', icon: <ShieldCheck size={24} /> };
      }

      const features = baseData.planosBeneficios && typeof baseData.planosBeneficios === 'string'
        ? baseData.planosBeneficios.split(',').map((s: string) => s.trim())
        : [];

      return {
        id: type.toLowerCase(), // UI selection ID
        name: formatName(type),
        description: baseData.planosDescricao || '',
        // Store both full objects to pass to checkout
        monthlyVariant: monthlyVariant || null,
        yearlyVariant: yearlyVariant || null,

        // Prices for display
        monthlyPrice: monthlyVariant ? Number(monthlyVariant.planosValor) : 0,
        // Annual price stored as TOTAL value in DB. Calculate effective monthly cost.
        annualPriceTotal: yearlyVariant ? Number(yearlyVariant.planosValor) : 0,
        annualPrice: yearlyVariant ? Number(yearlyVariant.planosValor) / 12 : 0,

        features,
        color: style.color,
        icon: style.icon,
        recommended: baseData.recomendado === true
      };
    }).filter(p => p !== null) as any[];

    // Sort by price (cheapest monthly first)
    return plans.sort((a, b) => a.monthlyPrice - b.monthlyPrice);
  }, [fetchedPlans]);

  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card' | 'boleto'>('pix');
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<typeof FEATURES_DATA[0] | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('annually');
  const [selectedPlanDetails, setSelectedPlanDetails] = useState<any | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Helper para Scroll Suave com Offset para o Header Fixo
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
    setIsMobileMenuOpen(false);
  };

  const handleOpenCheckout = (uiPlan: any, isTrial = false) => {
    // Determine which DB plan object to use based on current cycle toggle
    // If user selected Annual but no annual variant exists, fallback to monthly? Or separate logic?
    // User interface usually hides cycle switcher if not available, but here we have global switcher.

    let dbPlanToUse = billingCycle === 'annually' ? uiPlan.yearlyVariant : uiPlan.monthlyVariant;

    // Fallback: If selected cycle unavailable for this plan, try the other.
    if (!dbPlanToUse) {
      dbPlanToUse = uiPlan.monthlyVariant || uiPlan.yearlyVariant;
      // Optionally warn user or auto-switch cycle UI? 
      // For now, silently using available one.
    }

    if (!dbPlanToUse) {
      alert("Este plano não está disponível no momento.");
      return;
    }

    // Map DB object to format expected by CheckoutWizard (or update CheckoutWizard to take DB object)
    // CheckoutWizard expects: { id, name, price, ... }
    // We pass the DB PLAN object.
    const checkoutPlanData = {
      id: dbPlanToUse.id, // THE REAL DB ID
      name: uiPlan.name,
      price: dbPlanToUse.planosValor,
      description: uiPlan.description,
      cycle: dbPlanToUse.planosCiclo,
      isTrial,
      monthlyPrice: uiPlan.monthlyPrice,
      annualPrice: uiPlan.annualPriceTotal
    };

    setSelectedPlan(checkoutPlanData);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const logoUrl = "/logo.png";
  const dashboardMockup = "https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/f1698885648967x938667414879688700/Frame%202%20%283%29.png";

  const handleFinalize = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubscribed(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const getDisplayPrice = (plan: any) => {
    // Display the EXACT price from database based on toggle
    if (billingCycle === 'annually' && plan.yearlyVariant) {
      return Number(plan.yearlyVariant.planosValor).toFixed(2).replace('.', ',');
    }
    return Number(plan.monthlyVariant?.planosValor || 0).toFixed(2).replace('.', ',');
  };

  // --- TELA DE CHECKOUT ---
  if (selectedPlan && !isSubscribed) {
    return (
      <CheckoutWizard
        plan={selectedPlan as any}
        billingCycle={billingCycle}
        onClose={() => setSelectedPlan(null)}
        onSuccess={(credentials) => {
          setUserSession(credentials);
          setIsSubscribed(true);
        }}
      />
    );
  }


  // --- TELA DE SUCESSO ---
  if (isSubscribed) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 animate-fadeIn font-['Inter']">
        <div className="max-w-xl w-full bg-white rounded-2xl shadow-lg p-12 text-center space-y-8 border border-slate-200">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto ring-4 ring-emerald-50/50">
            <CheckCircle2 size={48} strokeWidth={2.5} className="animate-bounce" />
          </div>
          <div className="space-y-4">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Tudo pronto!</h1>
            <p className="text-lg text-slate-600 font-normal leading-relaxed">Sua assinatura foi processada. Bem-vindo(a) à Fisionline!</p>
          </div>
          <button onClick={async () => {
            // Faz login se houver credenciais salvas
            if (userSession?.email && userSession?.password) {
              await supabase.auth.signInWithPassword({
                email: userSession.email,
                password: userSession.password
              });
            }
            onLoginClick();
          }} className="w-full bg-[#7B61FF] text-white py-4 rounded-lg font-bold text-lg hover:bg-[#6A51E6] shadow-sm transition-all">Acessar Painel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-['Inter'] selection:bg-indigo-100 selection:text-[#7B61FF]">

      <VideoModal isOpen={isVideoModalOpen} onClose={() => setIsVideoModalOpen(false)} videoId="u_D5_zr43Ig" />

      <FeatureDetailsModal
        isOpen={!!selectedFeature}
        onClose={() => setSelectedFeature(null)}
        feature={selectedFeature}
        onSubscribe={() => {
          scrollToSection('planos');
        }}
      />

      <PlanDetailsModal
        isOpen={!!selectedPlanDetails}
        onClose={() => setSelectedPlanDetails(null)}
        plan={selectedPlanDetails}
        cycle={billingCycle}
        onCheckout={() => {
          if (selectedPlanDetails) {
            handleOpenCheckout(selectedPlanDetails);
            setSelectedPlanDetails(null);
          }
        }}
      />

      {/* Menu Responsivo - Sempre Branco conforme solicitado */}
      <header className="fixed top-0 left-0 right-0 z-[100] h-20 bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-12">
            <img src={logoUrl} alt="Logo" className="h-10 cursor-pointer hover:opacity-80 transition-opacity" onClick={scrollToTop} />
            <nav className="hidden md:flex items-center gap-10 text-slate-500 font-semibold text-sm">
              <a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Funcionalidades</a>
              <a onClick={(e) => { e.preventDefault(); scrollToSection('planos'); }} href="#planos" className="hover:text-[#7B61FF] transition-colors">Planos</a>
              <a onClick={(e) => { e.preventDefault(); scrollToSection('depoimentos'); }} href="#depoimentos" className="hover:text-[#7B61FF] transition-colors">Depoimentos</a>
              <a onClick={(e) => { e.preventDefault(); scrollToSection('faq'); }} href="#faq" className="hover:text-[#7B61FF] transition-colors">Dúvidas</a>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-4">
              {/* Botão de Login Destacado no Desktop */}
              <button data-testid="login-button-desktop" onClick={onLoginClick} className="bg-[#7B61FF] text-white px-8 py-2.5 rounded-lg font-bold text-sm hover:bg-[#6A51E6] transition-all shadow-sm">Login</button>
            </div>
            {/* Hamburger Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
            >
              {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        <div className={`fixed inset-0 top-20 bg-white z-[90] transition-all duration-300 md:hidden flex flex-col ${isMobileMenuOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
          <nav className="flex flex-col p-8 space-y-6">
            <a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="text-2xl font-black text-slate-800 hover:text-[#7B61FF]">Funcionalidades</a>
            <a onClick={(e) => { e.preventDefault(); scrollToSection('planos'); }} href="#planos" className="text-2xl font-black text-slate-800 hover:text-[#7B61FF]">Planos</a>
            <a onClick={(e) => { e.preventDefault(); scrollToSection('depoimentos'); }} href="#depoimentos" className="text-2xl font-black text-slate-800 hover:text-[#7B61FF]">Depoimentos</a>
            <a onClick={(e) => { e.preventDefault(); scrollToSection('faq'); }} href="#faq" className="text-2xl font-black text-slate-800 hover:text-[#7B61FF]">Dúvidas</a>

            <div className="pt-8 flex flex-col gap-4">
              {/* Botão de Login Destacado no Mobile */}
              <button onClick={() => { setIsMobileMenuOpen(false); onLoginClick(); }} className="w-full py-4 rounded-2xl bg-[#7B61FF] text-white font-black text-lg shadow-xl shadow-indigo-100">Login</button>
            </div>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-48 pb-32 px-6 overflow-hidden bg-white">
        <div className="max-w-5xl mx-auto text-center space-y-10 relative z-10">
          <Reveal>
            <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 leading-[1.1] tracking-tight px-4">
              A plataforma criada para gestão da sua clínica de fisioterapia ou estúdio de Pilates.
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="text-lg md:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed font-normal px-4">
              Nossa plataforma oferece uma solução abrangente e inovadora para otimizar a administração e o crescimento de clínicas de fisioterapia e estúdios de Pilates.
            </p>
          </Reveal>
          <Reveal delay={400}>
            <button onClick={() => setIsVideoModalOpen(true)} className="inline-flex items-center gap-3 bg-[#7B61FF] text-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-[#6A51E6] transition-all shadow-md group active:scale-95">
              <Play size={20} fill="currentColor" className="ml-1" />
              vídeo de demonstração
            </button>
          </Reveal>
          <Reveal delay={600} className="mt-16">
            <img src={dashboardMockup} alt="Mockup" className="w-full max-w-6xl mx-auto drop-shadow-2xl px-2 border border-slate-200/50 rounded-xl" />
          </Reveal>
        </div>
      </section>

      {/* Funcionalidades - Layout Responsivo Adaptado */}
      <section id="funcionalidades" className="py-20 md:py-32 px-6 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-24 md:space-y-40">
          <div className="text-center space-y-4 mb-20 md:mb-32">
            <Reveal>
              <span className="bg-indigo-50 text-[#7B61FF] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest">Funcionalidades</span>
              <h2 className="text-3xl md:text-5xl font-black text-slate-800 mt-6 tracking-tight">Potencialize sua gestão clínica</h2>
              <p className="text-slate-500 font-normal text-lg md:text-xl max-w-2xl mx-auto mt-6">Recursos inteligentes desenvolvidos para otimizar seu tempo e encantar seus pacientes.</p>
            </Reveal>
          </div>

          <div className="space-y-20 md:space-y-24">
            {FEATURES_DATA.map((feature, i) => (
              <Reveal key={i} delay={i * 100}>
                <div className={`bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md p-6 md:p-16 lg:p-20 flex flex-col ${i % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'} items-center gap-10 md:gap-20 group transition-all duration-700`}>
                  {/* Content Side */}
                  <div className="flex-1 space-y-6 md:space-y-8 text-center lg:text-left">
                    <div className="inline-flex p-4 bg-indigo-50 text-[#7B61FF] rounded-2xl group-hover:bg-[#7B61FF] group-hover:text-white transition-all duration-300">
                      {feature.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl md:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-4 group-hover:text-[#7B61FF] transition-colors duration-500">
                        {feature.title}
                      </h3>
                      <p className="text-slate-600 text-base md:text-lg leading-relaxed font-normal">
                        {feature.description}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedFeature(feature)}
                      className="group/btn inline-flex items-center gap-3 text-[#7B61FF] font-bold text-lg hover:gap-5 transition-all duration-300"
                    >
                      Saiba mais detalhes <ArrowRight size={22} className="group-hover/btn:translate-x-2 transition-transform" />
                    </button>
                  </div>

                  {/* Image Side */}
                  <div className="flex-1 w-full">
                    <div className="relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-slate-50">
                      <img src={feature.image} alt={feature.title} className="w-full h-auto object-cover" />
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Stats - Faixa Roxa com Números Brancos Animados */}
      <section className="py-24 bg-[#7B61FF] border-y border-[#6A51E6] px-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -ml-32 -mb-32"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <Reveal className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">Junte-se a comunidade Fisionline</h2>
            <p className="text-indigo-100 font-medium max-w-2xl mx-auto text-sm md:text-base px-4">A cada mês centenas de novos profissionais estão aderindo a forma inteligente de gerir seus negócios.</p>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 text-center">
            <div className="space-y-2">
              <p className="text-3xl md:text-5xl font-black text-white tracking-tighter">
                + <Counter end={2500} />
              </p>
              <p className="text-indigo-200 font-black text-[10px] md:text-xs uppercase tracking-widest">Fisioterapeutas</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl md:text-5xl font-black text-white tracking-tighter">
                + <Counter end={1705} />
              </p>
              <p className="text-indigo-200 font-black text-[10px] md:text-xs uppercase tracking-widest">Clínicas</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl md:text-5xl font-black text-white tracking-tighter">
                + <Counter end={1000000} duration={3000} />
              </p>
              <p className="text-indigo-200 font-black text-[10px] md:text-xs uppercase tracking-widest">Agendamentos</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl md:text-5xl font-black text-white tracking-tighter">
                + <Counter end={14000} />
              </p>
              <p className="text-indigo-200 font-black text-[10px] md:text-xs uppercase tracking-widest">Pacientes</p>
            </div>
          </div>
        </div>
      </section>

      {/* Seção de Planos com Seletor de Ciclo */}
      <section id="planos" className="py-20 md:py-32 px-6 bg-slate-50/30">
        <div className="max-w-7xl mx-auto">
          {/* Header de Preços */}
          <Reveal className="text-center space-y-4 mb-16">
            <span className="bg-indigo-50 text-[#7B61FF] px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest inline-block border border-indigo-100/50">Preços</span>
            <h2 className="text-3xl md:text-5xl font-black text-slate-800 mt-4 tracking-tight leading-tight">O plano ideal para sua clínica</h2>
            <p className="text-slate-500 font-normal text-lg md:text-xl max-w-3xl mx-auto px-4">
              Escolha a melhor solução para automatizar seus processos e focar no que realmente importa: seus pacientes.
            </p>
          </Reveal>

          {/* Seletor de Periodicidade */}
          <Reveal delay={200} className="flex justify-center mb-16">
            <div className="flex items-center justify-center gap-4 mt-10">
              <span className={`text-sm font-bold ${billingCycle === 'monthly' ? 'text-slate-900' : 'text-slate-400'}`}>Mensal</span>
              <button
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annually' : 'monthly')}
                className="w-16 h-8 bg-slate-200 rounded-full p-1 relative transition-all"
              >
                <div className={`w-6 h-6 bg-[#7B61FF] rounded-full shadow-md transition-all transform ${billingCycle === 'annually' ? 'translate-x-8' : 'translate-x-0'}`}></div>
              </button>
              <span className={`text-sm font-bold ${billingCycle === 'annually' ? 'text-slate-900' : 'text-slate-400'}`}>Anual</span>
            </div>
          </Reveal>

          {/* Grid de Cards */}
          {/* Grid de Cards */}
          {loadingPlans ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#7B61FF]"></div>
            </div>
          ) : errorPlan ? (
            <div className="flex flex-col items-center justify-center py-16 bg-red-50 rounded-3xl border border-red-100">
              <ShieldCheck size={48} className="text-red-400 mb-4" />
              <h3 className="text-xl font-bold text-red-600 mb-2">Erro ao carregar planos</h3>
              <p className="text-red-500 mb-6 text-center max-w-md">Não foi possível conectar ao servidor. Por favor, verifique sua conexão e tente novamente.</p>
              <button
                onClick={loadPlans}
                className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg active:scale-95 flex items-center gap-2"
              >
                Tentar Novamente
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {processedPlans.map((plan, i) => (
                <Reveal key={plan.id} delay={i * 200} className="h-full">
                  <div className={`h-full flex flex-col p-10 rounded-3xl border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${plan.recommended ? 'border-[#7B61FF] bg-white ring-4 ring-indigo-50/50 shadow-md' : 'border-slate-200 bg-white shadow-sm'}`}>
                    {plan.recommended && (
                      <div className="self-start -mt-14 mb-8 bg-[#7B61FF] text-white px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest shadow-md">
                        Mais Popular
                      </div>
                    )}
                    {/* Icon and Name */}
                    <div className="flex items-center justify-between mb-8">
                      <div className={`p-4 rounded-xl ${plan.color}`}>
                        {plan.icon}
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900">{plan.name}</h3>
                    </div>

                    <p className="text-slate-500 text-sm mb-10 min-h-[40px] font-medium leading-relaxed">{plan.description}</p>

                    <div className="mb-10">
                      <div className="flex items-baseline gap-1">
                        <span className="text-slate-400 text-lg font-bold">R$</span>
                        <span className="text-5xl font-black text-slate-900 tracking-tighter">
                          {getDisplayPrice(plan)}
                        </span>
                        <span className="text-slate-400 text-sm font-bold">{billingCycle === 'annually' ? '/ano' : '/mês'}</span>
                      </div>
                    </div>

                    <ul className="space-y-4 mb-12 flex-1">
                      {plan.features.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-slate-600 font-medium">
                          <CheckCircle2 size={18} className="text-[#7B61FF] shrink-0 mt-0.5" />
                          <span className="text-sm">{f}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="space-y-3 mt-auto">
                      <button
                        onClick={() => handleOpenCheckout(plan, true)}
                        className="w-full py-4 rounded-lg font-bold text-base bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm transition-all flex items-center justify-center gap-2"
                      >
                        <span className="bg-white/20 p-1 rounded-full"><Zap size={16} fill="white" /></span>
                        TESTE GRÁTIS
                      </button>
                      <button
                        onClick={() => handleOpenCheckout(plan, false)}
                        className={`w-full py-4 rounded-lg font-bold text-base transition-all ${plan.recommended ? 'bg-[#7B61FF] text-white hover:bg-[#6A51E6] shadow-md' : 'bg-slate-50 text-slate-900 hover:bg-slate-100 hover:text-[#7B61FF] border border-slate-200'}`}
                      >
                        Assinar Agora
                      </button>
                      <button
                        onClick={() => setSelectedPlanDetails(plan)}
                        className="w-full py-4 rounded-lg font-medium text-sm transition-all text-slate-500 hover:text-[#7B61FF] hover:bg-indigo-50 flex items-center justify-center gap-2"
                      >
                        <LayoutList size={18} /> Detalhes do plano
                      </button>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          )}

        </div>
      </section>

      {/* Depoimentos */}
      < section id="depoimentos" className="py-20 md:py-32 bg-slate-50/50 px-6" >
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-16 md:mb-24 space-y-4">
            <span className="bg-indigo-50 text-[#7B61FF] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest">Depoimentos</span>
            <h2 className="text-3xl md:text-5xl font-black text-slate-800 mt-6 tracking-tight">O que estão falando sobre a Fisionline</h2>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
            {[
              { name: "Letícia Fernandes Moraes", text: "A fisionline salvou minha rotina... Antes eu deixava uma pasta por paciente em meu computador, a agenda em outro aplicativo... Agora eu tenho tudo em um só lugar.", img: "https://randomuser.me/api/portraits/women/44.jpg" },
              { name: "Eduardo Álvaro da Rocha", text: "Meu perfil profissional divulgado e tenho a possibilidade de ser encontrado por pacientes... Escolhi a Fisionline como parceira aqui do consultório.", img: "https://randomuser.me/api/portraits/men/32.jpg" },
              { name: "Luciana N. Toledo", text: "...nos proporcionaram mais praticidade ao avaliar os pacientes. A praticidade ao agendar os agendamentos. Foi o diferencial!", img: "https://randomuser.me/api/portraits/women/68.jpg" }
            ].map((d, i) => (
              <Reveal key={i} delay={i * 200} className="bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-500 space-y-6 md:space-y-8 flex flex-col">
                <div className="flex gap-1 text-amber-400"><Star size={16} fill="currentColor" /><Star size={16} fill="currentColor" /><Star size={16} fill="currentColor" /><Star size={16} fill="currentColor" /><Star size={16} fill="currentColor" /></div>
                <p className="text-slate-600 font-normal leading-relaxed text-base md:text-lg italic flex-1">"{d.text}"</p>
                <div className="flex items-center gap-4 md:gap-5 border-t border-slate-100 pt-6 md:pt-8">
                  <img src={d.img} className="w-12 h-12 md:w-14 md:h-14 rounded-full border-2 border-slate-100 shadow-sm" alt={d.name} />
                  <div>
                    <p className="font-bold text-slate-900 text-sm md:text-base">{d.name}</p>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Cliente Fisionline</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section >

      {/* FAQ */}
      < section id="faq" className="py-20 md:py-32 px-6" >
        <div className="max-w-4xl mx-auto">
          <Reveal className="text-center mb-16 md:mb-20 space-y-4">
            <span className="bg-indigo-50 text-[#7B61FF] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest">Dúvidas Frequentes</span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-800 mt-6 tracking-tight">Ainda tem alguma dúvida?</h2>
          </Reveal>
          <Reveal className="space-y-4">
            <FaqItem question="Como o sistema pode beneficiar minha clínica?" answer="Centralização de informações, controle de agenda em tempo real, redução de faltas via ZapFisio e prontuário em conformidade com o CREFITO. Você economiza tempo e melhora a experiência do paciente." />
            <FaqItem question="Posso testar o sistema antes de comprar?" answer="Sim! Oferecemos 7 dias de teste gratuito com acesso a todas as funcionalidades do plano Premium para você validar o sistema na prática." />
            <FaqItem question="O sistema atende fisioterapia e pilates?" answer="Sim, temos módulos específicos para ambas as áreas, com anamneses adaptadas, controle de pacotes de Pilates e evolução clínica para Fisioterapia." />
            <FaqItem question="É seguro armazenar dados dos pacientes na nuvem?" answer="Totalmente. Utilizamos servidores de alta performance com criptografia de ponta a ponta e backups diários, em total conformidade com a LGPD e normas do CREFITO." />
            <FaqItem question="O sistema oferece suporte técnico?" answer="Sim, nossa equipe está disponível via WhatsApp e e-mail de segunda a sexta para auxiliar você em qualquer necessidade técnica ou de configuração." />
          </Reveal>
        </div>
      </section >

      {/* Footer */}
      < footer className="bg-white pt-16 md:pt-24 text-slate-700 overflow-hidden relative border-t border-slate-100" >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-12 pb-16 md:pb-24">

          {/* Coluna 1: Logo e Descrição */}
          <div className="lg:col-span-1 space-y-6">
            <div className="cursor-pointer" onClick={scrollToTop}>
              <img src={logoUrl} alt="Fisionline" className="h-10" />
            </div>
            <p className="text-slate-500 text-sm leading-relaxed font-normal">
              Nosso Sistema de Gestão Completo para Fisioterapia e Pilates oferece uma solução abrangente e inovadora para otimizar a administração e o crescimento de clínicas de fisioterapia e estúdios de Pilates.
            </p>
          </div>

          {/* Coluna 2: Fisionline */}
          <div className="space-y-4 md:space-y-6">
            <h4 className="font-semibold text-[#7B61FF] text-base">Fisionline</h4>
            <ul className="space-y-3 md:space-y-4 text-slate-600 font-normal text-sm">
              <li><a href="#" className="hover:text-[#7B61FF] transition-colors">Sobre nós</a></li>
              <li><a href="#" className="hover:text-[#7B61FF] transition-colors">Visite nosso blog</a></li>
            </ul>
          </div>

          {/* Coluna 3: Funcionalidades */}
          <div className="space-y-4 md:space-y-6">
            <h4 className="font-semibold text-[#7B61FF] text-base">Funcionalidades</h4>
            <ul className="space-y-3 md:space-y-4 text-slate-600 font-normal text-sm">
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Agenda inteligente</a></li>
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Prontuário online</a></li>
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Pagina na Clínica</a></li>
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Controle Financeiro</a></li>
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('funcionalidades'); }} href="#funcionalidades" className="hover:text-[#7B61FF] transition-colors">Teleconsulta</a></li>
            </ul>
          </div>

          {/* Coluna 4: Ajuda */}
          <div className="space-y-4 md:space-y-6">
            <h4 className="font-semibold text-[#7B61FF] text-base">Ajuda</h4>
            <ul className="space-y-3 md:space-y-4 text-slate-600 font-normal text-sm">
              <li><a onClick={(e) => { e.preventDefault(); scrollToSection('faq'); }} href="#faq" className="hover:text-[#7B61FF] transition-colors">Central de ajuda</a></li>
            </ul>
          </div>

          {/* Coluna 5: Privacidade */}
          <div className="space-y-4 md:space-y-6">
            <h4 className="font-semibold text-[#7B61FF] text-base">Privacidade</h4>
            <ul className="space-y-3 md:space-y-4 text-slate-600 font-normal text-sm">
              <li><a href="#" className="hover:text-[#7B61FF] transition-colors">Política de privaciadades</a></li>
              <li><a href="#" className="hover:text-[#7B61FF] transition-colors">Política de cookies</a></li>
            </ul>
          </div>
        </div>

        {/* Barra de Direitos Reservados */}
        <div className="bg-[#7B61FF] py-6 md:py-8 text-center border-t border-white/10">
          <p className="text-white text-xs md:text-sm font-medium">
            © 2026 Fisionline. Todos os direitos reservados.
          </p>
        </div>
      </footer >

      {/* Floating WhatsApp - Adaptado para Mobile */}
      < a href="https://wa.me/554396570342" target="_blank" rel="noopener noreferrer" className="fixed bottom-6 right-6 md:bottom-10 md:right-10 flex flex-col items-center gap-1 group z-[60]" >
        <div className="bg-[#25D366] text-white p-3 md:p-4 rounded-full shadow-2xl transition-all duration-500 hover:scale-110 active:scale-95">
          <MessageCircle size={28} className="md:w-8 md:h-8" fill="currentColor" />
        </div>
        <span className="font-bold text-slate-900 text-[10px] md:text-xs tracking-tight bg-white/80 backdrop-blur-sm px-2 py-0.5 rounded-full shadow-sm">Dúvidas?</span>
      </a >
    </div >
  );
};