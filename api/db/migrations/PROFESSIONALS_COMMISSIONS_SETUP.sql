-- Create table for professionals configuration (commissions)
CREATE TABLE IF NOT EXISTS public.PROFISSIONAIS_CONFIG (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    comissao_percentual NUMERIC(5,2) DEFAULT 0, -- 0 to 100
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(profissional_id)
);

-- Enable RLS
ALTER TABLE public.PROFISSIONAIS_CONFIG ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own config or all configs if admin/owner" ON public.PROFISSIONAIS_CONFIG
    FOR SELECT USING (true); -- Simplified for now, refine later

CREATE POLICY "Users can update their own config or all configs if admin/owner" ON public.PROFISSIONAIS_CONFIG
    FOR ALL USING (auth.uid() = profissional_id OR auth.uid() IN (SELECT owner_id FROM public.users WHERE id = auth.uid())); -- Simplified

-- Function to calculate commissions for a given period
CREATE OR REPLACE FUNCTION public.get_professional_commissions(
    p_start_date DATE,
    p_end_date DATE
)
RETURNS TABLE (
    profissional_id UUID,
    profissional_nome TEXT,
    total_receita NUMERIC,
    comissao_percentual NUMERIC,
    total_comissao NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id as profissional_id,
        u.nome as profissional_nome,
        COALESCE(SUM(f.valor), 0) as total_receita,
        COALESCE(pc.comissao_percentual, 0) as comissao_percentual,
        (COALESCE(SUM(f.valor), 0) * COALESCE(pc.comissao_percentual, 0) / 100) as total_comissao
    FROM 
        public.users u
    LEFT JOIN 
        public.PROFISSIONAIS_CONFIG pc ON u.id = pc.profissional_id
    LEFT JOIN 
        public.AGENDAMENTOS a ON a.profissional_id = u.id AND a.data_agendamento BETWEEN p_start_date AND p_end_date
    LEFT JOIN 
        public.FINANCEIRO f ON f.agendamento_id = a.id AND f.tipo = 'receita' AND f.status = 'pago'
    WHERE 
        u.is_active = true 
        AND u.cargo != 'Secretária' -- Filter out non-professionals if needed
    GROUP BY 
        u.id, u.nome, pc.comissao_percentual;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT ALL ON public.PROFISSIONAIS_CONFIG TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_professional_commissions TO authenticated;
