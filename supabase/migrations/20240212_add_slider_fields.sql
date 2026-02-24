-- Add slider_images and slider_background_color columns to CLINICA table
ALTER TABLE "CLINICA" ADD COLUMN IF NOT EXISTS "slider_images" JSONB DEFAULT '[]'::JSONB;
ALTER TABLE "CLINICA" ADD COLUMN IF NOT EXISTS "slider_background_color" TEXT DEFAULT '#ffffff';
