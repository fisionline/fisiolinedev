-- Add header_configuration column to CLINICA table with all customizable color fields
ALTER TABLE "CLINICA" ADD COLUMN IF NOT EXISTS "header_configuration" JSONB DEFAULT '{
  "backgroundColor": "#ffffff", 
  "textColor": "#1e293b", 
  "ctaText": "Agendar Agora", 
  "ctaVisible": true,
  "badgeColor": "#ffffff",
  "titleColor": "#ffffff",
  "subtitleColor": "#ffffff",
  "ctaBgColor": "#ffffff",
  "ctaTextColor": "#7A6DFA"
}'::JSONB;
