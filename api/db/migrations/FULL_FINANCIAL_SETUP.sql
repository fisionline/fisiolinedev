-- 🛠️ SCRIPT COMPLETO DE CORREÇÃO DO MÓDULO FINANCEIRO
-- Execute este script INTEGRALMENTE no Supabase SQL Editor para corrigir todos os problemas.
-- Link: https://supabase.com/dashboard/project/_/sql/new

-- 1. GARANTIR A ESTRUTURA DA TABELA (Sem apagar dados existentes se possível)
CREATE TABLE IF NOT EXISTS public.FINANCEIRO (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
    descricao TEXT NOT NULL,
    valor DECIMAL(10, 2) NOT NULL CHECK (valor > 0),
    data DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pago', 'pendente', 'cancelado')),
    vencimento DATE,
    categoria TEXT,
    centro_custo TEXT,
    forma_pagamento TEXT,
    observacoes TEXT,
    IdClinica TEXT,
    agendamento_id BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Garantir índices
CREATE INDEX IF NOT EXISTS idx_financeiro_user_id ON public.FINANCEIRO(user_id);
CREATE INDEX IF NOT EXISTS idx_financeiro_data ON public.FINANCEIRO(data);

-- Habilitar RLS
ALTER TABLE public.FINANCEIRO ENABLE ROW LEVEL SECURITY;

-- Política de Segurança (Permissiva para o dono)
DROP POLICY IF EXISTS "Users allow all on own records" ON public.FINANCEIRO;
CREATE POLICY "Users allow all on own records" ON public.FINANCEIRO
    FOR ALL USING (auth.uid() = user_id);

-- ==============================================================================
-- 2. FUNÇÃO DE LISTAGEM (get_transactions)
-- Previne erro de schema cache e garante filtros corretos
-- ==============================================================================
CREATE OR REPLACE FUNCTION get_transactions(
    p_user_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
BEGIN
    SELECT jsonb_agg(t) INTO v_result
    FROM (
        SELECT *
        FROM public.FINANCEIRO
        WHERE user_id = p_user_id
        AND data >= p_start_date
        AND data <= p_end_date
        ORDER BY data DESC, created_at DESC
    ) t;

    RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

-- ==============================================================================
-- 3. FUNÇÃO DE ADIÇÃO (add_transaction)
-- ==============================================================================
CREATE OR REPLACE FUNCTION add_transaction(
    p_user_id UUID,
    p_tipo TEXT,
    p_descricao TEXT,
    p_valor DECIMAL,
    p_data DATE,
    p_vencimento DATE DEFAULT NULL,
    p_status TEXT DEFAULT 'pendente',
    p_categoria TEXT DEFAULT NULL,
    p_centro_custo TEXT DEFAULT NULL,
    p_forma_pagamento TEXT DEFAULT NULL,
    p_observacoes TEXT DEFAULT NULL,
    p_id_clinica TEXT DEFAULT NULL,
    p_agendamento_id BIGINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
BEGIN
    INSERT INTO public.FINANCEIRO (
        user_id, tipo, descricao, valor, data, vencimento, status, 
        categoria, centro_custo, forma_pagamento, observacoes, IdClinica, agendamento_id
    ) VALUES (
        p_user_id, p_tipo, p_descricao, p_valor, p_data, COALESCE(p_vencimento, p_data), p_status, 
        p_categoria, p_centro_custo, p_forma_pagamento, p_observacoes, p_id_clinica, p_agendamento_id
    )
    RETURNING to_jsonb(FINANCEIRO.*) INTO v_result;

    RETURN v_result;
END;
$$;

-- ==============================================================================
-- 4. FUNÇÃO DE ATUALIZAÇÃO (update_transaction)
-- ==============================================================================
CREATE OR REPLACE FUNCTION update_transaction(
    p_id UUID,
    p_user_id UUID,
    p_descricao TEXT,
    p_valor DECIMAL,
    p_data DATE,
    p_vencimento DATE DEFAULT NULL,
    p_status TEXT DEFAULT 'pendente',
    p_categoria TEXT DEFAULT NULL,
    p_centro_custo TEXT DEFAULT NULL,
    p_forma_pagamento TEXT DEFAULT NULL,
    p_observacoes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
BEGIN
    UPDATE public.FINANCEIRO
    SET 
        descricao = p_descricao,
        valor = p_valor,
        data = p_data,
        vencimento = COALESCE(p_vencimento, p_data),
        status = p_status,
        categoria = p_categoria,
        centro_custo = p_centro_custo,
        forma_pagamento = p_forma_pagamento,
        observacoes = p_observacoes,
        updated_at = NOW()
    WHERE id = p_id AND user_id = p_user_id
    RETURNING to_jsonb(FINANCEIRO.*) INTO v_result;

    RETURN v_result;
END;
$$;
