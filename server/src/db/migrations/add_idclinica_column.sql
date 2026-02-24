-- Add IdClinica column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'FINANCEIRO' 
        AND column_name = 'IdClinica'
    ) THEN
        ALTER TABLE public.FINANCEIRO ADD COLUMN IdClinica TEXT;
        CREATE INDEX IF NOT EXISTS idx_financeiro_idclinica ON public.FINANCEIRO(IdClinica);
    END IF;
END $$;

-- Verify columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'FINANCEIRO'
ORDER BY ordinal_position;
