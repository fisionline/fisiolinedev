import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient';
import {
    Phone,
    MapPin,
    ChevronRight,
    ChevronLeft,
    Clock,
    User,
    Activity,
    Instagram,
    Facebook,
    Youtube,
    Linkedin,
    Calendar,
    Zap,
    CheckCircle2,
    Stethoscope,
    Brain,
    Wind,
    Share2,
    Search,
    X,
    Heart,
    MessageCircle,
    Users,
    Store,
    Smartphone,
    Play,
    Menu // Added Menu icon
} from 'lucide-react';

const HERO_IMAGES = [
    "https://images.unsplash.com/photo-1629909613654-28e377c37b09?q=80&w=2068&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?q=80&w=2091&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1579684385127-1ef15d508118?q=80&w=2080&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1516549655169-df83a092fc96?q=80&w=2070&auto=format&fit=crop"
];

const MOCK_SPECIALTIES = [
    { id: 1, nome: "Fisioterapia Ortopédica", descricao: "Tratamento especializado para dores musculares, lesões articulares e recuperação pós-cirúrgica. Focada em reabilitar funções motoras e aliviar quadros de dor crônica ou aguda, utilizando técnicas manuais e exercícios terapêuticos.", icon: "Activity" },
    { id: 2, nome: "Pilates Clínico", descricao: "Método focado no fortalecimento do core, melhora da postura e flexibilidade, com acompanhamento fisioterapêutico personalizado. Ideal para prevenção de lesões e reabilitação postural.", icon: "User" },
    { id: 3, nome: "Osteopatia", descricao: "Abordagem terapêutica manual que foca na relação entre estrutura e função do corpo, tratando a causa da dor e não apenas o sintoma. Indicada para dores na coluna, dores de cabeça e desequilíbrios posturais.", icon: "Brain" },
    { id: 4, nome: "Fisioterapia Esportiva", descricao: "Prevenção e tratamento de lesões em atletas amadores e profissionais, visando o retorno rápido e seguro à prática esportiva. Utiliza recursos avançados de eletroterapia e cinesioterapia.", icon: "Activity" },
    { id: 5, nome: "Acupuntura", descricao: "Técnica milenar da medicina chinesa que utiliza agulhas para estimular pontos específicos, promovendo alívio da dor, redução do estresse e equilíbrio energético do corpo.", icon: "Zap" },
    { id: 6, nome: "Fisioterapia Respiratória", descricao: "Tratamento de doenças respiratórias como asma, bronquite e DPOC, através de exercícios e manobras que melhoram a capacidade pulmonar e a oxigenação.", icon: "Wind" },
];

const MOCK_PROFESSIONALS = [
    { id: 1, name: "Dr. Raphael Moretti", role: "Fisioterapeuta", img: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=2070&auto=format&fit=crop", bio: "Especialista em ortopedia com mais de 10 anos de experiência em reabilitação de atletas de alta performance.", specialtys: ["Ortopedia", "Traumatologia"] },
    { id: 2, name: "Dra. Laura Mendes", role: "Cardiologista", img: "https://images.unsplash.com/photo-1559839734-2b71f1536783?q=80&w=2070&auto=format&fit=crop", bio: "Focada em reabilitação cardíaca e prevenção, com vasta experiência em hospitais de referência.", specialtys: ["Cardiologia", "Reabilitação"] },
    { id: 3, name: "Dr. Ricardo Souza", role: "Ortopedista", img: "https://images.unsplash.com/photo-1537368910025-bc008f3416ef?q=80&w=1974&auto=format&fit=crop", bio: "Cirurgião ortopédico especialista em joelho e ombro, com foco em cirurgias minimamente invasivas.", specialtys: ["Ortopedia", "Cirurgia"] },
    { id: 4, name: "Dra. Ana Paula", role: "Fisioterapeuta", img: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=80&w=2070&auto=format&fit=crop", bio: "Especialista em Pilates Clínico e saúde da mulher, promovendo bem-estar e qualidade de vida.", specialtys: ["Pilates", "Saúde da Mulher"] },
    { id: 5, name: "Dr. Carlos Eduardo", role: "Osteopata", img: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=2128&auto=format&fit=crop", bio: "Tratamento de dores crônicas e desequilíbrios posturais através de terapia manual avançada.", specialtys: ["Osteopatia", "Postura"] },
    { id: 6, name: "Dra. Fernanda Lima", role: "Nutricionista", img: "https://images.unsplash.com/photo-1651008325506-97a514331543?q=80&w=2070&auto=format&fit=crop", bio: "Nutrição esportiva e funcional, auxiliando pacientes a atingirem seus objetivos de saúde e performance.", specialtys: ["Nutrição", "Esportiva"] },
];

const Reveal = ({ children, delay = 0, className = "", style }: { children: React.ReactNode, delay?: number, className?: string, style?: React.CSSProperties }) => {
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        }, { threshold: 0.1 });

        if (ref.current) observer.observe(ref.current);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            className={`transition-all duration-1000 transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className}`}
            style={{ transitionDelay: `${delay}ms`, ...style }}
        >
            {children}
        </div>
    );
};

interface PublicProfileProps {
    previewData?: {
        clinic: any;
        specialties?: any[];
        professionals?: any[];
    };
}

