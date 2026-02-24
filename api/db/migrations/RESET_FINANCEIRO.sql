-- ⚠️ ATENÇÃO: ESTE SCRIPT APAGARÁ TODOS OS DADOS DA TABELA FINANCEIRO
-- Execute no Supabase SQL Editor: https://supabase.com/dashboard/project/fazqpjrvtbmpuahufuvx/sql/new

-- 1. Dropar tabela existente e suas dependências
DROP TABLE IF EXISTS public.FINANCEIRO CASCADE;

-- 2. Recriar tabela com schema correto e completo
CREATE TABLE public.FINANCEIRO (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Campos Obrigatórios
    tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
    descricao TEXT NOT NULL,
    valor DECIMAL(10, 2) NOT NULL CHECK (valor > 0),
    data DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pago', 'pendente', 'cancelado')),
    
    -- Campos Opcionais (garantindo que existam para evitar erro de schema cache)
    vencimento DATE,
    categoria TEXT,
    centro_custo TEXT,
    forma_pagamento TEXT,
    observacoes TEXT,
    IdClinica TEXT, -- Adicionado explicitamente para compatibilidade
    agendamento_id BIGINT, -- Para link com agendamentos
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Criar índices para performance
CREATE INDEX idx_financeiro_user_id ON public.FINANCEIRO(user_id);
CREATE INDEX idx_financeiro_data ON public.FINANCEIRO(data);
CREATE INDEX idx_financeiro_tipo ON public.FINANCEIRO(tipo);
CREATE INDEX idx_financeiro_status ON public.FINANCEIRO(status);

-- 4. Habilitar RLS (Segurança)
ALTER TABLE public.FINANCEIRO ENABLE ROW LEVEL SECURITY;

-- 5. Criar Política de Acesso (Dono vê e edita tudo)
CREATE POLICY "Users allow all on own records" ON public.FINANCEIRO
    FOR ALL USING (auth.uid() = user_id);

-- 6. Comentário para forçar atualização de cache do Supabase
COMMENT ON TABLE public.FINANCEIRO IS 'Tabela financeira recriada e corrigida em 2026-02-11';

-- 7. Verificação final (retorna as colunas criadas)
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'FINANCEIRO'
ORDER BY ordinal_position;
