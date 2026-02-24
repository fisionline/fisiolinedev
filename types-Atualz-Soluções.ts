
import React from 'react';

export type ViewMode = 'month' | 'week' | 'day' | 'year' | 'dashboard' | 'patients' | 'profile' | 'support' | 'procedures' | 'zapfisio' | 'evaluations' | 'medical_record' | 'financial';

export type AuthPage = 'login' | 'reset' | '404' | 'landing';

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
}

export interface DayData {
  day: number;
  month: 'prev' | 'current' | 'next';
  events: CalendarEvent[];
  isToday?: boolean;
  dateObj?: Date; 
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
