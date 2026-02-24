-- Função RPC para adicionar transações financeiras (Bypass de cache de schema da API)
-- Execute no Supabase SQL Editor: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/sql/new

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
    v_new_id UUID;
    v_result JSONB;
BEGIN
    INSERT INTO public.FINANCEIRO (
        user_id,
        tipo,
        descricao,
        valor,
        data,
        vencimento,
        status,
        categoria,
        centro_custo,
        forma_pagamento,
        observacoes,
        IdClinica,
        agendamento_id
    ) VALUES (
        p_user_id,
        p_tipo,
        p_descricao,
        p_valor,
        p_data,
        COALESCE(p_vencimento, p_data),
        p_status,
        p_categoria,
        p_centro_custo,
        p_forma_pagamento,
        p_observacoes,
        p_id_clinica,
        p_agendamento_id
    )
    RETURNING to_jsonb(FINANCEIRO.*) INTO v_result;

    RETURN v_result;
END;
$$;
