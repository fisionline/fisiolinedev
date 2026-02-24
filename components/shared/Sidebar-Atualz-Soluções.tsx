

import React, { useState } from 'react';
import { Home, Calendar, Users, FileText, HelpCircle, Settings, ChevronLeft, ChevronRight, User, MessageCircle, ClipboardList, X, Cloud, DollarSign } from 'lucide-react';
import { ViewMode } from '../../types';

interface SidebarProps {
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isMobileOpen, onMobileClose }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const toggleSidebar = () => setIsCollapsed(!isCollapsed);

  const sidebarClasses = `
    bg-[#7B61FF] text-white flex flex-col shadow-xl z-50 
    transition-all duration-300 ease-in-out
    fixed inset-y-0 left-0 md:sticky md:top-0 md:h-screen
    ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    ${isCollapsed ? 'md:w-20' : 'w-64'}
  `;

  return (
    <>
      {isMobileOpen && <div className="fixed inset-0 bg-slate-900/60 z-40 md:hidden backdrop-blur-sm" onClick={onMobileClose} />}
      <aside className={sidebarClasses}>
        <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} h-20 shrink-0`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2 font-semibold text-xl tracking-tight animate-fadeIn">
              <Cloud size={28} className="fill-white/20" />
              <span>FISIONLINE</span>
            </div>
          )}
          <button onClick={isMobileOpen ? onMobileClose : toggleSidebar} className="bg-white/10 rounded-xl p-2 hover:bg-white/20 transition-all text-white">
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1.5 py-6 overflow-y-auto no-scrollbar">
          <NavItem icon={<Home size={20} />} label="Início" active={currentView === 'dashboard'} collapsed={isCollapsed} onClick={() => onNavigate('dashboard')} />
          <NavItem icon={<Calendar size={20} />} label="Agenda" active={['month', 'week', 'day', 'year'].includes(currentView)} collapsed={isCollapsed} onClick={() => onNavigate('month')} />
          <NavItem icon={<Users size={20} />} label="Pacientes" active={currentView === 'patients'} collapsed={isCollapsed} onClick={() => onNavigate('patients')} />
          <NavItem icon={<MessageCircle size={20} />} label="ZapFisio" active={currentView === 'zapfisio'} collapsed={isCollapsed} onClick={() => onNavigate('zapfisio')} />
          <NavItem icon={<ClipboardList size={20} />} label="Avaliações" active={currentView === 'evaluations'} collapsed={isCollapsed} onClick={() => onNavigate('evaluations')} />
          <NavItem icon={<FileText size={20} />} label="Procedimentos" active={currentView === 'procedures'} collapsed={isCollapsed} onClick={() => onNavigate('procedures')} />
          <NavItem icon={<DollarSign size={20} />} label="Financeiro" active={currentView === 'financial'} collapsed={isCollapsed} onClick={() => onNavigate('financial')} />
          <NavItem icon={<HelpCircle size={20} />} label="Suporte" active={currentView === 'support'} collapsed={isCollapsed} onClick={() => onNavigate('support')} />
          <NavItem icon={<Settings size={20} />} label="Ajustes" active={false} collapsed={isCollapsed} />
        </nav>

        <div className="p-4 mt-auto border-t border-white/10 shrink-0">
          <div onClick={() => onNavigate('profile')} className={`bg-white/10 hover:bg-white/20 cursor-pointer transition-all text-white rounded-2xl p-2.5 flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center border border-white/30 shadow-sm shrink-0"><User size={20} /></div>
            {!isCollapsed && <div className="flex-1 min-w-0"><p className="text-sm font-semibold truncate">Márcio Andrei</p><p className="text-[10px] text-white/70 font-medium tracking-wider uppercase">Minha Conta</p></div>}
          </div>
        </div>
      </aside>
    </>
  );
};

const NavItem = ({ icon, label, active, collapsed, onClick }: any) => (
  <div onClick={onClick} className={`flex items-center rounded-xl cursor-pointer transition-all duration-200 group relative ${active ? 'bg-white text-[#7B61FF] font-semibold shadow-md' : 'hover:bg-white/10 text-white/80 hover:text-white'} ${collapsed ? 'justify-center py-3' : 'gap-4 px-4 py-3'}`}>
    <span className={`${active ? 'text-[#7B61FF]' : 'text-white/70 group-hover:text-white'} transition-colors`}>{icon}</span>
    {!collapsed && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
    {collapsed && <div className="absolute left-full ml-3 px-3 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all shadow-xl z-50 whitespace-nowrap translate-x-2 group-hover:translate-x-0">{label}</div>}
  </div>
);
