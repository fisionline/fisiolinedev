
-- Tabela para armazenar instâncias do WhatsApp por usuário
CREATE TABLE public.whatsapp_instances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    instance_name TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'disconnected', -- disconnected, qr_code, connecting, connected
    qrcode TEXT,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    integration_config JSONB DEFAULT '{}'::jsonb
);

-- Habilitar RLS
ALTER TABLE public.whatsapp_instances ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
CREATE POLICY "Users can view own instance" ON public.whatsapp_instances
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own instance" ON public.whatsapp_instances
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own instance" ON public.whatsapp_instances
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own instance" ON public.whatsapp_instances
    FOR DELETE USING (auth.uid() = user_id);

-- Índices
CREATE INDEX idx_whatsapp_instances_user_id ON public.whatsapp_instances(user_id);
