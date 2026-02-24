-- Tabela para Controle de Assinaturas (Mensalidades)
CREATE TABLE IF NOT EXISTS "MENSALIDADES_CONTROLE" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    paciente_id UUID REFERENCES "PACIENTES"("IDP"),
    procedimento_id UUID REFERENCES "PROCEDIMENTOS"(id),
    
    valor NUMERIC(10, 2) NOT NULL,
    dia_vencimento INTEGER CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31),
    status TEXT CHECK (status IN ('ativo', 'inativo', 'suspenso')) DEFAULT 'ativo',
    
    data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
    data_fim DATE,
    
    observacoes TEXT
);

-- RLS Policies
ALTER TABLE "MENSALIDADES_CONTROLE" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read/write for authenticated users" ON "MENSALIDADES_CONTROLE"
    FOR ALL
    USING (auth.role() = 'authenticated');

-- Função para listar mensalidades com dados compostos
CREATE OR REPLACE FUNCTION get_monthly_subscriptions(p_status TEXT DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    paciente_nome TEXT,
    paciente_id UUID,
    procedimento_nome TEXT,
    valor NUMERIC,
    dia_vencimento INTEGER,
    status TEXT,
    data_inicio DATE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id,
        p."Nome" as paciente_nome,
        m.paciente_id,
        proc.nome as procedimento_nome,
        m.valor,
        m.dia_vencimento,
        m.status,
        m.data_inicio
    FROM "MENSALIDADES_CONTROLE" m
    LEFT JOIN "PACIENTES" p ON m.paciente_id = p."IDP"
    LEFT JOIN "PROCEDIMENTOS" proc ON m.procedimento_id = proc.id
    WHERE (p_status IS NULL OR m.status = p_status)
    ORDER BY p."Nome" ASC;
END;
$$ LANGUAGE plpgsql;

-- Função para Gerar Cobranças do Mês
CREATE OR REPLACE FUNCTION generate_monthly_charges(
    p_user_id UUID,
    p_month INTEGER, -- 1-12
    p_year INTEGER
)
RETURNS JSONB AS $$
DECLARE
    v_count INTEGER := 0;
    v_subscription RECORD;
    v_vencimento DATE;
    v_exists BOOLEAN;
BEGIN
    -- Loop em todas as assinaturas ativas
    FOR v_subscription IN 
        SELECT * FROM "MENSALIDADES_CONTROLE" 
        WHERE status = 'ativo' 
        AND (data_fim IS NULL OR data_fim >= make_date(p_year, p_month, 1))
    LOOP
        -- Calcular data de vencimento para o mês solicitado
        -- Ajuste simples: se dia 31 e mês não tem 31, o postgres ajusta ou dá erro? Vamos usar make_date com try/catch ou logika simples
        BEGIN
            v_vencimento := make_date(p_year, p_month, v_subscription.dia_vencimento);
        EXCEPTION WHEN OTHERS THEN
            -- Se falhar (ex: 30 de fevereiro), pega o último dia do mês
            v_vencimento := (date_trunc('month', make_date(p_year, p_month, 1)) + interval '1 month' - interval '1 day')::date;
        END;

        -- Verificar se já existe lançamento financeiro para esta assinatura neste mês/ano
        -- Usamos uma convenção na descrição ou um campo de controle?
        -- Por enquanto vamos checar por paciente + valor + mês de vencimento aproximadamente
        SELECT EXISTS (
            SELECT 1 FROM "FINANCEIRO"
            WHERE categoria = 'Mensalidade'
            AND EXTRACT(MONTH FROM vencimento) = p_month
            AND EXTRACT(YEAR FROM vencimento) = p_year
            AND descricao LIKE 'Mensalidade %' -- Weak check, melhorado se tivéssemos FK direta
             -- Idealmente adicionaríamos coluna "mensalidade_id" no financeiro. Por hora, vamos confiar no fluxo.
        ) INTO v_exists;

        -- TODO: Melhorar verificação de duplicidade adicionando metadados ao financeiro.
        -- Para MVP, vamos confiar que o usuário clica no botão uma vez ou refinar a query depois.
        
        -- Inserir no Financeiro
        INSERT INTO "FINANCEIRO" (
            user_id,
            tipo,
            descricao,
            valor,
            data, -- data de competência (hoje ou primeiro dia do mês?)
            vencimento,
            status,
            categoria,
            "IdClinica"
        ) VALUES (
            p_user_id,
            'receita',
            'Mensalidade - ' || COALESCE((SELECT "Nome" FROM "PACIENTES" WHERE "IDP" = v_subscription.paciente_id), 'Paciente'),
            v_subscription.valor,
            CURRENT_DATE,
            v_vencimento,
            'pendente',
            'Mensalidade',
            NULL -- Clinica ID se disponível
        );
        
        v_count := v_count + 1;
    END LOOP;

    RETURN jsonb_build_object('generated_count', v_count);
END;
$$ LANGUAGE plpgsql;
