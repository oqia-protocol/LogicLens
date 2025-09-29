-- Function to reset daily usage limits
CREATE OR REPLACE FUNCTION public.reset_daily_usage()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.profiles 
  SET 
    daily_scans_used = 0,
    last_reset_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE last_reset_date < CURRENT_DATE;
END;
$$;

-- Function to check and reset usage if needed for a specific user
CREATE OR REPLACE FUNCTION public.check_and_reset_user_usage(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.profiles 
  SET 
    daily_scans_used = 0,
    last_reset_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE id = user_uuid AND last_reset_date < CURRENT_DATE;
END;
$$;
