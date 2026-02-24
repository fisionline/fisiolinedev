-- Função RPC para LISTAR transações financeiras (Bypass de cache de schema da API)
-- Execute no Supabase SQL Editor: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/sql/new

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

    -- Retorna array vazio se não houver resultados (em vez de null)
    RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;
