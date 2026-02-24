
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import {
  User,
  Shield,
  Bell,
  Monitor,
  CreditCard,
  ChevronRight,
  LogOut,
  Save,
  Smartphone,
  Mail,
  Check,
  Building2,
  Calendar,
  FileText,
  MessageSquare,
  History,
  MapPin,
  Palette,
  FileSearch,
  Search,
  Lock,
  Database,
  Cookie,
  Download,
  Settings2,
  Layout,
  RotateCcw,
  Image as ImageIcon,
  Stethoscope,
  Users,
  Clock,
  Share2,
  Plus,
  Instagram,
  Facebook,
  Youtube,
  Linkedin,
  CheckCircle2,
  ExternalLink,
  Zap,
  X,
  QrCode,
  Activity,
  Play,
  Loader2
} from 'lucide-react';
import { ClinicSettings } from './ClinicSettings';
import { PersonalizationSettings } from './PersonalizationSettings';
import { MySubscription } from '../plans/MySubscription';
import { MembersManagement } from './MembersManagement';
import { SystemLogs } from './SystemLogs';
import { QRCodeSettings } from './QRCodeSettings';
import { DragDropSectionOrder } from './DragDropSectionOrder';
import { PublicProfile } from '../shared/PublicProfile';

// --- Sub-components (defined before Settings to avoid hoisting/initialization issues) ---

const MainTabButton = ({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`px-6 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${active ? 'bg-[#7B61FF] text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
  >
    {label}
  </button>
);

const SubTabButton = ({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all group ${active ? 'bg-indigo-50 text-[#7B61FF]' : 'text-slate-500 hover:bg-slate-100'}`}
  >
    <div className="flex items-center gap-3">
      <span className={active ? 'text-[#7B61FF]' : 'text-slate-400 group-hover:text-indigo-600'}>{icon}</span>
      <span className={`text-sm ${active ? 'font-bold' : 'font-semibold'}`}>{label}</span>
    </div>
    {active && <div className="w-1.5 h-1.5 bg-[#7B61FF] rounded-full"></div>}
  </button>
);

