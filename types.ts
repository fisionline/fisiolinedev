
import React from 'react';

export type ViewMode = 'month' | 'week' | 'day' | 'year' | 'dashboard' | 'patients' | 'profile' | 'support' | 'procedures' | 'zapfisio' | 'evaluations' | 'medical_record' | 'financial' | 'planos' | 'settings' | 'management' | 'stock' | 'reports' | 'subscription';

export type AuthPage = 'login' | 'reset' | '404' | 'landing' | 'renew' | 'update_password' | 'clinic_suspended';

export interface CalendarEvent {
  id: string;
  time: string;
  patientName: string;
  color: 'yellow' | 'red' | 'black' | 'cyan' | 'gray';
  isMore?: boolean;
  moreCount?: number;
  procedure?: string;
  complaint?: string;
  sessionNumber?: number;
  totalSessions?: number;
  status?: 'realizado' | 'pendente' | 'cancelado' | 'confirmado';
  date?: Date;
  photo?: string | null;
  missed?: boolean;
  missedReason?: string;
  missedDescription?: string;
}

export interface DayData {
  day: number;
  month: 'prev' | 'current' | 'next';
  events: CalendarEvent[];
  isToday?: boolean;
  dateObj?: Date;
  isBlocked?: boolean; // New property
}

export interface SidebarItem {
  label: string;
  icon: React.ReactNode;
  isActive?: boolean;
}

export interface Patient {
  id: string;
  name: string;
  secondaryInfo?: string;
  lastVisit?: string;
  status: 'Ativo' | 'Inativo';
  avatarColor?: string;
  image?: string;
}

export type ProcedureType = 'individual' | 'pacote' | 'mensal';

export interface Procedure {
  id: string;
  name: string;
  price: number;
  type: ProcedureType;
  colorClass: string;
  customColor?: string;
  description?: string;
  sessions?: number;
  professionalPercentage?: number;
}

export interface Evaluation {
  id: string;
  patientName: string;
  date: string;
  type: string;
  status: 'Concluída' | 'Pendente';
  professional: string;
}

export interface Launch {
  id: string;
  date: string;
  description: string;
  value: number;
  tipo: 'Compra' | 'Doação' | string;
  fornecedor: string;
  status: 'Pago' | 'Pendente' | string;
}

