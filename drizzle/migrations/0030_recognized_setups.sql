ALTER TABLE public.autopilot_settings ADD COLUMN IF NOT EXISTS setup_recognition_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.scan_log ADD COLUMN IF NOT EXISTS recognized_setups jsonb;
ALTER TABLE public.signal_scores ADD COLUMN IF NOT EXISTS recognized_setups jsonb;