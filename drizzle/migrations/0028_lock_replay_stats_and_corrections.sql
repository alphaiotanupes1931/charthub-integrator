DROP POLICY IF EXISTS "Replay track record is public to read" ON public.engine_replay_stats;
DROP POLICY IF EXISTS "Corrections are public" ON public.signal_corrections;
REVOKE SELECT ON public.engine_replay_stats FROM anon, authenticated;
REVOKE SELECT ON public.signal_corrections FROM anon, authenticated;
GRANT ALL ON public.engine_replay_stats TO service_role;
GRANT ALL ON public.signal_corrections TO service_role;