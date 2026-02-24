import React from 'react';
import {
    Home,
    Calendar,
    Users,
    DollarSign,
    FileText,
    HelpCircle,
    Settings,
    MessageCircle,
    ClipboardList,
    BarChart3,
    PieChart
} from 'lucide-react';
import { ViewMode } from '../types';

export interface MenuItem {
    icon: React.ElementType;
    label: string;
    view?: ViewMode;
    activeViews?: string[]; // For items that are active for multiple views (like Agenda)
}

export const menuItems: MenuItem[] = [
    {
        icon: Home,
        label: "Início",
        view: 'dashboard'
    },
    {
        icon: Calendar,
        label: "Agenda",
        activeViews: ['month', 'week', 'day', 'year']
    },
    {
        icon: Users,
        label: "Pacientes",
        view: 'patients'
    },
    {
        icon: MessageCircle,
        label: "ZapFisio",
        view: 'zapfisio'
    },
    {
        icon: ClipboardList,
        label: "Avaliações",
        view: 'evaluations'
    },
    {
        icon: DollarSign,
        label: "Financeiro",
        view: 'financial'
    },
    {
        icon: FileText,
        label: "Procedimentos",
        view: 'procedures'
    },

    /* Stock was commented out in original Sidebar, keeping it out or we can uncomment if needed
    {
      icon: Package,
      label: "Estoque",
      view: 'stock'
    },
    */
    {
        icon: PieChart,
        label: "Relatórios",
        view: 'reports'
    },
    {
        icon: HelpCircle,
        label: "Suporte",
        view: 'support'
    },
    {
        icon: Settings,
        label: "Configurações",
        view: 'settings'
    }
];