export const PublicProfile: React.FC<PublicProfileProps> = ({ previewData }) => {
    console.log('[PublicProfile] Rendered. previewData:', previewData);
    const [clinic, setClinic] = useState<any>(null);
    const [specialties, setSpecialties] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showPromoModal, setShowPromoModal] = useState(false);
    const [currentHeroSlide, setCurrentHeroSlide] = useState(0);
    const [selectedSpecialty, setSelectedSpecialty] = useState<any>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // New state
    const [activeSpecialty, setActiveSpecialty] = useState(0);

    const getOrder = (key: string) => {
        // FORCE Footer to be at the bottom (Order 100) regardless of saved configuration
        if (key === 'social') return 100;

        const order = clinic?.section_order || ['specialties', 'video', 'professionals', 'hours', 'stats', 'map', 'contact'];
        const index = order.indexOf(key);

        if (index === -1) {
            // Smart defaults for unlisted items based on legacy anchors
            if (key === 'video') {
                const anchor = order.indexOf('specialties');
                return anchor !== -1 ? anchor : 0; // Follows Specialties
            }
            if (key === 'stats') {
                const anchor = order.indexOf('hours');
                return anchor !== -1 ? anchor + 1 : 0; // After Hours
            }
            if (key === 'map') {
                const anchor = order.indexOf('location');
                if (anchor !== -1) return anchor; // Replaces Location slot
            }
            if (key === 'contact') {
                const anchor = order.indexOf('location');
                if (anchor !== -1) return anchor + 1; // After Map
            }
            return 0; // Default for others
        }
        return index;
    };

    const handleSpecialtiesScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const container = e.currentTarget;
        const scrollPosition = container.scrollLeft;
        // Calculate active index based on scroll position relative to total width
        const index = Math.round((scrollPosition / container.scrollWidth) * MOCK_SPECIALTIES.length);
        setActiveSpecialty(Math.min(Math.max(0, index), MOCK_SPECIALTIES.length - 1));
    };

    const scrollToSpecialty = (index: number) => {
        const container = document.getElementById('specialties-container');
        if (container) {
            const cardWidth = container.scrollWidth / MOCK_SPECIALTIES.length;
            container.scrollTo({
                left: index * cardWidth,
                behavior: 'smooth'
            });
            setActiveSpecialty(index);
        }
    };

    const [selectedProfessional, setSelectedProfessional] = useState<any>(null);
    const [activeProfessional, setActiveProfessional] = useState(0);

    const handleProfessionalsScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const container = e.currentTarget;
        const scrollPosition = container.scrollLeft;
        const index = Math.round((scrollPosition / container.scrollWidth) * MOCK_PROFESSIONALS.length);
        setActiveProfessional(Math.min(Math.max(0, index), MOCK_PROFESSIONALS.length - 1));
    };

    const scrollToProfessional = (index: number) => {
        const container = document.getElementById('professionals-container');
        if (container) {
            const cardWidth = container.scrollWidth / MOCK_PROFESSIONALS.length;
            container.scrollTo({
                left: index * cardWidth,
                behavior: 'smooth'
            });
            setActiveProfessional(index);
        }
    };

    // SEO Optimization
    useEffect(() => {
        if (clinic) {
            document.title = `${clinic.nome} | ${clinic.slogan || 'Referência em Fisioterapia'}`;

            let metaDesc = document.querySelector("meta[name='description']");
            if (!metaDesc) {
                metaDesc = document.createElement("meta");
                metaDesc.setAttribute("name", "description");
                document.head.appendChild(metaDesc);
            }
            metaDesc.setAttribute("content", clinic.sobre_nos || `Conheça a ${clinic.nome}, especialista em tratamentos fisioterapêuticos personalizados. Agende sua consulta.`);

            // Add Open Graph tags for social sharing if not present
            const ogTitle = document.querySelector("meta[property='og:title']");
            if (!ogTitle) {
                const meta = document.createElement('meta');
                meta.setAttribute('property', 'og:title');
                meta.content = clinic.nome;
                document.head.appendChild(meta);
            }
        }
    }, [clinic]);
    // Hero Slider Effect
    useEffect(() => {
        const sliderImages = (clinic?.slider_images || HERO_IMAGES).filter((img: any) => img?.url || typeof img === 'string');
        const timer = setInterval(() => {
            setCurrentHeroSlide((prev) => (prev + 1) % sliderImages.length);
        }, 3000);
        return () => clearInterval(timer);
    }, [clinic]);

    // Analytics Tracking Effect
    useEffect(() => {
        const trackVisit = async () => {
            // Only track on real loads (not preview) and when clinic is ready
            if (clinic && clinic.id && !previewData) {
                const urlParams = new URLSearchParams(window.location.search);
                const isQrCode = urlParams.get('src') === 'qrcode';

                // Fetch current metrics to avoid overwriting other keys in JSONB
                const { data: currentData } = await supabase
                    .from('clinicas')
                    .select('metrics')
                    .eq('id', clinic.id)
                    .single();

                const metrics = currentData?.metrics || { total_visits: 0, social_clicks: 0, qrcode_scans: 0 };

                await supabase
                    .from('clinicas')
                    .update({
                        metrics: {
                            ...metrics,
                            total_visits: (metrics.total_visits || 0) + 1,
                            qrcode_scans: isQrCode ? (metrics.qrcode_scans || 0) + 1 : (metrics.qrcode_scans || 0)
                        }
                    })
                    .eq('id', clinic.id);
            }
        };

        trackVisit();
    }, [clinic?.id, previewData]);

    const handleSocialClick = async () => {
        if (clinic && clinic.id && !previewData) {
            const { data: currentData } = await supabase
                .from('clinicas')
                .select('metrics')
                .eq('id', clinic.id)
                .single();

            const metrics = currentData?.metrics || { total_visits: 0, social_clicks: 0, qrcode_scans: 0 };

            await supabase
                .from('clinicas')
                .update({
                    metrics: {
                        ...metrics,
                        social_clicks: (metrics.social_clicks || 0) + 1
                    }
                })
                .eq('id', clinic.id);
        }
    };

    // Data Fetching Effect
    useEffect(() => {
        const fetchPublicData = async () => {
            if (previewData) {
                setClinic(previewData.clinic);
                if (previewData.specialties) setSpecialties(previewData.specialties);
                else if (previewData.clinic?.id) {
                    // Fetch Specialties if not passed but ID exists
                    const { data: specData } = await supabase
                        .from('clinica_especialidades')
                        .select('especialidades(*)')
                        .eq('clinica_id', previewData.clinic.id);
                    if (specData) setSpecialties(specData.map((item: any) => item.especialidades));
                }
                setLoading(false);
                return;
            }

            const urlParams = new URLSearchParams(window.location.search);
            const slug = urlParams.get('s');

            if (!slug) {
                setError('ID da clínica não fornecido.');
                setLoading(false);
                return;
            }

            setLoading(true);

            // Fetch from Backend API to bypass RLS (Public Access)
            try {
                // Try backend API first (port 3001)
                const response = await fetch(`http://localhost:3001/api/public-profile/${slug}`);

                if (response.ok) {
                    const data = await response.json();
                    if (data.clinic) {
                        setClinic(data.clinic);
                        if (data.specialties) {
                            setSpecialties(data.specialties);
                        }
                    } else {
                        setError('Página não encontrada ou indisponível.');
                    }
                } else {
                    // Fallback to direct Supabase if API fails (e.g. CORS or network)
                    console.warn('Backend API failed, trying direct Supabase fetch...');
                    const { data: clinicData, error: clinicError } = await supabase
                        .from('CLINICA')
                        .select('*')
                        .eq('slug', slug)
                        .maybeSingle();

                    if (clinicError || !clinicData) {
                        setError('Página não encontrada ou indisponível.');
                        setLoading(false);
                        return;
                    }

                    // Map CLINICA fields to what PublicProfile expects
                    const mappedClinic = {
                        ...clinicData,
                        nome: clinicData.NomeInstituicao,
                        whatsapp: clinicData.Telefone,
                        logo_url: clinicData.LogoLight,
                        primary_color: clinicData.CorPrimaria
                    };

                    setClinic(mappedClinic);

                    const { data: specData } = await supabase
                        .from('clinica_especialidades')
                        .select('especialidades(*)')
                        .eq('clinica_id', clinicData.id);

                    if (specData) {
                        setSpecialties(specData.map((item: any) => item.especialidades));
                    }
                }
            } catch (err) {
                console.error('Fetch error:', err);
                // Fallback logic duplicated? No, just error out or duplicate fallback. 
                // For simplicity, just error out for now or assume Fallback above won't throw.
                // Actually, fetch throws on network error.
                setError('Erro de conexão ao carregar a página.');
            }

            setLoading(false);
        };

        fetchPublicData();
    }, [previewData]);


    useEffect(() => {
        if (clinic && clinic.show_promo && clinic.promo_image_url) {
            const timer = setTimeout(() => setShowPromoModal(true), 1000); // Slight delay for better UX
            return () => clearTimeout(timer);
        }
    }, [clinic]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="flex flex-col items-center gap-6 animate-pulse">
                    <div className="relative">
                        <div className="w-32 h-32 border-8 border-slate-200 rounded-full"></div>
                        <div className="absolute top-0 left-0 w-32 h-32 border-8 border-[#7A6DFA] border-t-transparent rounded-full animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <img src="/logo.png" alt="Loading" className="w-20 h-20 object-contain drop-shadow-sm" />
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-black text-slate-800 uppercase tracking-[0.3em] mb-2">Carregando</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Preparando sua experiência</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !clinic) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
                <div className="max-w-md space-y-6">
                    <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto">
                        <Activity size={40} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tighter">PÁGINA INDISPONÍVEL</h2>
                    <p className="text-slate-500 font-medium">{error || "Esta clínica ainda não configurou sua página pública."}</p>
                    <button onClick={() => window.location.reload()} className="px-6 py-3 bg-[#7A6DFA] text-white rounded-xl font-bold shadow-lg">Tentar novamente</button>
                </div>
            </div>
        );
    }

    const social = clinic.social_links || {};
    return (
        <div className="min-h-screen bg-white font-['Inter'] selection:bg-[#7A6DFA]/20 selection:text-[#7A6DFA]">
            {/* Header (Sticky, White) */}
            {/* Header (Sticky, White) */}
            <nav className="bg-white py-4 sticky top-0 z-50 shadow-lg border-b border-transparent transition-all duration-300">
                <div className="max-w-7xl mx-auto px-6 flex flex-row justify-between items-center gap-4">
                    {/* Logo Area */}
                    <div
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    >
                        <img
                            src={clinic.logo_url || "/logo.png"}
                            alt={clinic.nome}
                            className="h-10 md:h-12 object-contain"
                            onError={(e) => {
                                e.currentTarget.src = "/logo.png"; // Fallback if clinic.logo_url fails
                                e.currentTarget.onerror = null; // Prevent infinite loop
                            }}
                        />
                    </div>

                    {/* Center Navigation (Desktop) */}
                    <div className="hidden md:flex gap-8 text-xs font-semibold text-slate-500 uppercase tracking-widest">
                        <a href="#especialidades" className="hover:text-[#7A6DFA] transition-colors py-2 border-b-2 border-transparent hover:border-[#7A6DFA]">Especialidades</a>
                        <a href="#profissionais" className="hover:text-[#7A6DFA] transition-colors py-2 border-b-2 border-transparent hover:border-[#7A6DFA]">Profissionais</a>
                        <a href="#agendamento" className="hover:text-[#7A6DFA] transition-colors py-2 border-b-2 border-transparent hover:border-[#7A6DFA]">Agendamento</a>
                        <a href="#contato" className="hover:text-[#7A6DFA] transition-colors py-2 border-b-2 border-transparent hover:border-[#7A6DFA]">Contato</a>
                    </div>

                    {/* Right Area: WhatsApp + Mobile Menu Toggle */}
                    <div className="flex items-center gap-4">
                        {/* WhatsApp Widget (Desktop) */}
                        <a
                            href={`https://wa.me/55${(clinic.whatsapp || '77988113043').replace(/\D/g, '')}`}
                            target="_blank"
                            className="hidden md:flex items-center gap-2 bg-[#25D366] text-white px-5 py-2.5 rounded-full hover:bg-[#20bd5a] transition-all hover:scale-105 shadow-md shadow-green-200"
                        >
                            <MessageCircle size={20} fill="currentColor" className="text-white" />
                            <span className="text-xs font-bold uppercase tracking-wider">WhatsApp</span>
                        </a>

                        {/* Mobile Menu Button */}
                        <button
                            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu Dropdown */}
                {isMobileMenuOpen && (
                    <div className="md:hidden absolute top-full left-0 w-full bg-white border-t border-slate-100 shadow-xl py-6 px-6 flex flex-col gap-6 animate-slideDown z-40">
                        <nav className="flex flex-col gap-4 text-center">
                            <a href="#especialidades" onClick={() => setIsMobileMenuOpen(false)} className="text-lg font-bold text-slate-600 hover:text-[#7A6DFA]">Especialidades</a>
                            <a href="#profissionais" onClick={() => setIsMobileMenuOpen(false)} className="text-lg font-bold text-slate-600 hover:text-[#7A6DFA]">Profissionais</a>
                            <a href="#agendamento" onClick={() => setIsMobileMenuOpen(false)} className="text-lg font-bold text-slate-600 hover:text-[#7A6DFA]">Agendamento</a>
                            <a href="#contato" onClick={() => setIsMobileMenuOpen(false)} className="text-lg font-bold text-slate-600 hover:text-[#7A6DFA]">Contato</a>
                        </nav>
                        {clinic.whatsapp && (
                            <div className="flex items-center justify-center gap-3 bg-slate-50 px-4 py-3 rounded-xl mx-auto w-full max-w-xs">
                                <div className="p-2 bg-white rounded-full shadow-sm">
                                    <MessageCircle size={20} className="text-[#7A6DFA]" fill="transparent" />
                                </div>
                                <div className="flex flex-col text-left">
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider leading-none mb-0.5">Whatsapp</span>
                                    <span className="text-sm font-black text-gray-800 tracking-tight leading-none">{clinic.whatsapp}</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </nav>
            {/* Hero Section Redesign */}
            <section className="relative min-h-[500px] flex items-center overflow-hidden" style={{ backgroundColor: clinic.slider_background_color || '#9F8EFF' }}>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                <div className="max-w-7xl mx-auto px-6 w-full flex flex-col md:flex-row items-center justify-between gap-12 relative z-10 py-12">
                    <div className="flex-1 text-white flex flex-col items-center md:items-start text-center md:text-left">
                        <span
                            className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur-sm rounded-full text-xs font-black uppercase tracking-widest mb-6 border border-white/30"
                            style={{ color: clinic.header_configuration?.badgeColor || '#ffffff' }}
                        >
                            Bem-vindo à {clinic.nome}
                        </span>
                        <h1
                            className="text-4xl md:text-6xl font-black leading-tight mb-6 uppercase tracking-tighter drop-shadow-sm"
                            style={{ color: clinic.header_configuration?.titleColor || '#ffffff' }}
                        >
                            {clinic.banner_title || "Saúde e bem-estar para você"}
                        </h1>
                        <p
                            className="text-xl md:text-2xl font-medium mb-8 max-w-xl leading-relaxed"
                            style={{ color: clinic.header_configuration?.subtitleColor || 'rgba(255,255,255,0.9)' }}
                        >
                            {clinic.banner_subtitle || "Cuidando de você com excelência e dedicação total."}
                        </p>
                        {clinic.header_configuration?.ctaVisible !== false && (
                            <a
                                href="#agendamento"
                                className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl hover:scale-105 transition-transform"
                                style={{
                                    backgroundColor: clinic.header_configuration?.ctaBgColor || '#ffffff',
                                    color: clinic.header_configuration?.ctaTextColor || '#7A6DFA',
                                    boxShadow: `0 20px 25px -5px ${clinic.header_configuration?.ctaBgColor || '#7A6DFA'}33, 0 8px 10px -6px ${clinic.header_configuration?.ctaBgColor || '#7A6DFA'}33`
                                }}
                            >
                                <Calendar size={20} style={{ color: clinic.header_configuration?.ctaTextColor || '#7A6DFA' }} />
                                {clinic.header_configuration?.ctaText || 'Agendar Agora'}
                            </a>
                        )}
                    </div>
                    <div className="hidden md:block relative animate-fadeInUp w-[45%]">
                        {/* Hero Slider */}
                        <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20 backdrop-blur-sm">
                            {((clinic?.slider_images && clinic.slider_images.length > 0) ? clinic.slider_images : HERO_IMAGES.map((url: string) => ({ url }))).map((img: any, index: number) => (
                                <div
                                    key={index}
                                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentHeroSlide ? 'opacity-100' : 'opacity-0'}`}
                                >
                                    <img
                                        src={img.url || img}
                                        alt={`Slide ${index + 1}`}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                                </div>
                            ))}

                            {/* Slider Indicators */}
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                                {((clinic?.slider_images && clinic.slider_images.length > 0) ? clinic.slider_images : HERO_IMAGES).map((_: any, index: number) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrentHeroSlide(index)}
                                        className={`w-2 h-2 rounded-full transition-all ${index === currentHeroSlide ? 'bg-white w-6' : 'bg-white/50 hover:bg-white/80'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Mobile Hero Slider (Visible only on mobile) */}
            <div className="block md:hidden -mt-8 mb-12 px-6 relative z-20">
                <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
                    {((clinic?.slider_images && clinic.slider_images.length > 0) ? clinic.slider_images : HERO_IMAGES.map((url: string) => ({ url }))).map((img: any, index: number) => (
                        <div
                            key={index}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentHeroSlide ? 'opacity-100' : 'opacity-0'}`}
                        >
                            <img
                                src={img.url || img}
                                alt={`Slide ${index + 1}`}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        </div>
                    ))}

                    {/* Slider Indicators */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                        {((clinic?.slider_images && clinic.slider_images.length > 0) ? clinic.slider_images : HERO_IMAGES).map((_: any, index: number) => (
                            <button
                                key={index}
                                onClick={() => setCurrentHeroSlide(index)}
                                className={`w-1.5 h-1.5 rounded-full transition-all ${index === currentHeroSlide ? 'bg-white w-4' : 'bg-white/50 hover:bg-white/80'}`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Specialties Section ("Conheça nossas especialidades") */}
            <div className="flex flex-col w-full">
                <section id="especialidades" className="py-24 bg-white" style={{ order: getOrder('specialties') }}>
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-16">
                            <span className="px-4 py-1.5 bg-slate-100 text-[#7A6DFA] rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">Especialidades</span>
                            <h2 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tighter mb-4">Conheça nossas especialidades</h2>
                            <p className="text-base md:text-lg text-gray-400 font-medium max-w-2xl mx-auto">
                                Tratamentos personalizados e baseados em evidências para sua recuperação completa e bem-estar.
                            </p>
                        </div>



                        {/* Carousel Container */}
                        <div className="relative group">
                            {/* Scroll Container */}
                            <div
                                id="specialties-container"
                                onScroll={handleSpecialtiesScroll}
                                className="flex overflow-x-auto snap-x snap-mandatory gap-6 pb-12 scroll-smooth hide-scrollbar px-4 md:px-0"
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {MOCK_SPECIALTIES.map((spec) => (
                                    <div key={spec.id} className="min-w-[85vw] md:min-w-[45vw] min-[950px]:min-w-[calc(33.333%-1rem)] snap-center">
                                        <SpecialtyCard
                                            icon={
                                                spec.icon === 'Activity' ? <Activity size={32} /> :
                                                    spec.icon === 'User' ? <User size={32} /> :
                                                        spec.icon === 'Brain' ? <Brain size={32} /> :
                                                            spec.icon === 'Zap' ? <Zap size={32} /> :
                                                                spec.icon === 'Wind' ? <Wind size={32} /> :
                                                                    <CheckCircle2 size={32} />
                                            }
                                            title={spec.nome}
                                            desc={spec.descricao}
                                            onClick={() => setSelectedSpecialty(spec)}
                                        />
                                    </div>
                                ))}
                            </div>

                            {/* Navigation Buttons (Visible on Desktop hover or Mobile always) */}
                            <button
                                onClick={() => document.getElementById('specialties-container')?.scrollBy({ left: -300, behavior: 'smooth' })}
                                className="absolute top-1/2 -translate-y-1/2 -left-4 md:-left-12 bg-white text-[#7A6DFA] p-3 rounded-full shadow-xl z-10 hover:scale-110 active:scale-95 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                            >
                                <ChevronLeft size={24} />
                            </button>
                            <button
                                onClick={() => document.getElementById('specialties-container')?.scrollBy({ left: 300, behavior: 'smooth' })}
                                className="absolute top-1/2 -translate-y-1/2 -right-4 md:-right-12 bg-white text-[#7A6DFA] p-3 rounded-full shadow-xl z-10 hover:scale-110 active:scale-95 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                            >
                                <ChevronRight size={24} />
                            </button>
                        </div>

                        {/* Interactive Indicators */}
                        <div className="flex justify-center items-center gap-2 mt-4">
                            {MOCK_SPECIALTIES.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => scrollToSpecialty(i)}
                                    className={`h-2 rounded-full transition-all duration-300 ${i === activeSpecialty ? 'w-8 bg-[#7A6DFA]' : 'w-2 bg-slate-200 hover:bg-[#7A6DFA]/50'}`}
                                    aria-label={`Ir para especialidade ${i + 1}`}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Specialty Detail Modal */}
                {selectedSpecialty && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" onClick={() => setSelectedSpecialty(null)}></div>
                        <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl relative z-10 animate-slideUp overflow-hidden">
                            <div className="bg-[#7A6DFA] p-6 text-white flex justify-between items-start">
                                <div className="pr-8">
                                    <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 border border-white/20">
                                        Especialidade
                                    </span>
                                    <h3 className="text-2xl font-black leading-tight">{selectedSpecialty.nome}</h3>
                                </div>
                                <button
                                    onClick={() => setSelectedSpecialty(null)}
                                    className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="p-8">
                                <p className="text-gray-600 text-lg leading-relaxed mb-8">
                                    {selectedSpecialty.descricao}
                                </p>

                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest">Benefícios</h4>
                                    <ul className="space-y-3">
                                        <li className="flex items-center gap-3 text-sm font-medium text-gray-600">
                                            <CheckCircle2 size={18} className="text-green-500" /> Atendimento personalizado
                                        </li>
                                        <li className="flex items-center gap-3 text-sm font-medium text-gray-600">
                                            <CheckCircle2 size={18} className="text-green-500" /> Profissionais especialistas
                                        </li>
                                        <li className="flex items-center gap-3 text-sm font-medium text-gray-600">
                                            <CheckCircle2 size={18} className="text-green-500" /> Equipamentos modernos
                                        </li>
                                    </ul>
                                </div>

                                <a
                                    href="#agendamento"
                                    onClick={() => setSelectedSpecialty(null)}
                                    className="block w-full py-4 mt-8 bg-white text-[#7A6DFA] border-2 border-[#7A6DFA] text-center rounded-xl font-black text-sm uppercase tracking-widest shadow-lg hover:bg-[#7A6DFA] hover:text-white transition-all"
                                >
                                    Agendar Avaliação
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {selectedProfessional && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" onClick={() => setSelectedProfessional(null)}></div>
                        <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl relative z-10 animate-slideUp overflow-hidden max-h-[90vh] overflow-y-auto">
                            <div className="relative h-48 bg-slate-100">
                                <img src={selectedProfessional.img} className="w-full h-full object-cover" alt={selectedProfessional.name} />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                                <button
                                    onClick={() => setSelectedProfessional(null)}
                                    className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors backdrop-blur-sm"
                                >
                                    <X size={20} />
                                </button>
                                <div className="absolute bottom-6 left-6 text-white">
                                    <p className="text-[#FFD700] font-bold text-xs uppercase tracking-widest mb-1">{selectedProfessional.role}</p>
                                    <h3 className="text-2xl font-black leading-tight">{selectedProfessional.name}</h3>
                                </div>
                            </div>
                            <div className="p-8">
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {selectedProfessional.specialtys && selectedProfessional.specialtys.map((spec: string, index: number) => (
                                        <span key={index} className="px-3 py-1 bg-[#7A6DFA]/10 text-[#7A6DFA] rounded-full text-[10px] font-black uppercase tracking-widest">
                                            {spec}
                                        </span>
                                    ))}
                                </div>
                                <p className="text-gray-600 text-lg leading-relaxed mb-8">
                                    {selectedProfessional.bio}
                                </p>
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest">Formação e Experiência</h4>
                                    <ul className="space-y-3">
                                        <li className="flex items-center gap-3 text-sm font-medium text-gray-600">
                                            <CheckCircle2 size={18} className="text-green-500" /> Especialização em {selectedProfessional.specialtys?.[0] || "Área de Atuação"}
                                        </li>
                                        <li className="flex items-center gap-3 text-sm font-medium text-gray-600">
                                            <CheckCircle2 size={18} className="text-green-500" /> Atendimento Humanizado
                                        </li>
                                    </ul>
                                </div>
                                <a
                                    href="#agendamento"
                                    onClick={() => setSelectedProfessional(null)}
                                    className="block w-full py-4 mt-8 bg-[#7A6DFA] text-white text-center rounded-xl font-black text-sm uppercase tracking-widest shadow-lg hover:bg-[#6054c8] transition-colors"
                                >
                                    Agendar com {selectedProfessional.name.split(' ')[0]}
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {/* Video Section Refined */}
                <Reveal style={{ order: getOrder('video') }}>
                    <section className="py-12 md:py-24 bg-[#7A6DFA] relative overflow-hidden">
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                        <div className="max-w-7xl mx-auto px-6 relative z-10">
                            <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
                                <div>
                                    <h2 className="text-3xl md:text-4xl font-black text-white mb-6 leading-tight tracking-tighter">
                                        Dê um Zoom nos detalhes. <br /><span className="text-white">Navegue pela nossa clínica.</span>
                                    </h2>
                                    <p className="text-base md:text-lg text-white/90 mb-8 font-medium">
                                        Faça um tour virtual e sinta-se como se estivesse aqui. Conheça nossa estrutura moderna e acolhedora.
                                    </p>

                                </div>
                                <div className="relative">
                                    <div className="absolute inset-0 bg-white/10 rounded-[2rem] rotate-3 transform translate-x-4 translate-y-4"></div>
                                    <div className="relative aspect-video rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white/20">
                                        <iframe
                                            src={clinic.video_url ? clinic.video_url.replace("watch?v=", "embed/").replace("vimeo.com/", "player.vimeo.com/video/") : ""}
                                            className="w-full h-full"
                                            title="Clinic Video"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </Reveal>



                {/* Professionals Section */}
                <section id="profissionais" className="py-12 md:py-24 bg-slate-50" style={{ order: getOrder('professionals') }}>
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-12 md:mb-16">
                            <span className="px-4 py-1.5 bg-slate-100 text-[#7A6DFA] rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">Equipe</span>
                            <h2 className="text-3xl font-black text-gray-900 tracking-tighter mb-4">Nossos Profissionais</h2>
                            <p className="text-base md:text-lg text-gray-400 font-medium max-w-2xl mx-auto">
                                Conheça quem cuida de você com dedicação e excelência.
                            </p>
                        </div>

                        {MOCK_PROFESSIONALS.length > 5 ? (
                            /* Carousel Layout for > 5 items */
                            <div className="relative group">
                                <div
                                    id="professionals-container"
                                    onScroll={handleProfessionalsScroll}
                                    className="flex overflow-x-auto snap-x snap-mandatory gap-6 pb-12 scroll-smooth hide-scrollbar px-4 md:px-0"
                                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                                >
                                    {MOCK_PROFESSIONALS.map((prof) => (
                                        <div key={prof.id} className="min-w-[85vw] md:min-w-[45vw] lg:min-w-[280px] snap-center">
                                            <ProfessionalCard
                                                name={prof.name}
                                                role={prof.role}
                                                img={prof.img}
                                                onClick={() => setSelectedProfessional(prof)}
                                            />
                                        </div>
                                    ))}
                                    <div className="min-w-[85vw] md:min-w-[45vw] lg:min-w-[280px] snap-center">
                                        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 flex items-center justify-center p-8 text-center h-full min-h-[300px] hover:shadow-xl transition-all hover:scale-105 cursor-pointer group/card">
                                            <div>
                                                <div className="w-16 h-16 bg-[#7A6DFA]/10 text-[#7A6DFA] rounded-full flex items-center justify-center mx-auto mb-4 group-hover/card:bg-[#7A6DFA] group-hover/card:text-white transition-colors">
                                                    <User size={32} />
                                                </div>
                                                <h4 className="text-xl font-black text-gray-900 mb-2">Faça parte da equipe</h4>
                                                <p className="text-sm text-gray-500 mb-4">Estamos sempre buscando talentos.</p>
                                                <button className="px-6 py-2 bg-[#7A6DFA] text-white rounded-full text-xs font-bold uppercase tracking-widest group-hover/card:bg-[#6054c8]">Venha trabalhar conosco</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* Navigation Buttons */}
                                <button
                                    onClick={() => document.getElementById('professionals-container')?.scrollBy({ left: -300, behavior: 'smooth' })}
                                    className="absolute top-1/2 -translate-y-1/2 -left-4 md:-left-12 bg-white text-[#7A6DFA] p-3 rounded-full shadow-xl z-10 hover:scale-110 active:scale-95 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                                >
                                    <ChevronLeft size={24} />
                                </button>
                                <button
                                    onClick={() => document.getElementById('professionals-container')?.scrollBy({ left: 300, behavior: 'smooth' })}
                                    className="absolute top-1/2 -translate-y-1/2 -right-4 md:-right-12 bg-white text-[#7A6DFA] p-3 rounded-full shadow-xl z-10 hover:scale-110 active:scale-95 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                                >
                                    <ChevronRight size={24} />
                                </button>

                                {/* Interactive Indicators */}
                                <div className="flex justify-center items-center gap-2 mt-4">
                                    {MOCK_PROFESSIONALS.map((_, i) => (
                                        <button
                                            key={i}
                                            onClick={() => scrollToProfessional(i)}
                                            className={`h-2 rounded-full transition-all duration-300 ${i === activeProfessional ? 'w-8 bg-[#7A6DFA]' : 'w-2 bg-slate-200 hover:bg-[#7A6DFA]/50'}`}
                                            aria-label={`Ir para profissional ${i + 1}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            /* Grid Layout for <= 5 items */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                                {MOCK_PROFESSIONALS.map((prof) => (
                                    <div key={prof.id} className="contents">
                                        <ProfessionalCard
                                            name={prof.name}
                                            role={prof.role}
                                            img={prof.img}
                                            onClick={() => setSelectedProfessional(prof)}
                                        />
                                    </div>
                                ))}
                                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 flex items-center justify-center p-8 text-center h-full min-h-[300px] hover:shadow-lg transition-all cursor-pointer">
                                    <div>
                                        <h4 className="text-xl font-black text-gray-900 mb-2">Faça parte da equipe</h4>
                                        <p className="text-sm text-gray-500 mb-4">Envie seu currículo</p>
                                        <button className="px-6 py-2 bg-[#7A6DFA] text-white rounded-full text-xs font-bold uppercase tracking-widest">Contato</button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {/* Stats Section with New Styling */}
                <section className="pb-12 md:pb-24 pt-12 bg-white" style={{ order: getOrder('stats') }}>
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-12 md:mb-16">
                            <span className="px-4 py-1.5 bg-slate-100 text-[#7A6DFA] rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">Nossos Números</span>
                            <h2 className="text-3xl md:text-4xl font-black text-gray-900 uppercase tracking-tighter mb-4">Indicadores</h2>
                            <p className="text-base md:text-lg text-gray-400 font-medium max-w-2xl mx-auto">
                                Resultados reais que refletem nosso compromisso diário com a excelência, dedicação e a recuperação da sua saúde.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            {(() => {
                                const stats = clinic?.stats || { patients: 500, experience: 10, specialists: 6, satisfaction: 100 };
                                const safeStats = typeof stats === 'string' ? JSON.parse(stats) : stats;

                                return (
                                    <>
                                        <div className="bg-[#F8FAFC] p-8 rounded-[2rem] text-center hover:scale-105 transition-all duration-300 group cursor-default border border-slate-100/50 hover:border-[#7A6DFA]/30 hover:shadow-xl hover:shadow-[#7A6DFA]/10">
                                            <div className="text-3xl md:text-5xl font-black text-[#7A6DFA] mb-2 flex justify-center items-center h-16">
                                                <AnimatedCounter end={safeStats.patients || 500} />
                                            </div>
                                            <div className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest">Pacientes Atendidos</div>
                                        </div>
                                        <div className="bg-[#F8FAFC] p-8 rounded-[2rem] text-center hover:scale-105 transition-all duration-300 group cursor-default border border-slate-100/50 hover:border-[#7A6DFA]/30 hover:shadow-xl hover:shadow-[#7A6DFA]/10">
                                            <div className="text-3xl md:text-5xl font-black text-[#7A6DFA] mb-2 flex justify-center items-center h-16">
                                                <AnimatedCounter end={safeStats.experience || 10} />
                                            </div>
                                            <div className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest">Anos de Experiência</div>
                                        </div>
                                        <div className="bg-[#F8FAFC] p-8 rounded-[2rem] text-center hover:scale-105 transition-all duration-300 group cursor-default border border-slate-100/50 hover:border-[#7A6DFA]/30 hover:shadow-xl hover:shadow-[#7A6DFA]/10">
                                            <div className="text-3xl md:text-5xl font-black text-[#7A6DFA] mb-2 flex justify-center items-center h-16">
                                                <AnimatedCounter end={safeStats.specialists || 6} />
                                            </div>
                                            <div className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest">Especialistas</div>
                                        </div>
                                        <div className="bg-[#F8FAFC] p-8 rounded-[2rem] text-center hover:scale-105 transition-all duration-300 group cursor-default border border-slate-100/50 hover:border-[#7A6DFA]/30 hover:shadow-xl hover:shadow-[#7A6DFA]/10">
                                            <div className="text-3xl md:text-5xl font-black text-[#7A6DFA] mb-2 flex justify-center items-center h-16">
                                                <div className="flex items-center">
                                                    <AnimatedCounter end={safeStats.satisfaction || 100} />
                                                    <span>%</span>
                                                </div>
                                            </div>
                                            <div className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest">Satisfação</div>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </section>

                {/* Split Booking Section (Reference: Blue Hours | White Form) */}
                {/* Split Booking Section (Full Width) */}
                <Reveal className="w-full" style={{ order: getOrder('hours') }}>
                    <section id="agendamento" className="w-full">
                        <div className="grid lg:grid-cols-2">
                            {/* Working Hours (Left) */}
                            <div className="bg-[#7A6DFA] relative overflow-hidden p-8 md:p-12 lg:p-24 text-white space-y-8 md:space-y-12 flex flex-col justify-center">
                                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                                <div className="relative z-10">
                                    <h3 className="text-3xl md:text-4xl font-black tracking-tighter leading-tight mb-8">
                                        <Clock size={40} className="inline-block mr-4 mb-2" />
                                        Horário de funcionamento
                                    </h3>
                                    <p className="text-lg text-white/90 font-medium mb-8 max-w-md">
                                        Encontre o melhor horário para cuidar de você. <span className="underline decoration-white/50 underline-offset-4 cursor-pointer hover:text-white transition-colors" onClick={() => document.getElementById('agendamento-form')?.scrollIntoView({ behavior: 'smooth' })}>Faça seu agendamento agora.</span>
                                    </p>
                                    <div className="space-y-2">
                                        <HourRow day="Segunda-feira" time="07:00 - 17:00" />
                                        <HourRow day="Terça-feira" time="07:00 - 17:00" />
                                        <HourRow day="Quarta-feira" time="07:00 - 17:00" />
                                        <HourRow day="Quinta-feira" time="07:00 - 17:00" />
                                        <HourRow day="Sexta-feira" time="07:00 - 17:00" />
                                        <HourRow day="Sábado" time="07:00 - 10:00" />
                                        <HourRow day="Domingo" time="FECHADO" />
                                    </div>
                                </div>
                            </div>

                            {/* Booking Form (White Right) */}
                            <div className="bg-white p-8 md:p-12 lg:p-24 flex flex-col justify-center relative" id="agendamento-form">
                                <h3 className="text-3xl md:text-4xl font-black text-[#7A6DFA] tracking-tighter leading-tight mb-4">Fazer agendamento</h3>
                                <p className="text-base text-gray-400 font-medium mb-8">
                                    Preencha seus dados abaixo e aguarde nossa confirmação.
                                </p>
                                <form className="space-y-5">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Profissional</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                            <select className="w-full h-14 pl-12 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium transition-all appearance-none">
                                                <option>Selecione um profissional</option>
                                                <option>Raphael Moretti</option>
                                                <option>Fisioterapeuta 01</option>
                                            </select>
                                            <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 rotate-90" size={20} />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Seu nome</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                            <input type="text" placeholder="Digite seu nome completo" className="w-full h-14 pl-12 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium transition-all" />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">WhatsApp</label>
                                        <div className="relative">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                            <input type="tel" placeholder="(00) 00000-0000" className="w-full h-14 pl-12 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium transition-all" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Data</label>
                                            <div className="relative">
                                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                                <input type="date" className="w-full h-14 pl-12 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium transition-all text-gray-500" />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Hora</label>
                                            <div className="relative">
                                                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                                <input type="time" className="w-full h-14 pl-12 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium transition-all text-gray-500" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Queixa</label>
                                        <textarea placeholder="Descreva brevemente o motivo da consulta..." className="w-full h-32 p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#7A6DFA] focus:ring-4 focus:ring-[#7A6DFA]/10 font-medium resize-none transition-all"></textarea>
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center italic">
                                        * Este agendamento está sujeito à confirmação da clínica
                                    </p>
                                    <button className="w-full py-5 bg-[#7A6DFA] text-white rounded-xl font-black text-sm uppercase tracking-widest shadow-xl shadow-[#7A6DFA]/20 hover:bg-[#6054c8] hover:-translate-y-1 transition-all active:scale-95 flex items-center justify-center gap-3">
                                        <Calendar size={20} /> Confirmar Agendamento
                                    </button>
                                </form>
                            </div>
                        </div>
                    </section>
                </Reveal>

                {/* Contact Section (Redesign) */}
                <section id="contato" className="py-24 bg-slate-50 relative z-20" style={{ order: getOrder('contact') }}>
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-16">
                            <span className="px-4 py-1.5 bg-slate-100 text-[#7A6DFA] rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">Fale Conosco</span>
                            <h2 className="text-3xl font-black text-gray-900 tracking-tighter mb-4">Entre em contato</h2>
                            <p className="text-base md:text-lg text-gray-400 font-medium max-w-2xl mx-auto">
                                Estamos prontos para te atender. Escolha o canal de sua preferência.
                            </p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            {/* Address */}
                            <div className="bg-white p-10 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
                                <div className="w-16 h-16 bg-[#7A6DFA]/10 text-[#7A6DFA] rounded-2xl flex items-center justify-center mb-6">
                                    <MapPin size={32} />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 mb-2">Nosso Endereço</h3>
                                <p className="text-gray-500 font-medium leading-relaxed">
                                    {clinic.endereco || "Rua Exemplo, 1234 - Centro"}<br />
                                    {clinic.cidade || "Sua Cidade"} - {clinic.estado || "UF"}
                                </p>
                            </div>

                            {/* Phone */}
                            <div className="bg-white p-10 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
                                <div className="w-16 h-16 bg-green-50 text-[#25D366] rounded-2xl flex items-center justify-center mb-6">
                                    <Phone size={32} />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 mb-2">WhatsApp / Telefone</h3>
                                <p className="text-gray-500 font-medium leading-relaxed mb-4">
                                    Atendimento rápido via WhatsApp
                                </p>
                                <a href={`https://wa.me/55${clinic.whatsapp?.replace(/\D/g, '') || ''}`} target="_blank" className="text-lg font-bold text-gray-900 hover:text-[#25D366] transition-colors">
                                    {clinic.whatsapp || "(00) 00000-0000"}
                                </a>
                            </div>

                            {/* Email */}
                            <div className="bg-white p-10 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
                                <div className="w-16 h-16 bg-[#7A6DFA]/10 text-[#7A6DFA] rounded-2xl flex items-center justify-center mb-6">
                                    <Share2 size={32} />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 mb-2">Redes Sociais</h3>
                                <p className="text-gray-500 font-medium leading-relaxed mb-4">
                                    Siga-nos para novidades
                                </p>
                                <div className="flex gap-4 justify-center">
                                    {social.instagram && <a href={social.instagram} target="_blank" className="p-3 bg-gray-50 rounded-xl text-[#E1306C] hover:bg-[#E1306C] hover:text-white transition-all"><Instagram size={24} /></a>}
                                    {social.facebook && <a href={social.facebook} target="_blank" className="p-3 bg-gray-50 rounded-xl text-[#1877F2] hover:bg-[#1877F2] hover:text-white transition-all"><Facebook size={24} /></a>}
                                    {social.youtube && <a href={social.youtube} target="_blank" className="p-3 bg-gray-50 rounded-xl text-[#FF0000] hover:bg-[#FF0000] hover:text-white transition-all"><Youtube size={24} /></a>}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Map Section */}
                <section className="w-full bg-slate-50 border-t border-slate-100" style={{ order: getOrder('map') }}>
                    <div className="max-w-7xl mx-auto px-6 py-8 md:py-12">
                        <div className="flex flex-col items-center justify-center text-center gap-6 mb-8 md:mb-12">
                            <div className="flex flex-col items-center gap-4">
                                <div>
                                    <span className="px-4 py-1.5 bg-slate-100 text-[#7A6DFA] rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">Localização</span>
                                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-4">Como chegar até a clínica</h2>
                                    <p className="text-base text-gray-400 font-medium max-w-xl mx-auto">
                                        Localização privilegiada e de fácil acesso para sua total comodidade.
                                    </p>
                                </div>
                            </div>
                            <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(clinic.endereco ? `${clinic.endereco}, ${clinic.cidade || ''} - ${clinic.estado || ''}, Brasil` : "Praça da Sé - Se, São Paulo - SP, 01001-000, Brazil")}`}
                                target="_blank"
                                className="px-6 py-3 bg-[#7A6DFA] text-white rounded-xl font-bold text-sm uppercase tracking-widest shadow-lg hover:bg-[#6054c8] transition-colors flex items-center gap-2"
                            >
                                <MapPin size={18} /> Traçar Rota
                            </a>
                        </div>
                    </div>
                    <div className="h-[450px] w-full bg-slate-200 relative border-t border-slate-200 grayscale hover:grayscale-0 transition-all duration-700">
                        <iframe
                            src={`https://maps.google.com/maps?q=${encodeURIComponent(clinic.endereco ? `${clinic.endereco}, ${clinic.cidade || ''} - ${clinic.estado || ''}, Brasil` : "Praça da Sé - Se, São Paulo - SP, 01001-000, Brazil")}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
                            className="w-full h-full border-0"
                            allowFullScreen
                            loading="lazy"
                            title={`Mapa de localização - ${clinic.nome}`}
                        ></iframe>
                    </div>
                </section>


                {/* Footer */}
                {/* Footer */}
                <footer className="bg-[#7A6DFA] pt-24 pb-8 px-6 border-t border-white/10 text-white" style={{ order: getOrder('social') }}>
                    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16 mb-16">
                        <div className="space-y-6">
                            <img src="/logo.png" alt="Logo" className="h-10 brightness-0 invert" />
                            <p className="text-2xl font-black text-white tracking-tighter">FISIO MORETTI</p>
                        </div>
                        <div className="space-y-6">
                            <h4 className="text-sm font-black text-white/80 uppercase tracking-[0.2em]">Profissionais</h4>
                            <ul className="space-y-3">
                                <li className="flex items-center gap-2 group cursor-pointer">
                                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                    <span className="text-sm font-bold text-white/80 group-hover:text-white transition-colors uppercase tracking-tight">Dr. Raphael Moretti</span>
                                </li>
                                <li className="flex items-center gap-2 group cursor-pointer">
                                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                    <span className="text-sm font-bold text-white/80 group-hover:text-white transition-colors uppercase tracking-tight">Dr. Fisioterapeuta 01</span>
                                </li>
                            </ul>
                        </div>
                        <div className="space-y-6">
                            <h4 className="text-sm font-black text-white/80 uppercase tracking-[0.2em]">Nossas Redes</h4>
                            <div className="flex flex-col gap-4">
                                {social.instagram && (
                                    <a
                                        href={`https://instagram.com/${social.instagram.replace('@', '')}`}
                                        target="_blank"
                                        onClick={handleSocialClick}
                                        className="flex items-center gap-3 text-sm font-bold text-white/80 hover:text-white transition-colors"
                                    >
                                        <Instagram size={20} className="text-white/80" /> {social.instagram}
                                    </a>
                                )}
                                <div className="flex gap-4">
                                    {social.facebook && <a href={social.facebook} target="_blank" onClick={handleSocialClick} className="p-2 border border-white/20 rounded-lg text-white/60 hover:text-white hover:border-white transition-all"><Facebook size={18} /></a>}
                                    {social.youtube && <a href={social.youtube} target="_blank" onClick={handleSocialClick} className="p-2 border border-white/20 rounded-lg text-white/60 hover:text-white hover:border-white transition-all"><Youtube size={18} /></a>}
                                    {social.linkedin && <a href={social.linkedin} target="_blank" onClick={handleSocialClick} className="p-2 border border-white/20 rounded-lg text-white/60 hover:text-white hover:border-white transition-all"><Linkedin size={18} /></a>}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="max-w-7xl mx-auto pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold text-white/60 uppercase tracking-widest">
                        <span>Todos os direitos reservados a FISIO MORETTI</span>
                        <div className="flex items-center gap-2">
                            <span>Criado por</span>
                            <span className="text-white font-black">FISIONLINE</span>
                        </div>
                    </div>
                </footer>
            </div>

            {/* Floating WhatsApp Button */}
            {
                clinic.whatsapp && (
                    <a
                        href={`https://wa.me/55${clinic.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        className="fixed bottom-8 right-8 bg-[#25D366] text-white px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl hover:scale-105 active:scale-95 transition-all z-[100] font-bold text-sm"
                    >
                        <Zap size={20} fill="white" /> Falar com atendente
                    </a>
                )
            }
            {/* Promotion Modal */}
            {
                showPromoModal && clinic.promo_image_url && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-fadeIn" onClick={() => setShowPromoModal(false)}></div>
                        <div className="relative bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full animate-scaleIn">
                            <button
                                onClick={() => setShowPromoModal(false)}
                                className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-all z-10 backdrop-blur-sm"
                            >
                                <X size={20} />
                            </button>
                            <div className="aspect-square w-full bg-slate-100 relative">
                                <img src={clinic.promo_image_url} alt="Promoção Especial" className="w-full h-full object-cover" />
                            </div>
                            {clinic.whatsapp && (
                                <div className="p-6 bg-white border-t border-slate-100">
                                    <button
                                        className="w-full py-4 bg-[#25D366] text-white rounded-xl font-black text-lg shadow-lg hover:shadow-[#25D366]/30 hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
                                        onClick={() => window.open(`https://wa.me/55${clinic.whatsapp.replace(/\D/g, '')}?text=Olá, vi a promoção "${clinic.nome}" na sua página e gostaria de mais informações!`, '_blank')}
                                    >
                                        <Zap size={24} fill="white" /> EU QUERO APROVEITAR
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
        </div >
    );
};

function SpecialtyCard({ icon, title, desc, onClick }: { icon: React.ReactNode; title: string; desc: string; onClick?: () => void }) {
    return (
        <div onClick={onClick} className="h-full bg-white p-8 rounded-[2rem] border border-slate-100 shadow-lg shadow-slate-200/50 hover:shadow-2xl hover:shadow-[#7A6DFA]/10 hover:-translate-y-2 transition-all duration-300 cursor-pointer flex flex-col items-start relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-150 duration-500">
                {React.cloneElement(icon as React.ReactElement, { size: 120 })}
            </div>

            <div className="w-16 h-16 bg-[#7A6DFA]/10 text-[#7A6DFA] rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#7A6DFA] group-hover:text-white transition-colors duration-300 shadow-sm group-hover:shadow-[0_4px_14px_0_rgba(122,109,250,0.39)]">
                {icon}
            </div>

            <h4 className="text-xl font-black text-slate-900 tracking-tight mb-3 pr-8 leading-tight group-hover:text-[#7A6DFA] transition-colors">{title}</h4>

            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-6 line-clamp-4 flex-grow">
                {desc}
            </p>

            <div className="flex items-center text-[#7A6DFA] font-bold text-xs uppercase tracking-widest gap-2 group-hover:gap-3 transition-all">
                Saiba mais <ChevronRight size={16} />
            </div>
        </div>
    );
}

function ProfessionalCard({ name, role, img, onClick }: { name: string, role: string, img: string, onClick?: () => void }) {
    return (
        <div className="group relative cursor-pointer" onClick={onClick}>
            <div className="relative rounded-[2rem] overflow-hidden aspect-[4/5] shadow-lg">
                <img src={img} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 scale-100 group-hover:scale-110" alt={name} />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-transparent opacity-80"></div>
                <div className="absolute inset-x-4 bottom-4 bg-white/95 backdrop-blur-sm p-6 rounded-2xl shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-all duration-500 border border-white/20">
                    <p className="text-[#7A6DFA] font-bold text-[10px] uppercase tracking-widest mb-1">{role}</p>
                    <div className="flex items-center justify-between">
                        <h4 className="text-lg font-black text-gray-900 tracking-tighter">{name}</h4>
                        <ChevronRight size={16} className="text-[#7A6DFA] opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function HourRow({ day, time }: { day: string, time: string }) {
    return (
        <div className="flex items-center justify-between p-4 bg-white/10 backdrop-blur-sm rounded-2xl">
            <span className="text-sm font-bold uppercase tracking-widest opacity-90">{day}</span>
            <div className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest ${time === 'FECHADO' ? 'bg-red-500/20 text-red-100' : 'bg-white/20 text-white'}`}>
                {time}
            </div>
        </div>
    );
}

function AnimatedCounter({ end, suffix = "" }: { end: number, suffix?: string }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let start = 0;
        const duration = 2000;
        if (end === 0) return;

        const timer = setInterval(() => {
            start += Math.ceil(end / 50);
            if (start >= end) {
                setCount(end);
                clearInterval(timer);
            } else {
                setCount(start);
            }
        }, 30);
        return () => clearInterval(timer);
    }, [end]);

    return <span>{count}{suffix}</span>;
}
