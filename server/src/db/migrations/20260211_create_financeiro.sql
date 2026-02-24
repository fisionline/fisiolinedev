-- Create FINANCEIRO table for financial transaction management
CREATE TABLE IF NOT EXISTS public.FINANCEIRO (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    IdClinica TEXT, -- Matches AGENDAMENTOS.IdClinica format
    
    -- Transaction Details
    tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
    descricao TEXT NOT NULL,
    valor DECIMAL(10, 2) NOT NULL CHECK (valor > 0),
    data DATE NOT NULL,
    vencimento DATE,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pago', 'pendente', 'cancelado')),
    
    -- Categorization
    categoria TEXT,
    centro_custo TEXT,
    forma_pagamento TEXT,
    
    -- Appointment Link (optional - only for appointment-generated transactions)
    -- Note: AGENDAMENTOS.Id is BIGINT, not UUID
    agendamento_id BIGINT REFERENCES public.AGENDAMENTOS(Id) ON DELETE CASCADE,
    IdPaciente TEXT, -- Matches AGENDAMENTOS.IdPaciente format
    nomePaciente TEXT, -- Matches AGENDAMENTOS.nomePaciente format
    ProcemimentoNome TEXT, -- Matches AGENDAMENTOS.ProcemimentoNome format
    
    -- Metadata
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_financeiro_user_id ON public.FINANCEIRO(user_id);
CREATE INDEX idx_financeiro_idclinica ON public.FINANCEIRO(IdClinica);
CREATE INDEX idx_financeiro_data ON public.FINANCEIRO(data);
CREATE INDEX idx_financeiro_agendamento_id ON public.FINANCEIRO(agendamento_id);
CREATE INDEX idx_financeiro_tipo ON public.FINANCEIRO(tipo);
CREATE INDEX idx_financeiro_status ON public.FINANCEIRO(status);

-- RLS Policies
ALTER TABLE public.FINANCEIRO ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own financial records" ON public.FINANCEIRO
    FOR SELECT USING (
        auth.uid() = user_id 
        OR EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid() 
            AND (id = FINANCEIRO.user_id OR owner_id::text = FINANCEIRO.IdClinica)
        )
    );

CREATE POLICY "Users can insert own financial records" ON public.FINANCEIRO
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own financial records" ON public.FINANCEIRO
    FOR UPDATE USING (
        auth.uid() = user_id 
        OR EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid() 
            AND owner_id::text = FINANCEIRO.IdClinica
        )
    );

CREATE POLICY "Users can delete own financial records" ON public.FINANCEIRO
    FOR DELETE USING (
        auth.uid() = user_id 
        OR EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid() 
            AND owner_id::text = FINANCEIRO.IdClinica
        )
    );
