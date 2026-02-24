-- Create table for scheduled messages
CREATE TABLE IF NOT EXISTS whatsapp_schedule (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID, -- Links to clinic if applicable
    patient_name TEXT,
    patient_phone TEXT NOT NULL,
    message_body TEXT NOT NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    sent_at TIMESTAMP WITH TIME ZONE
);

-- Create table for message templates
CREATE TABLE IF NOT EXISTS whatsapp_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID, -- Links to clinic if applicable
    type TEXT NOT NULL CHECK (type IN ('confirmation', 'payment_reminder', 'birthday', 'post_appointment')),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(clinic_id, type)
);