const PublicTabButton = ({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all ${active ? 'bg-slate-900 text-white font-bold shadow-md' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 font-medium'}`}
  >
    <span className={`${active ? 'text-white' : 'text-slate-400 opacity-70'}`}>{icon}</span>
    {label}
  </button>
);

type MainTab = 'account' | 'public_page' | 'users' | 'members' | 'policies' | 'logs' | 'backup' | 'subscription';
type SubTab = 'clinic' | 'personalization' | 'documents';
type PolicyTab = 'terms' | 'privacy' | 'lgpd' | 'cookies';
type PublicPageTab = 'initial' | 'header' | 'hero' | 'video' | 'indicators' | 'specialties' | 'professionals' | 'new_professionals' | 'hours' | 'location' | 'social' | 'qrcode' | 'personalization';

export const Settings: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState<MainTab>('account');
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('clinic');
  const [activePolicyTab, setActivePolicyTab] = useState<PolicyTab>('terms');
  const [activePublicPageTab, setActivePublicPageTab] = useState<PublicPageTab>('initial');
  const [isSaved, setIsSaved] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // States for Public Page Settings
  const [clinicId, setClinicId] = useState<string | null>(null);
  const [clinicSlug, setClinicSlug] = useState('');
  const [allowOnlineBooking, setAllowOnlineBooking] = useState(true);
  const [showTeam, setShowTeam] = useState(true);
  const [clinicName, setClinicName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#7B61FF');
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    facebook: '',
    youtube: '',
    linkedin: ''
  });
  const [videoUrl, setVideoUrl] = useState('');
  const [showPromo, setShowPromo] = useState(false);
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingPromo, setIsUploadingPromo] = useState(false);
  const [sectionOrder, setSectionOrder] = useState<string[]>(['specialties', 'video', 'professionals', 'hours', 'stats', 'map', 'contact']);
  const [stats, setStats] = useState({
    patients: 500, experience: 10, specialists: 6, satisfaction: 100,
    visits: 0, social_clicks: 0, qrcode_scans: 0, online_appointments: 0
  });
  const [onlineAppointments, setOnlineAppointments] = useState(0);
  const [fullClinicData, setFullClinicData] = useState<any>(null);

  // Slider State
  const [sliderImages, setSliderImages] = useState<any[]>([]);
  const [sliderBackgroundColor, setSliderBackgroundColor] = useState('#ffffff');
  const [isUploadingSlider, setIsUploadingSlider] = useState(false);

  // Header State
  const [headerConfig, setHeaderConfig] = useState({
    backgroundColor: '#ffffff',
    textColor: '#1e293b',
    ctaText: 'Agendar Agora',
    ctaVisible: true,
    badgeColor: '#ffffff',
    titleColor: '#ffffff',
    subtitleColor: '#ffffff',
    ctaBgColor: '#ffffff',
    ctaTextColor: '#7A6DFA'
  });

  const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.8): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = (maxWidth / width) * height;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error('Canvas to Blob failed'));
            },
            'image/webp',
            quality
          );
        };
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Load settings on mount
  useEffect(() => {
    const fetchClinicSettings = async () => {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Priority: Try to get data from the internal CLINICA table (primary source)
      const { data: internalClinic, error: clinicError } = await supabase
        .from('CLINICA')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (internalClinic && !clinicError) {
        setClinicId(internalClinic.id);
        setFullClinicData(internalClinic);
        setClinicName(internalClinic.NomeInstituicao || '');
        setWhatsapp(internalClinic.Telefone || '');
        setPrimaryColor(internalClinic.CorPrimaria || '#7B61FF');
        setLogoUrl(internalClinic.LogoLight || '');

        // Map other fields if they exist in CLINICA
        setClinicSlug(internalClinic.slug || '');
        setVideoUrl(internalClinic.video_url || '');
        setShowPromo(internalClinic.show_promo || false);
        setPromoImageUrl(internalClinic.promo_image_url || '');
        if (internalClinic.social_links) setSocialLinks(internalClinic.social_links);
        if (internalClinic.social_links) setSocialLinks(internalClinic.social_links);
        if (internalClinic.section_order) setSectionOrder(internalClinic.section_order);
        if (internalClinic.slider_images) setSliderImages(internalClinic.slider_images);
        if (internalClinic.slider_background_color) setSliderBackgroundColor(internalClinic.slider_background_color);
        if (internalClinic.header_configuration) setHeaderConfig(internalClinic.header_configuration);

        if (!internalClinic.slug && internalClinic.NomeInstituicao) {
          const slug = internalClinic.NomeInstituicao.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          setClinicSlug(slug);
        }
      } else {
        // Backup fallback: Try 'clinicas' if CLINICA is not available
        const { data, error } = await supabase
          .from('clinicas')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (data && !error) {
          setClinicId(data.id);
          setFullClinicData(data);
          setClinicName(data.nome || '');
          setWhatsapp(data.whatsapp || '');
          setLogoUrl(data.logo_url || '');
          setClinicSlug(data.slug || '');
          setPrimaryColor(data.primary_color || '#7B61FF');
        }
      }
    };

    if (activeMainTab === 'public_page') {
      fetchClinicSettings();

      // Fetch Real Appointments Count
      const fetchAppointmentsCount = async () => {
        try {
          const { count } = await supabase.from('AGENDAMENTOS').select('*', { count: 'exact', head: true });
          if (count !== null) setOnlineAppointments(count);
        } catch (e) {
          console.error('Error fetching appointments', e);
        }
      };
      fetchAppointmentsCount();
    }
  }, [activeMainTab]);

  // -- Preview Logic --
  const previewIframeRef = useRef<HTMLIFrameElement>(null);

  const sendPreviewData = useCallback(() => {
    if (previewIframeRef.current?.contentWindow) {
      const payload = {
        clinic: {
          ...fullClinicData,
          nome: clinicName,
          slug: clinicSlug,
          whatsapp,
          primary_color: primaryColor,
          social_links: socialLinks,
          video_url: videoUrl,
          show_promo: showPromo,
          promo_image_url: promoImageUrl,
          section_order: sectionOrder,
          slider_images: sliderImages,
          slider_background_color: sliderBackgroundColor,
          header_configuration: headerConfig,
          id: clinicId
        }
      };
      previewIframeRef.current.contentWindow.postMessage({ type: 'UPDATE_PREVIEW', payload }, '*');
    }
  }, [fullClinicData, clinicName, clinicSlug, whatsapp, primaryColor, socialLinks, videoUrl, showPromo, promoImageUrl, sectionOrder, clinicId]);

  // Sync when state changes
  useEffect(() => {
    sendPreviewData();
  }, [sendPreviewData]);

  // Sync when iframe says ready
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'PREVIEW_READY') {
        sendPreviewData();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [sendPreviewData]);

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handlePromoImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    setIsUploadingPromo(true);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('image', file);

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_URL}/api/upload-promo`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.status === 'success') {
        setPromoImageUrl(data.url);
      } else {
        alert('Erro no upload: ' + data.message);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Erro ao conectar com o servidor para upload.');
    } finally {
      setIsUploadingPromo(false);
    }
  };

  const handleSavePublicPage = async () => {
    setLoading(true);

    // Get current user to use as ID if no clinicId exists
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Sessão expirada. Por favor, faça login novamente.');
      setLoading(false);
      return;
    }

    const payload: any = {
      id: clinicId,
      user_id: user.id,
      NomeInstituicao: clinicName,
      Telefone: whatsapp,
      LogoLight: logoUrl,
      CorPrimaria: primaryColor,
      slug: clinicSlug,
      video_url: videoUrl,
      social_links: socialLinks,
      section_order: sectionOrder,
      show_promo: showPromo,
      promo_image_url: promoImageUrl,
      slider_images: sliderImages,
      slider_background_color: sliderBackgroundColor,
      header_configuration: headerConfig,
      public_page_active: true
    };

    const { data: savedData, error } = await supabase
      .from('CLINICA')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .maybeSingle();

    setLoading(false);

    if (!error) {
      if (savedData) {
        setClinicId(savedData.id);
        setFullClinicData(savedData); // Update fullClinicData after save
      }
      handleSave();
      setShowSuccessModal(true);
    } else {
      console.error('Save error:', error);
      if (error.code === '23505') {
        alert('Este link personalizado (slug) já está em uso por outra clínica. Por favor, altere o link na seção Configurações Iniciais.');
      } else {
        alert('Erro ao salvar: ' + error.message);
      }
    }
  };

  return (
    <div className="flex flex-col h-full animate-fadeIn max-w-[1400px] mx-auto w-full pb-10">

      {/* Redundant Title removed because App.tsx already provides a main header */}

      {/* Main Tabs Navigation (Horizontal) */}
      <div className="bg-white p-1 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-1 overflow-x-auto mb-8 no-scrollbar shrink-0">
        <MainTabButton label="Dados da conta" active={activeMainTab === 'account'} onClick={() => setActiveMainTab('account')} />
        <MainTabButton label="Minha Página" active={activeMainTab === 'public_page'} onClick={() => setActiveMainTab('public_page')} />
        <MainTabButton label="Usuários" active={activeMainTab === 'users'} onClick={() => setActiveMainTab('users')} />


        <MainTabButton label="Políticas" active={activeMainTab === 'policies'} onClick={() => setActiveMainTab('policies')} />
        <MainTabButton label="Backup" active={activeMainTab === 'backup'} onClick={() => setActiveMainTab('backup')} />
        <MainTabButton label="Assinatura" active={activeMainTab === 'subscription'} onClick={() => setActiveMainTab('subscription')} />
        <MainTabButton label="Logs" active={activeMainTab === 'logs'} onClick={() => setActiveMainTab('logs')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">

        {/* Secondary Navigation (Sidebar) */}
        <div className={`${(activeMainTab === 'users' || activeMainTab === 'members' || activeMainTab === 'backup' || activeMainTab === 'logs' || activeMainTab === 'subscription') ? 'hidden' : 'lg:col-span-3'} space-y-6`}>
          {activeMainTab === 'account' ? (
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 px-4">Dados da conta</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest px-4 mb-4">Configurações Gerais</p>

              <div className="space-y-2">
                <SubTabButton
                  icon={<Building2 size={18} />}
                  label="Dados da Clínica"
                  active={activeSubTab === 'clinic'}
                  onClick={() => setActiveSubTab('clinic')}
                />
                <SubTabButton
                  icon={<Palette size={18} />}
                  label="Personalização"
                  active={activeSubTab === 'personalization'}
                  onClick={() => setActiveSubTab('personalization')}
                />
                <SubTabButton
                  icon={<FileText size={18} />}
                  label="Documentos"
                  active={activeSubTab === 'documents'}
                  onClick={() => setActiveSubTab('documents')}
                />

              </div>
            </div>
          ) : activeMainTab === 'public_page' ? (
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 px-4">Minha Página</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest px-4 mb-4">Personalização do Site</p>

              <div className="space-y-1">
                <PublicTabButton icon={<Settings2 size={18} />} label="Configurações iniciais" active={activePublicPageTab === 'initial'} onClick={() => setActivePublicPageTab('initial')} />
                <PublicTabButton icon={<Layout size={18} />} label="Topo da Pagina" active={activePublicPageTab === 'header'} onClick={() => setActivePublicPageTab('header')} />
                <PublicTabButton icon={<ImageIcon size={18} />} label="Slider topo" active={activePublicPageTab === 'hero'} onClick={() => setActivePublicPageTab('hero')} />
                <PublicTabButton icon={<Play size={18} />} label="Vídeo Institucional" active={activePublicPageTab === 'video'} onClick={() => setActivePublicPageTab('video')} />
                <PublicTabButton icon={<Activity size={18} />} label="Indicadores" active={activePublicPageTab === 'indicators'} onClick={() => setActivePublicPageTab('indicators')} />
                <PublicTabButton icon={<Stethoscope size={18} />} label="Especialidades" active={activePublicPageTab === 'specialties'} onClick={() => setActivePublicPageTab('specialties')} />
                <PublicTabButton icon={<Users size={18} />} label="Profissionais" active={activePublicPageTab === 'professionals'} onClick={() => setActivePublicPageTab('professionals')} />
                <PublicTabButton icon={<Plus size={18} />} label="Novos Profissionais" active={activePublicPageTab === 'new_professionals'} onClick={() => setActivePublicPageTab('new_professionals')} />
                <PublicTabButton icon={<Clock size={18} />} label="Conf. Horarios" active={activePublicPageTab === 'hours'} onClick={() => setActivePublicPageTab('hours')} />
                <PublicTabButton icon={<MapPin size={18} />} label="Localização" active={activePublicPageTab === 'location'} onClick={() => setActivePublicPageTab('location')} />
                <PublicTabButton icon={<Share2 size={18} />} label="Redes Sociais" active={activePublicPageTab === 'social'} onClick={() => setActivePublicPageTab('social')} />
                <PublicTabButton icon={<QrCode size={18} />} label="Gerar QR Code" active={activePublicPageTab === 'qrcode'} onClick={() => setActivePublicPageTab('qrcode')} />

                <div className="pt-4 mt-4 border-t border-slate-100">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] px-4 mb-2">Aparência</p>
                  <PublicTabButton icon={<Palette size={18} />} label="Personalização" active={activePublicPageTab === 'personalization'} onClick={() => setActivePublicPageTab('personalization')} />
                </div>
              </div>
            </div>
          ) : activeMainTab === 'policies' ? (
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 px-4">Políticas</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest px-4 mb-4">Termos e Condições</p>
              <div className="space-y-2">
                <SubTabButton
                  icon={<FileText size={18} />}
                  label="Termos de Uso"
                  active={activePolicyTab === 'terms'}
                  onClick={() => setActivePolicyTab('terms')}
                />
                <SubTabButton
                  icon={<Shield size={18} />}
                  label="Política de Privacidade"
                  active={activePolicyTab === 'privacy'}
                  onClick={() => setActivePolicyTab('privacy')}
                />
                <SubTabButton
                  icon={<Lock size={18} />}
                  label="LGPD"
                  active={activePolicyTab === 'lgpd'}
                  onClick={() => setActivePolicyTab('lgpd')}
                />
                <SubTabButton
                  icon={<Cookie size={18} />}
                  label="Políticas de Cookies"
                  active={activePolicyTab === 'cookies'}
                  onClick={() => setActivePolicyTab('cookies')}
                />
              </div>
            </div>

          ) : activeMainTab !== 'users' && activeMainTab !== 'members' && activeMainTab !== 'backup' && activeMainTab !== 'logs' && activeMainTab !== 'subscription' && (
            <div className="p-4 bg-indigo-50 rounded-3xl border border-indigo-100 flex flex-col items-center justify-center text-center py-10">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-[#7B61FF] shadow-sm mb-4">
                <History size={24} />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">Outros</h4>
              <p className="text-xs text-slate-500 mt-1">Selecione uma categoria acima.</p>
            </div>
          )}


        </div>

        {/* Content Area */}
        <div className={`${(activeMainTab === 'users' || activeMainTab === 'members' || activeMainTab === 'backup' || activeMainTab === 'logs' || activeMainTab === 'subscription') ? 'lg:col-span-12' : 'lg:col-span-9'} space-y-6`}>

          {activeMainTab === 'account' ? (
            <>
              {/* Section Header */}
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-slate-800">
                  {activeSubTab === 'clinic' && 'Dados da Clínica'}
                  {activeSubTab === 'personalization' && 'Personalização Visual'}
                  {activeSubTab === 'documents' && 'Modelos de Documentos'}
                </h2>
                <p className="text-slate-500 font-medium">Informações básicas e de contato</p>
              </div>

              {/* Form Card */}
              <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="p-8 md:p-10 space-y-10">

                  {activeSubTab === 'clinic' && <ClinicSettings />}

                  {activeSubTab === 'personalization' && <PersonalizationSettings />}

                  {activeSubTab !== 'clinic' && activeSubTab !== 'personalization' && (
                    <div className="flex flex-col items-center justify-center py-20 text-center opacity-50">
                      <FileSearch size={48} className="text-slate-300 mb-4" />
                      <h4 className="text-lg font-bold text-slate-600">Em Desenvolvimento</h4>
                      <p className="text-sm text-slate-400 max-w-xs mx-auto">Esta seção de {activeSubTab === 'documents' ? 'Documentos' : ''} estará disponível em breve.</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (activeMainTab === 'users' || activeMainTab === 'members') ? (
            <MembersManagement />
          ) : activeMainTab === 'policies' ? (
            <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full animate-fadeIn">
              <div className="p-8 md:p-10 overflow-y-auto max-h-[700px]">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">
                  {activePolicyTab === 'terms' && 'Termos de Uso'}
                  {activePolicyTab === 'privacy' && 'Política de Privacidade'}
                  {activePolicyTab === 'lgpd' && 'LGPD - Lei Geral de Proteção de Dados'}
                  {activePolicyTab === 'cookies' && 'Políticas de Cookies'}
                </h2>

                <div className="prose prose-slate max-w-none text-slate-600 space-y-4">
                  {activePolicyTab === 'terms' && (
                    <>
                      <p><strong>1. Aceitação dos Termos</strong><br />Ao acessar e utilizar o sistema Fisionline, você concorda em cumprir e ficar vinculado aos seguintes termos e condições de uso.</p>
                      <p><strong>2. Descrição do Serviço</strong><br />O Fisionline é uma plataforma de gestão para clínicas de fisioterapia, oferecendo ferramentas para agendamento, prontuário eletrônico e gestão financeira.</p>
                      <p><strong>3. Responsabilidades do Usuário</strong><br />O usuário é responsável por manter a confidencialidade de suas credenciais de acesso e por todas as atividades que ocorram sob sua conta.</p>
                      <p><strong>4. Propriedade Intelectual</strong><br />Todo o conteúdo, design e código do sistema são propriedade exclusiva do Fisionline e estão protegidos pelas leis de direitos autorais.</p>
                      <p><strong>5. Cancelamento</strong><br />O usuário pode cancelar sua assinatura a qualquer momento, sujeito às condições estabelecidas no contrato de prestação de serviços.</p>
                    </>
                  )}
                  {activePolicyTab === 'privacy' && (
                    <>
                      <p><strong>1. Coleta de Informações</strong><br />Coletamos informações pessoais necessárias para o funcionamento do sistema, como nome, email e dados profissionais.</p>
                      <p><strong>2. Uso das Informações</strong><br />As informações coletadas são utilizadas para prover, manter e melhorar nossos serviços, bem como para comunicação com o usuário.</p>
                      <p><strong>3. Compartilhamento de Dados</strong><br />Não vendemos nem alugamos suas informações pessoais para terceiros. O compartilhamento ocorre apenas quando necessário para a prestação do serviço ou por obrigação legal.</p>
                      <p><strong>4. Segurança</strong><br />Empregamos medidas de segurança robustas para proteger seus dados contra acesso não autorizado.</p>
                    </>
                  )}
                  {activePolicyTab === 'lgpd' && (
                    <>
                      <p><strong>1. Seus Direitos</strong><br />Em conformidade com a Lei Geral de Proteção de Dados (LGPD), você tem o direito de acessar, corrigir e excluir seus dados pessoais armazenados em nosso sistema.</p>
                      <p><strong>2. Controlador de Dados</strong><br />O Fisionline atua como controlador dos dados pessoais inseridos na plataforma para fins de gestão de relacionamento com o cliente.</p>
                      <p><strong>3. Encarregado de Dados (DPO)</strong><br />Para questões relacionadas à proteção de dados, entre em contato com nosso DPO através do email dpo@fisionline.com.br.</p>
                    </>
                  )}
                  {activePolicyTab === 'cookies' && (
                    <>
                      <p><strong>1. O que são Cookies?</strong><br />Cookies são pequenos arquivos de texto armazenados em seu dispositivo para melhorar a experiência de navegação.</p>
                      <p><strong>2. Tipos de Cookies que Usamos</strong><br />Utilizamos cookies essenciais para autenticação e segurança, e cookies de análise para entender como o sistema é utilizado.</p>
                      <p><strong>3. Gerenciamento</strong><br />Você pode gerenciar ou desativar os cookies nas configurações do seu navegador, mas isso pode afetar a funcionalidade do sistema.</p>
                    </>
                  )}
                </div>
              </div>
              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                <button className="bg-[#7B61FF] text-white px-6 py-2.5 rounded-xl font-bold hover:bg-[#6A51E6] transition-colors shadow-lg shadow-indigo-100">
                  Imprimir Termo
                </button>
              </div>
            </div>
          ) : activeMainTab === 'public_page' ? (
            <div className="space-y-8 animate-fadeIn">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Minha Página</h2>
                  <p className="text-slate-500 font-medium mt-1">Gerencie a sua presença online e página de agendamento público.</p>
                </div>
                <button
                  onClick={() => window.open(`/public-profile?s=${clinicSlug}`, '_blank')}
                  className="flex items-center gap-2 px-6 py-3 bg-[#1A0DAB] text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-900/10 hover:shadow-blue-900/20 transition-all active:scale-95"
                >
                  <Monitor size={18} /> Visualizar Página
                </button>
              </div>

              {/* KPIs Section */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fadeIn">
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-indigo-200 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <Users size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-full">+12% hoje</span>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Total de Visitas</p>
                    <h4 className="text-2xl font-bold text-slate-800 mt-1">{stats.visits}</h4>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-blue-200 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                      <Calendar size={24} />
                    </div>
                    {stats.online_appointments > 0 && <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded-full">Manual</span>}
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Agendamentos Online</p>
                    <h4 className="text-2xl font-bold text-slate-800 mt-1">{stats.online_appointments || onlineAppointments}</h4>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-pink-200 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center text-pink-600 transition-colors group-hover:bg-pink-600 group-hover:text-white">
                      <Share2 size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-pink-500 bg-pink-50 px-2 py-1 rounded-full">Top: Instagram</span>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Acessos a Redes</p>
                    <h4 className="text-2xl font-bold text-slate-800 mt-1">{stats.social_clicks}</h4>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-purple-200 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 transition-colors group-hover:bg-purple-600 group-hover:text-white">
                      <QrCode size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-purple-500 bg-purple-50 px-2 py-1 rounded-full">Recente</span>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Acessos via QR Code</p>
                    <h4 className="text-2xl font-bold text-slate-800 mt-1">{stats.qrcode_scans}</h4>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden p-8 md:p-10">
                {activePublicPageTab === 'initial' ? (
                  <div className="max-w-2xl mx-auto space-y-10 animate-fadeIn py-4">
                    {/* Main Header */}
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 bg-indigo-50 rounded-[1.25rem] flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-100/50">
                        <Layout size={28} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Ordem das Seções</h3>
                        <p className="text-sm text-slate-500 font-medium">Arrastar os itens abaixo para definir qual conteúdo aparece primeiro na sua página.</p>
                      </div>
                    </div>

                    {/* Link Section */}
                    <div className="space-y-4">
                      <h4 className="text-base font-bold text-slate-700 ml-1">Link da sua página</h4>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 flex items-center bg-white border border-slate-200 rounded-[1.25rem] px-6 py-4 focus-within:ring-4 focus-within:ring-indigo-50 focus-within:border-indigo-400 transition-all shadow-sm">
                          <span className="text-slate-400 text-sm font-medium mr-1">fisionline.com.br/</span>
                          <input
                            type="text"
                            value={clinicSlug}
                            onChange={(e) => setClinicSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                            placeholder="sua-clinica"
                            className="flex-1 bg-transparent border-none outline-none text-slate-700 font-bold text-sm"
                          />
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(`fisionline.com.br/${clinicSlug}`);
                            handleSave();
                          }}
                          className="w-16 h-16 bg-indigo-50 text-[#1A0DAB] rounded-[1.25rem] flex items-center justify-center hover:bg-indigo-100 transition-all shadow-sm border border-indigo-100/50"
                        >
                          <Check size={24} />
                        </button>
                      </div>
                    </div>

                    {/* Drag and Drop Container */}
                    <div className="bg-slate-50/50 border border-slate-200 rounded-[2.5rem] p-8 space-y-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm border border-slate-100">
                          <div className="grid grid-cols-2 gap-1">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                              <div key={i} className="w-1 h-1 bg-slate-300 rounded-full"></div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Ordem das Seções</h4>
                          <p className="text-sm text-slate-500 font-medium">Arraste os itens abaixo para reorganizar sua página.</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <DragDropSectionOrder items={sectionOrder} onReorder={setSectionOrder} />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col items-center gap-8 pt-4">
                      <button
                        onClick={() => setSectionOrder(['specialties', 'video', 'professionals', 'hours', 'stats', 'map', 'contact'])}
                        className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-[0.2em] hover:text-slate-600 transition-colors"
                      >
                        <RotateCcw size={16} /> Restaurar Padrão
                      </button>

                      <button
                        onClick={handleSavePublicPage}
                        disabled={loading}
                        className={`w-full max-w-lg py-5 rounded-2xl text-white font-bold text-sm shadow-xl transition-all active:scale-[0.98] ${loading ? 'bg-slate-400' : 'bg-[#00BFA5] hover:bg-[#00A892] shadow-emerald-100'}`}
                      >
                        {loading ? 'Salvando...' : 'Salvar Alterações'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8 animate-fadeIn">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-6 mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-[#1A0DAB]">
                          {activePublicPageTab === 'header' && <Layout size={24} />}
                          {activePublicPageTab === 'hero' && <ImageIcon size={24} />}
                          {activePublicPageTab === 'video' && <Play size={24} />}
                          {activePublicPageTab === 'indicators' && <Activity size={24} />}
                          {activePublicPageTab === 'specialties' && <Stethoscope size={24} />}
                          {activePublicPageTab === 'professionals' && <Users size={24} />}
                          {activePublicPageTab === 'new_professionals' && <Plus size={24} />}
                          {activePublicPageTab === 'hours' && <Clock size={24} />}
                          {activePublicPageTab === 'location' && <MapPin size={24} />}
                          {activePublicPageTab === 'social' && <Share2 size={24} />}
                          {activePublicPageTab === 'personalization' && <Palette size={24} />}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-slate-800">
                            {activePublicPageTab === 'header' && 'Topo da Página'}
                            {activePublicPageTab === 'hero' && 'Slider topo'}
                            {activePublicPageTab === 'video' && 'Vídeo Institucional'}
                            {activePublicPageTab === 'indicators' && 'Indicadores'}
                            {activePublicPageTab === 'specialties' && 'Especialidades'}
                            {activePublicPageTab === 'professionals' && 'Profissionais'}
                            {activePublicPageTab === 'new_professionals' && 'Novos Profissionais'}
                            {activePublicPageTab === 'hours' && 'Conf. Horários'}
                            {activePublicPageTab === 'location' && 'Localização'}
                            {activePublicPageTab === 'social' && 'Redes Sociais'}
                            {activePublicPageTab === 'qrcode' && 'Gerar QR Code'}
                            {activePublicPageTab === 'personalization' && 'Personalização Visual'}
                          </h3>
                          <p className="text-sm text-slate-500 mt-1">Personalize os detalhes deste bloco da sua página pública.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-slate-600 uppercase tracking-widest transition-colors">Descartar</button>
                        <button
                          onClick={handleSavePublicPage}
                          disabled={loading}
                          className="px-10 py-3 bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-900/10 hover:shadow-emerald-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {loading ? 'Salvando...' : 'Salvar Alterações'}
                        </button>
                      </div>
                    </div>

                    {activePublicPageTab === 'header' ? (
                      <div className="max-w-4xl space-y-10 animate-fadeIn">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
                          {/* Left Column: Logo */}
                          <div className="space-y-4">
                            <label className="text-base font-bold text-slate-700 flex items-center gap-2">
                              Sua Logo
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-wider">Identidade</span>
                            </label>
                            <div
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'image/*';
                                input.onchange = async (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (!file) return;

                                  setIsUploadingLogo(true);
                                  try {
                                    const compressedBlob = await compressImage(file, 400, 0.9);
                                    const fileExt = 'webp';
                                    const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
                                    const filePath = `logos/${fileName}`;

                                    // Ensure fresh session to avoid "exp" claim timestamp errors
                                    const { data: { session } } = await supabase.auth.getSession();
                                    if (!session) {
                                      throw new Error('Sessão expirada. Por favor, recarregue a página e faça login novamente.');
                                    }

                                    const { error: uploadError } = await supabase.storage
                                      .from('clinic-branding')
                                      .upload(filePath, compressedBlob, {
                                        contentType: 'image/webp',
                                        upsert: true
                                      });

                                    if (uploadError) {
                                      console.error('Supabase Upload Error:', uploadError);
                                      throw uploadError;
                                    }

                                    const { data: { publicUrl } } = supabase.storage
                                      .from('clinic-branding')
                                      .getPublicUrl(filePath);

                                    setLogoUrl(publicUrl);
                                  } catch (err: any) {
                                    console.error('Logo upload error details:', err.message || err);
                                    alert(`Erro ao enviar a logo: ${err.message || 'Verifique as permissões de armazenamento.'}`);
                                  } finally {
                                    setIsUploadingLogo(false);
                                  }
                                };
                                input.click();
                              }}
                              className="relative group h-full"
                            >
                              <div className={`border-2 border-dashed rounded-[2rem] overflow-hidden transition-all cursor-pointer h-52 flex items-center justify-center ${logoUrl ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-indigo-300'}`}>
                                {logoUrl ? (
                                  <div className="p-6">
                                    <img src={logoUrl} alt="Logo Preview" className="max-h-32 object-contain" />
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center justify-center p-6 text-center">
                                    <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-3 text-slate-300 group-hover:text-indigo-500 transition-all group-hover:scale-110">
                                      {isUploadingLogo ? <Loader2 className="animate-spin" size={28} /> : <ImageIcon size={28} />}
                                    </div>
                                    <div className="space-y-0.5">
                                      <p className="text-sm font-bold text-slate-700">Enviar Logo</p>
                                      <p className="text-[10px] text-slate-400 font-medium italic">PNG, JPG, WEBP</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                              {logoUrl && (
                                <div className="absolute top-3 right-3 z-10">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setLogoUrl('');
                                    }}
                                    className="w-8 h-8 bg-white/90 backdrop-blur-sm text-rose-500 rounded-full flex items-center justify-center shadow-lg hover:bg-rose-500 hover:text-white transition-all scale-90 hover:scale-100"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right Column: Contact & Colors */}
                          <div className="space-y-6">

                            {/* Contact */}
                            <div className="space-y-4">
                              <label className="text-sm font-bold text-slate-500 ml-1">Whatsapp de Atendimento</label>
                              <div className="relative group">
                                <input
                                  type="tel"
                                  value={whatsapp}
                                  onChange={(e) => setWhatsapp(e.target.value)}
                                  className="w-full h-14 px-6 bg-white border border-slate-200 rounded-2xl outline-none focus:border-[#00BFA5] focus:ring-4 focus:ring-emerald-50 transition-all font-bold text-slate-900 shadow-sm"
                                  placeholder="(00) 00000-0000"
                                />
                              </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Colors */}
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-700">Cor de Fundo</label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                    <input
                                      type="color"
                                      value={headerConfig.backgroundColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, backgroundColor: e.target.value })}
                                      className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={headerConfig.backgroundColor}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, backgroundColor: e.target.value })}
                                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                  />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-700">Cor do Texto</label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                    <input
                                      type="color"
                                      value={headerConfig.textColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, textColor: e.target.value })}
                                      className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={headerConfig.textColor}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, textColor: e.target.value })}
                                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                  />
                                </div>
                              </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* CTA Config */}
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-slate-700">Botão de Ação (CTA)</label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={headerConfig.ctaVisible}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, ctaVisible: e.target.checked })}
                                    className="sr-only peer"
                                  />
                                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                              </div>

                              {headerConfig.ctaVisible && (
                                <div className="space-y-2 animate-fadeIn">
                                  <input
                                    type="text"
                                    value={headerConfig.ctaText}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, ctaText: e.target.value })}
                                    className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm placeholder:text-slate-300"
                                    placeholder="Texto do botão (Ex: Agendar Agora)"
                                  />
                                </div>
                              )}
                            </div>

                            <hr className="border-slate-100" />

                            {/* Hero Colors Section */}
                            <div className="space-y-4">
                              <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">Cores do Hero</h3>

                              {/* Badge Color */}
                              <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-600">Cor do Badge "Bem-vindo"</label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                    <input
                                      type="color"
                                      value={headerConfig.badgeColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, badgeColor: e.target.value })}
                                      className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={headerConfig.badgeColor}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, badgeColor: e.target.value })}
                                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                  />
                                </div>
                              </div>

                              {/* Title Color */}
                              <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-600">Cor do Título Principal</label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                    <input
                                      type="color"
                                      value={headerConfig.titleColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, titleColor: e.target.value })}
                                      className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={headerConfig.titleColor}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, titleColor: e.target.value })}
                                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                  />
                                </div>
                              </div>

                              {/* Subtitle Color */}
                              <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-600">Cor do Subtítulo</label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                    <input
                                      type="color"
                                      value={headerConfig.subtitleColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, subtitleColor: e.target.value })}
                                      className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={headerConfig.subtitleColor}
                                    onChange={(e) => setHeaderConfig({ ...headerConfig, subtitleColor: e.target.value })}
                                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                  />
                                </div>
                              </div>

                              {/* CTA Button Colors */}
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className="text-sm font-bold text-slate-600">Fundo do Botão</label>
                                  <div className="flex items-center gap-2">
                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                      <input
                                        type="color"
                                        value={headerConfig.ctaBgColor}
                                        onChange={(e) => setHeaderConfig({ ...headerConfig, ctaBgColor: e.target.value })}
                                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                      />
                                    </div>
                                    <input
                                      type="text"
                                      value={headerConfig.ctaBgColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, ctaBgColor: e.target.value })}
                                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-bold text-slate-600">Texto do Botão</label>
                                  <div className="flex items-center gap-2">
                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                                      <input
                                        type="color"
                                        value={headerConfig.ctaTextColor}
                                        onChange={(e) => setHeaderConfig({ ...headerConfig, ctaTextColor: e.target.value })}
                                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                                      />
                                    </div>
                                    <input
                                      type="text"
                                      value={headerConfig.ctaTextColor}
                                      onChange={(e) => setHeaderConfig({ ...headerConfig, ctaTextColor: e.target.value })}
                                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-600 outline-none uppercase"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                          </div>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'hero' ? (
                      <div className="max-w-4xl space-y-10 animate-fadeIn">

                        {/* 1. Background Color */}
                        <div className="space-y-4">
                          <label className="text-base font-bold text-slate-700">Cor de Fundo da Seção</label>
                          <div className="flex items-center gap-4">
                            <div className="relative overflow-hidden w-16 h-16 rounded-2xl border border-slate-200 shadow-sm cursor-pointer">
                              <input
                                type="color"
                                value={sliderBackgroundColor}
                                onChange={(e) => setSliderBackgroundColor(e.target.value)}
                                className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 m-0 border-0 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={sliderBackgroundColor}
                                onChange={(e) => setSliderBackgroundColor(e.target.value)}
                                className="w-32 h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-700 uppercase"
                              />
                              <p className="text-xs text-slate-400">Hex Code</p>
                            </div>
                          </div>
                        </div>

                        <hr className="border-slate-100" />

                        {/* 2. Slider Images List */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <label className="text-base font-bold text-slate-700">Imagens do Slider ({sliderImages.length}/5)</label>
                            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">Máximo 5 imagens</span>
                          </div>

                          {sliderImages.length > 0 ? (
                            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                              <table className="w-full">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                  <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-widest">Imagem</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-widest">Ordem</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-widest">Ações</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {sliderImages.map((img, index) => (
                                    <tr key={index} className="group hover:bg-slate-50 transition-colors">
                                      <td className="px-6 py-4">
                                        <div className="w-32 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                          <img src={img.url} alt={`Slider ${index}`} className="w-full h-full object-cover" />
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="text-sm font-bold text-slate-600">#{index + 1}</span>
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                        <button
                                          onClick={() => {
                                            const newImages = sliderImages.filter((_, i) => i !== index);
                                            setSliderImages(newImages);
                                          }}
                                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                          title="Remover imagem"
                                        >
                                          <div className="w-5 h-5 flex items-center justify-center border-2 border-current rounded-full">
                                            <X size={12} strokeWidth={3} />
                                          </div>
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 text-center">
                              <p className="text-sm text-slate-500 font-medium">Nenhuma imagem adicionada ao slider.</p>
                            </div>
                          )}
                        </div>

                        {/* 3. Upload Area */}
                        {sliderImages.length < 5 && (
                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Adicionar Nova Imagem</label>
                            <div className="relative group">
                              <div className="border-2 border-dashed border-indigo-200 rounded-[2rem] overflow-hidden bg-slate-50 hover:bg-slate-100/50 transition-all cursor-pointer">
                                <div className="h-40 w-full flex flex-col items-center justify-center text-center">
                                  {isUploadingSlider ? (
                                    <div className="flex flex-col items-center gap-3">
                                      <Loader2 className="animate-spin text-indigo-500" size={32} />
                                      <p className="text-sm font-bold text-indigo-500">Processando imagem...</p>
                                    </div>
                                  ) : (
                                    <>
                                      <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-3 text-slate-300 group-hover:text-indigo-500 transition-colors">
                                        <ImageIcon size={24} />
                                      </div>
                                      <div className="space-y-1">
                                        <p className="text-base font-bold text-slate-700">Clique para selecionar</p>
                                        <p className="text-xs text-slate-400 font-medium italic">Recomendado: 1920 x 600 px</p>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploadingSlider}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  setIsUploadingSlider(true);
                                  try {
                                    const compressedBlob = await compressImage(file, 1920, 0.85);
                                    const fileExt = 'webp';
                                    const fileName = `slider_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
                                    const filePath = `slider/${fileName}`;

                                    const { data: { session } } = await supabase.auth.getSession();
                                    if (!session) throw new Error('No session');

                                    const { error: uploadError } = await supabase.storage
                                      .from('clinic-branding')
                                      .upload(filePath, compressedBlob, { contentType: 'image/webp', upsert: true });

                                    if (uploadError) throw uploadError;

                                    const { data: { publicUrl } } = supabase.storage
                                      .from('clinic-branding')
                                      .getPublicUrl(filePath);

                                    setSliderImages([...sliderImages, { id: Date.now(), url: publicUrl }]);
                                  } catch (err: any) {
                                    console.error('Slider upload error:', err);
                                    alert('Erro ao enviar imagem do slider.');
                                  } finally {
                                    setIsUploadingSlider(false);
                                    // Clear input
                                    e.target.value = '';
                                  }
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                              />
                            </div>
                          </div>
                        )}

                        <hr className="border-slate-100" />

                        {/* 4. Title and Subtitle inputs */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Título do Banner</label>
                            <input
                              type="text"
                              placeholder="Ex: Sistema de Gestão para Fisioterapeuta"
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Subtítulo do Banner</label>
                            <input
                              type="text"
                              placeholder="Ex: A solução completa para sua clínica"
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                        </div>

                        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-500 shadow-sm">
                            <Check size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-emerald-800">Dica de SEO</p>
                            <p className="text-xs text-emerald-600 font-medium">Use palavras-chave no título para melhorar o ranking nos buscadores.</p>
                          </div>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'video' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Vídeo Institucional</h4>
                          <p className="text-sm text-slate-500 font-medium">Insira um vídeo de apresentação ou uma promoção especial para seus pacientes.</p>
                        </div>

                        <div className="space-y-6">
                          {/* Video URL Input */}
                          <div className="space-y-3">
                            <label className="text-base font-bold text-slate-700 flex items-center gap-2">
                              <Youtube size={20} className="text-red-500" />
                              Link do Vídeo (YouTube/Vimeo)
                            </label>
                            <input
                              type="text"
                              value={videoUrl}
                              onChange={(e) => setVideoUrl(e.target.value)}
                              placeholder="https://youtube.com/..."
                              className="w-full h-14 px-5 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all font-medium text-slate-900 shadow-sm"
                            />
                          </div>

                          <div className="h-px bg-slate-100"></div>

                          {/* Promotion Toggle */}
                          <div className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl cursor-pointer hover:bg-slate-100 transition-all group" onClick={() => setShowPromo(!showPromo)}>
                            <div className="flex items-center gap-4">
                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${showPromo ? 'bg-amber-100 text-amber-600' : 'bg-white text-slate-400 group-hover:text-amber-500'}`}>
                                <Zap size={24} />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-800">Apresentar Promoção</p>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Exibir modal com ofertas ao acessar a página</p>
                              </div>
                            </div>
                            <div className={`w-14 h-7 rounded-full relative transition-colors ${showPromo ? 'bg-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-slate-300'}`}>
                              <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all ${showPromo ? 'right-1' : 'left-1'}`}></div>
                            </div>
                          </div>

                          {/* Promo Image Upload */}
                          {showPromo && (
                            <div className="space-y-3 animate-fadeIn">
                              <label className="text-base font-bold text-slate-700 block">Imagem da Promoção</label>

                              <div className="relative group">
                                <div className={`border-2 border-dashed rounded-[2rem] p-10 transition-all ${promoImageUrl ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'}`}>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handlePromoImageUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                    disabled={isUploadingPromo}
                                  />

                                  <div className="flex flex-col items-center justify-center text-center gap-4">
                                    {isUploadingPromo ? (
                                      <div className="flex flex-col items-center gap-2">
                                        <div className="animate-spin text-indigo-500"><Loader2 size={32} /></div>
                                        <p className="text-xs font-bold text-indigo-500 animate-pulse">Carregando...</p>
                                      </div>
                                    ) : promoImageUrl ? (
                                      <>
                                        <div className="w-full aspect-square max-w-[200px] rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white relative z-10 transition-transform group-hover:scale-105">
                                          <img src={promoImageUrl} className="w-full h-full object-cover" alt="Preview da promoção" />
                                        </div>
                                        <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 flex items-center gap-2">
                                          <CheckCircle2 size={16} className="text-emerald-500" />
                                          <span className="text-xs font-bold text-slate-600">Imagem da Promoção</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Clique para substituir</p>
                                      </>
                                    ) : (
                                      <>
                                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-indigo-400 mb-2 shadow-sm border border-slate-100">
                                          <ImageIcon size={32} />
                                        </div>
                                        <div>
                                          <p className="text-sm font-bold text-slate-700">Clique para selecionar</p>
                                          <p className="text-xs text-slate-400 font-medium mt-1">Formatos aceitos: JPG, PNG ou WEBP (Max 2MB)</p>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : activePublicPageTab === 'indicators' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Indicadores da Página</h4>
                          <p className="text-sm text-slate-500 font-medium">Configure os números em destaque que aparecem para os seus pacientes na página pública.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Pacientes Atendidos</label>
                            <input
                              type="number"
                              value={stats.patients}
                              onChange={(e) => setStats({ ...stats, patients: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Anos de Experiência</label>
                            <input
                              type="number"
                              value={stats.experience}
                              onChange={(e) => setStats({ ...stats, experience: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Especialistas</label>
                            <input
                              type="number"
                              value={stats.specialists}
                              onChange={(e) => setStats({ ...stats, specialists: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Satisfação (%)</label>
                            <input
                              type="number"
                              value={stats.satisfaction}
                              onChange={(e) => setStats({ ...stats, satisfaction: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>

                          <div className="col-span-1 md:col-span-2 pt-4 border-t border-slate-100">
                            <h5 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">Ajuste Manual do Dashboard</h5>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Total de Visitas (Página)</label>
                            <input
                              type="number"
                              value={stats.visits || 0}
                              onChange={(e) => setStats({ ...stats, visits: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Acessos a Redes</label>
                            <input
                              type="number"
                              value={stats.social_clicks || 0}
                              onChange={(e) => setStats({ ...stats, social_clicks: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Scans QR Code</label>
                            <input
                              type="number"
                              value={stats.qrcode_scans || 0}
                              onChange={(e) => setStats({ ...stats, qrcode_scans: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Agendamentos Online</label>
                            <input
                              type="number"
                              value={stats.online_appointments || 0}
                              onChange={(e) => setStats({ ...stats, online_appointments: Number(e.target.value) })}
                              className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium text-slate-900 shadow-sm"
                            />
                          </div>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'specialties' ? (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h4 className="text-base font-bold text-slate-700">Especialidades em destaque</h4>
                            <p className="text-sm text-slate-500 font-medium">Selecione as especialidades que deseja exibir na sua página principal.</p>
                          </div>
                          <button className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-md hover:bg-emerald-600 transition-all">
                            <Plus size={18} /> Adicionar
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          {[
                            {
                              id: 1,
                              title: 'Fisioterapia Ortopédica',
                              desc: 'Focada no tratamento de disfunções musculoesqueléticas, articulares e pós-operatórios.',
                              selected: true
                            },
                            {
                              id: 2,
                              title: 'Fisioterapia do Trabalho',
                              desc: 'Atua na prevenção e tratamento de doenças ocupacionais e melhoria da ergonomia.',
                              selected: true
                            },
                            {
                              id: 3,
                              title: 'Fisioterapia Respiratória',
                              desc: 'Auxilia no tratamento de doenças pulmonares crônicas e agudas, melhorando a capacidade respiratória.',
                              selected: true
                            },
                            {
                              id: 4,
                              title: 'Fisioterapia Neurológica',
                              desc: 'Especializada na reabilitação de pacientes com distúrbios do sistema nervoso central e periférico.',
                              selected: true
                            },
                            {
                              id: 5,
                              title: 'Fisioterapia Ginecológica e Obstetra',
                              desc: 'Concentra-se nas necessidades específicas das mulheres em diferentes fases da vida, incluindo gestação e pós-parto.',
                              selected: false
                            }
                          ].map((spec) => (
                            <div
                              key={spec.id}
                              className={`p-5 rounded-2xl border-2 transition-all cursor-pointer group flex items-start gap-4 ${spec.selected ? 'border-indigo-500 bg-white shadow-md' : 'border-slate-100 bg-slate-50/30 hover:border-slate-200'}`}
                            >
                              <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 shadow-sm border ${spec.selected ? 'bg-indigo-50 border-indigo-100 text-indigo-600' : 'bg-white border-slate-100 text-slate-400 group-hover:text-slate-600'}`}>
                                <Stethoscope size={28} />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <h5 className={`font-bold ${spec.selected ? 'text-slate-900' : 'text-slate-600'}`}>{spec.title}</h5>
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${spec.selected ? 'bg-indigo-600 text-white' : 'border-2 border-slate-200 text-transparent'}`}>
                                    <Check size={14} strokeWidth={3} />
                                  </div>
                                </div>
                                <p className={`text-sm font-medium leading-relaxed ${spec.selected ? 'text-slate-500' : 'text-slate-400'}`}>
                                  {spec.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                      </div>
                    ) : activePublicPageTab === 'professionals' ? (
                      <div className="space-y-8">
                        <div className="flex flex-col items-center justify-center text-center space-y-2 mb-8">
                          <div className="px-4 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-[10px] font-bold uppercase tracking-widest">Profissionais</div>
                          <h4 className="text-2xl font-bold text-slate-800">Nossa equipe de profissionais</h4>
                          <p className="text-sm text-slate-500 font-medium max-w-lg">Selecione quais profissionais da sua clínica devem aparecer na página pública de agendamento.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                          {[
                            {
                              id: 1,
                              name: 'Raphael Moretti',
                              role: 'Fisioterapeuta',
                              doc: '74371-F',
                              active: true,
                              image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
                            },
                            {
                              id: 2,
                              name: 'Fisioterapeuta 01',
                              role: 'Fisioterapeuta',
                              doc: '00000-X',
                              active: true,
                              image: 'https://images.unsplash.com/photo-1559839734-2b71f1536783?auto=format&fit=crop&q=80&w=400'
                            },
                            {
                              id: 3,
                              name: 'Dr. Lucas Silva',
                              role: 'Osteopata',
                              doc: '123456-G',
                              active: false,
                              image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
                            }
                          ].map((pro) => (
                            <div key={pro.id} className="relative group rounded-[2rem] overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-xl transition-all h-[420px]">
                              {/* Background Image / Placeholder */}
                              <div className="absolute inset-0 grayscale-[20%] group-hover:grayscale-0 transition-all duration-500">
                                <img src={pro.image} alt={pro.name} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent"></div>
                              </div>

                              {/* Toggle Switch Top Right */}
                              <div className="absolute top-4 right-4 z-20">
                                <button className={`w-12 h-6 rounded-full relative transition-colors ${pro.active ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30' : 'bg-slate-400/50 backdrop-blur-md'}`}>
                                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${pro.active ? 'right-1' : 'left-1'}`}></div>
                                </button>
                              </div>

                              {/* Professional Info Overlay (White Card at bottom) */}
                              <div className="absolute bottom-6 left-6 right-6 z-10">
                                <div className="bg-white/95 backdrop-blur-sm p-5 rounded-2xl shadow-xl border border-white/20 transform transition-transform group-hover:-translate-y-1">
                                  <h5 className="text-indigo-700 font-bold text-lg leading-tight">{pro.name}</h5>
                                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-1">{pro.doc}</p>

                                  <div className="mt-3 flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${pro.active ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                      {pro.active ? 'Visível no site' : 'Oculto no site'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Hover Effect Layer */}
                              <div className="absolute inset-0 bg-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                            </div>
                          ))}
                        </div>

                        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex items-start gap-4">
                          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-blue-500 shadow-sm shrink-0">
                            <Users size={24} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-blue-800">Sincronização Automática</p>
                            <p className="text-xs text-blue-600 font-medium leading-relaxed">
                              Os profissionais listados acima são importados automaticamente do seu cadastro de usuários.
                              Use o botão de alternância em cada card para decidir quem aparece para os pacientes.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'new_professionals' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Gestão de Profissionais</h4>
                          <p className="text-sm text-slate-500 font-medium">Adicione novos membros à sua equipe ou gerencie os acessos.</p>
                        </div>

                        <div className="bg-indigo-50 border border-indigo-100 rounded-[2rem] p-8 flex flex-col items-center text-center">
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm mb-4">
                            <Plus size={32} />
                          </div>
                          <h5 className="text-xl font-bold text-slate-900 mb-2">Novo Profissional</h5>
                          <p className="text-sm text-slate-500 mb-8 max-w-sm">Para adicionar um novo profissional, você deve criar um novo usuário com o perfil de fisioterapeuta ou administrador.</p>
                          <button
                            onClick={() => setActiveMainTab('users')}
                            className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-2"
                          >
                            <Users size={18} /> Ir para Gestão de Usuários
                          </button>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'hours' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Horários de funcionamento</h4>
                          <p className="text-sm font-bold text-amber-500 mt-1">
                            Para informar que está <span className="uppercase">*FECHADO</span> deixe o campo em branco
                          </p>
                        </div>

                        <div className="space-y-4">
                          {[
                            { day: 'Domingo', start: '23:00', end: '23:00' },
                            { day: 'Segunda', start: '07:00', end: '17:00' },
                            { day: 'Terça', start: '07:00', end: '17:00' },
                            { day: 'Quarta', start: '07:00', end: '17:00' },
                            { day: 'Quinta', start: '07:00', end: '17:00' },
                            { day: 'Sexta', start: '07:00', end: '17:00' },
                            { day: 'Sábado', start: '07:00', end: '10:00' },
                          ].map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:border-indigo-100 hover:bg-slate-50 transition-all group">
                              <span className="text-base font-bold text-slate-700 w-32">{item.day}</span>

                              <div className="flex items-center gap-4 flex-1 justify-end">
                                <input
                                  type="text"
                                  defaultValue={item.start}
                                  placeholder="--:--"
                                  className="w-24 h-10 text-center bg-white border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 shadow-sm transition-all"
                                />
                                <span className="text-slate-400 font-bold">-</span>
                                <input
                                  type="text"
                                  defaultValue={item.end}
                                  placeholder="--:--"
                                  className="w-24 h-10 text-center bg-white border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 shadow-sm transition-all"
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pt-6 border-t border-slate-100">
                          <div className="space-y-3">
                            <label className="text-base font-bold text-slate-700">Duração do intervalo</label>
                            <div className="relative">
                              <select className="w-full h-14 px-5 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all font-medium text-slate-900 shadow-sm appearance-none">
                                <option value="" disabled selected>Duração do intervalo</option>
                                <option value="15">15 minutos</option>
                                <option value="30">30 minutos</option>
                                <option value="60">1 hora</option>
                              </select>
                              <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                <ChevronRight size={18} className="rotate-90" />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-4">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-amber-500 shadow-sm shrink-0">
                            <Clock size={20} />
                          </div>
                          <p className="text-xs text-amber-700 font-medium leading-relaxed">
                            Esses horários definem quando sua clínica estará disponível para agendamentos online na página pública.
                            Certifique-se de que os horários coincidam com a jornada dos seus profissionais.
                          </p>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'location' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Localização</h4>
                          <p className="text-sm text-slate-500 font-medium">Defina onde os seus pacientes podem encontrar a clínica fisicamente.</p>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-base font-bold text-slate-700">Endereço da sua clínica</label>
                            <input
                              type="text"
                              placeholder="Digite o endereço aqui"
                              className="w-full h-14 px-5 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all font-medium text-slate-900 shadow-sm"
                            />
                          </div>

                          <div className="relative rounded-[2rem] overflow-hidden border border-slate-200 shadow-inner group">
                            <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
                              <img
                                src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&q=80&w=800"
                                alt="Map"
                                className="w-full h-full object-cover opacity-60 grayscale-[30%] group-hover:grayscale-0 transition-all duration-700"
                              />
                              <div className="absolute inset-0 bg-indigo-900/10"></div>
                            </div>
                            <div className="relative h-64 flex items-center justify-center">
                              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-2xl animate-bounce">
                                <MapPin size={24} className="text-red-500 fill-red-100" />
                              </div>
                            </div>
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md px-4 py-2 rounded-full text-[10px] font-bold text-slate-600 shadow-sm border border-white/20">
                              Visualização do Mapa (Google Maps)
                            </div>
                          </div>
                        </div>

                        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-4">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-500 shadow-sm shrink-0">
                            <Search size={20} />
                          </div>
                          <p className="text-xs text-blue-700 font-medium leading-relaxed">
                            Dica: Mantenha o endereço completo para que o Google Maps consiga gerar a rota precisa para seus pacientes via GPS.
                          </p>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'social' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Redes sociais</h4>
                          <p className="text-sm text-slate-500 font-medium">Aumente sua autoridade conectando seus perfis sociais.</p>
                        </div>

                        <div className="space-y-4">
                          {[
                            { icon: <Instagram size={24} />, placeholder: '@fisionline_app', color: 'text-pink-500', bg: 'bg-pink-50' },
                            { icon: <Facebook size={24} />, placeholder: 'Link do Facebook', color: 'text-blue-600', bg: 'bg-blue-50' },
                            { icon: <Youtube size={24} />, placeholder: 'Link do Youtube', color: 'text-red-600', bg: 'bg-red-50' },
                            { icon: <Linkedin size={24} />, placeholder: 'Link do Linkedin', color: 'text-blue-700', bg: 'bg-blue-50' },
                          ].map((social, idx) => (
                            <div key={idx} className="flex items-center gap-4">
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-slate-100 shadow-sm ${social.bg} ${social.color}`}>
                                {social.icon}
                              </div>
                              <input
                                type="text"
                                placeholder={social.placeholder}
                                className="flex-1 h-14 px-5 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all font-medium text-slate-900 shadow-sm"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-start gap-4">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-500 shadow-sm shrink-0">
                            <Share2 size={20} />
                          </div>
                          <p className="text-xs text-emerald-700 font-medium leading-relaxed">
                            Os links das redes sociais aparecerão no rodapé da sua página pública para converter visitantes em seguidores.
                          </p>
                        </div>
                      </div>
                    ) : activePublicPageTab === 'qrcode' ? (
                      <QRCodeSettings clinicSlug={clinicSlug} />
                    ) : activePublicPageTab === 'personalization' ? (
                      <div className="max-w-2xl space-y-8 animate-fadeIn">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">Personalização Visual</h4>
                          <p className="text-sm text-slate-500 font-medium">Ajuste as cores, fontes e o estilo geral da sua página pública.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Cor Primária</label>
                            <div className="flex items-center gap-4">
                              <input
                                type="color"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                                className="w-14 h-14 rounded-xl border-0 p-0 cursor-pointer overflow-hidden shadow-sm"
                              />
                              <input
                                type="text"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                                className="flex-1 h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-700"
                              />
                            </div>
                          </div>

                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Tema da Página</label>
                            <div className="flex gap-2">
                              {['light', 'dark', 'glass'].map((theme) => (
                                <button
                                  key={theme}
                                  className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-all capitalize"
                                >
                                  {theme}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-8 flex flex-col items-center text-center">
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-indigo-400 mb-4 shadow-sm">
                            <Palette size={32} />
                          </div>
                          <h5 className="text-base font-bold text-slate-900">Configurações de Estilo</h5>
                          <p className="text-xs text-slate-500 mt-2 max-w-xs">Em breve você terá controle total sobre tipografia, raios de borda e novos temas pré-definidos.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Título da Seção</label>
                            <input type="text" className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-400 font-medium" placeholder="Ex: Nossas Especialidades" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Subtítulo (Opcional)</label>
                            <textarea className="w-full h-24 p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-400 font-medium resize-none" placeholder="Breve descrição sobre esta seção..."></textarea>
                          </div>
                        </div>
                        <div className="bg-slate-50 rounded-3xl border border-dashed border-slate-200 p-8 flex flex-col items-center justify-center text-center">
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 mb-4 border border-slate-100">
                            <Palette size={32} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-600">Configurações visuais em breve</h4>
                          <p className="text-xs text-slate-400 mt-1 px-8">Estamos preparando ferramentas avançadas de personalização para este bloco.</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : activeMainTab === 'backup' ? (
            <div className="space-y-8 animate-fadeIn">
              {/* Header Section */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Backup</h2>
                  <p className="text-slate-500 font-medium mt-1">Realize o backup de todos os registros indicados abaixo.</p>
                </div>

                <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-sm font-bold text-slate-600 px-2">De</span>
                  <input
                    type="date"
                    defaultValue="2026-01-20"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                  />
                  <span className="text-sm font-bold text-slate-600 px-2">Até</span>
                  <input
                    type="date"
                    defaultValue="2026-01-21"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                  />
                </div>
              </div>

              {/* Backup Items List */}
              <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                {[
                  { title: 'Agendamentos', desc: 'Fazer o download de todos os dados de agendamentos da conta' },
                  { title: 'Procedimentos', desc: 'Fazer o download de todos os dados de procedimentos da conta' },
                  { title: 'Financeiro (Fluxo de Caixa)', desc: 'Fazer o download de todos os dados de financeiro da conta' },
                  { title: 'Financeiro (Mensalidades)', desc: 'Fazer o download de todos os dados de financeiro da conta' },
                  { title: 'Pacientes (Dados Pessoais)', desc: 'Fazer o download de todos os dados de pacientes da conta' },
                  { title: 'Pacientes (Diagnóstico)', desc: 'Fazer o download de todos os dados de diagnóstico da conta' },
                  { title: 'Pacientes (Evolução)', desc: 'Fazer o download de todos os dados de evolução da conta' },
                  { title: 'Pacientes (Avaliação Clínica)', desc: 'Fazer o download de todos os dados de avaliação clínica da conta' },
                  { title: 'Pacientes (Exame Clínico / Físico)', desc: 'Fazer o download de todos os dados de exame clínico / físico da conta' },
                ].map((item, index) => (
                  <div key={index} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">{item.title}</h3>
                      <p className="text-slate-500 text-sm">{item.desc}</p>
                    </div>
                    <button className="w-10 h-10 rounded-xl bg-indigo-50 text-[#7B61FF] flex items-center justify-center hover:bg-[#7B61FF] hover:text-white transition-all shadow-sm hover:shadow-md hover:shadow-indigo-200">
                      <Download size={20} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : activeMainTab === 'subscription' ? (
            <MySubscription />
          ) : (
            <SystemLogs />
          )}
        </div >
      </div >

      {/* Success Modal */}
      {
        showSuccessModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-fadeIn" onClick={() => setShowSuccessModal(false)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-10 flex flex-col items-center text-center animate-scaleIn">
              <button
                onClick={() => setShowSuccessModal(false)}
                className="absolute top-6 right-6 p-2 bg-slate-50 text-slate-400 rounded-full hover:bg-slate-100 hover:text-slate-600 transition-all"
              >
                <X size={20} />
              </button>

              <div className="w-24 h-24 bg-emerald-50 rounded-[2rem] flex items-center justify-center text-emerald-500 mb-8 animate-bounceIn">
                <CheckCircle2 size={48} strokeWidth={2.5} />
              </div>

              <h3 className="text-2xl font-black text-slate-900 tracking-tighter mb-4">Configurações Salvas!</h3>
              <p className="text-slate-500 font-medium leading-relaxed mb-8">
                As atualizações da sua página pública foram realizadas com sucesso e já estão no ar.
              </p>

              <div className="w-full space-y-3">
                <button
                  onClick={() => {
                    window.open(`/public-profile?s=${clinicSlug}`, '_blank');
                    setShowSuccessModal(false);
                  }}
                  className="w-full py-4 bg-[#1A0DAB] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-800 transition-all flex items-center justify-center gap-3"
                >
                  <ExternalLink size={18} /> Visualizar Página
                </button>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="w-full py-4 bg-slate-50 text-slate-500 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-all"
                >
                  Continuar editando
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};
