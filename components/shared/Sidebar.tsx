
import React, { useState } from 'react';
import { Home, Calendar, Users, DollarSign, FileText, HelpCircle, Settings, ChevronLeft, ChevronRight, User, MessageCircle, ClipboardList, X, Cloud, BarChart3, Package, PieChart } from 'lucide-react';
import { ViewMode } from '../../types';
import { useTheme } from './ThemeContext';
import { menuItems } from '../../config/menuItems';

interface SidebarProps {
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
  currentUser?: any; // Add currentUser prop
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isMobileOpen, onMobileClose, currentUser }) => {
  const { clinicData } = useTheme();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const toggleSidebar = () => setIsCollapsed(!isCollapsed);

  const sidebarClasses = `
    text-white flex flex-col shadow-xl z-50 
    transition-all duration-300 ease-in-out
    fixed inset-y-0 left-0 md:sticky md:top-0 md:h-screen
    ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    ${isCollapsed ? 'md:w-20' : 'w-64'}
  `;

  const userName = currentUser?.nome || currentUser?.user_metadata?.nome || 'Usuário';
  const userAvatar = currentUser?.avatar_url;

  return (
    <>
      {isMobileOpen && <div className="fixed inset-0 bg-slate-900/60 z-40 md:hidden backdrop-blur-sm" onClick={onMobileClose} />}
      <aside className={sidebarClasses} style={{ backgroundColor: 'var(--primary-color)' }}>
        <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} h-20 shrink-0`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2 font-semibold text-xl tracking-tight animate-fadeIn">
              <img src="/logo.png" alt="Fisionline" className="h-9 object-contain brightness-0 invert" />
            </div>
          )}
          <button onClick={isMobileOpen ? onMobileClose : toggleSidebar} className="bg-white/10 rounded-lg p-2 hover:bg-white/20 transition-all text-white">
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1.5 py-6 overflow-y-auto no-scrollbar">
          {menuItems.map((item, index) => {
            const isActive = item.activeViews
              ? item.activeViews.includes(currentView)
              : currentView === item.view;

            return (
              <NavItem
                key={index}
                icon={<item.icon size={20} />}
                label={item.label}
                active={isActive}
                collapsed={isCollapsed}
                onClick={() => {
                  if (item.view === 'management') {
                    window.open('/?portal=admin', '_blank');
                  } else {
                    onNavigate(item.view || 'month');
                  }
                }}
              />
            );
          })}
        </nav>

        <div className="p-4 mt-auto border-t border-white/10 shrink-0">
          <div onClick={() => onNavigate('profile')} className={`bg-white/10 hover:bg-white/20 cursor-pointer transition-all text-white rounded-lg p-2.5 flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center border border-white/30 shadow-sm shrink-0 overflow-hidden">
              {userAvatar ? (
                <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User size={20} />
              )}
            </div>
            {!isCollapsed && <div className="flex-1 min-w-0"><p className="text-sm font-semibold truncate">{userName}</p><p className="text-[10px] text-white/70 font-medium tracking-wider uppercase">Minha Conta</p></div>}
          </div>
        </div>
      </aside>
    </>
  );
};

const NavItem = ({ icon, label, active, collapsed, onClick }: any) => (
  <div onClick={onClick} className={`flex items-center rounded-md cursor-pointer transition-all duration-200 group relative ${active ? 'bg-white font-semibold shadow-sm' : 'hover:bg-white/10 text-white/80 hover:text-white'} ${collapsed ? 'justify-center py-3' : 'gap-4 px-4 py-2.5'}`} style={active ? { color: 'var(--primary-color)' } : undefined}>
    <span className={`${active ? '' : 'text-white/70 group-hover:text-white'} transition-colors`} style={active ? { color: 'var(--primary-color)' } : undefined}>{icon}</span>
    {!collapsed && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
    {collapsed && <div className="absolute left-full ml-3 px-3 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all shadow-xl z-50 whitespace-nowrap translate-x-2 group-hover:translate-x-0">{label}</div>}
  </div>
);
