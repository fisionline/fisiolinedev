-- COMPLETE FINANCEIRO TABLE RECREATION
-- Execute this SQL in Supabase Dashboard SQL Editor

-- Drop existing table if it exists
DROP TABLE IF EXISTS public.FINANCEIRO CASCADE;

-- Create table with ALL required columns
CREATE TABLE public.FINANCEIRO (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Core transaction fields
    tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
    descricao TEXT NOT NULL,
    valor DECIMAL(10, 2) NOT NULL CHECK (valor > 0),
    data DATE NOT NULL,
    vencimento DATE,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pago', 'pendente', 'cancelado')),
    
    -- Optional categorization fields
    categoria TEXT,
    centro_custo TEXT,
    forma_pagamento TEXT,
    
    -- Optional clinic/patient linking
    IdClinica TEXT,
    agendamento_id BIGINT,
    IdPaciente TEXT,
    nomePaciente TEXT,
    ProcemimentoNome TEXT,
    
    -- Metadata
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_financeiro_user_id ON public.FINANCEIRO(user_id);
CREATE INDEX idx_financeiro_data ON public.FINANCEIRO(data);
CREATE INDEX idx_financeiro_tipo ON public.FINANCEIRO(tipo);
CREATE INDEX idx_financeiro_status ON public.FINANCEIRO(status);

-- Enable RLS
ALTER TABLE public.FINANCEIRO ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own records" ON public.FINANCEIRO
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own records" ON public.FINANCEIRO
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own records" ON public.FINANCEIRO
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own records" ON public.FINANCEIRO
    FOR DELETE USING (auth.uid() = user_id);

-- Verify table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'FINANCEIRO'
ORDER BY ordinal_position;
