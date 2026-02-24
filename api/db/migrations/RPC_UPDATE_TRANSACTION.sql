-- Função RPC para ATUALIZAR transações financeiras (Bypass de cache de schema da API)
-- Execute no Supabase SQL Editor: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/sql/new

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
    UPDATE public.FINANCEIRO SET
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
