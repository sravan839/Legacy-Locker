
-- Fix: restrict access_logs insert to authenticated users only
DROP POLICY "System can insert logs" ON public.access_logs;
CREATE POLICY "Authenticated users can insert logs" ON public.access_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
