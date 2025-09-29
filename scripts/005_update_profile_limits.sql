-- Function to update user limits based on subscription
CREATE OR REPLACE FUNCTION public.update_user_limits_from_subscription()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update the user's profile with new limits from their active subscription
  UPDATE public.profiles 
  SET 
    daily_scans_limit = (
      SELECT sp.daily_scans_limit 
      FROM public.subscription_plans sp 
      WHERE sp.id = NEW.plan_id
    ),
    subscription_tier = (
      SELECT 
        CASE 
          WHEN sp.name = 'Free' THEN 'free'
          ELSE 'premium'
        END
      FROM public.subscription_plans sp 
      WHERE sp.id = NEW.plan_id
    ),
    subscription_expires_at = NEW.current_period_end,
    updated_at = NOW()
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$;

-- Trigger to update user limits when subscription changes
DROP TRIGGER IF EXISTS on_subscription_updated ON public.subscriptions;
CREATE TRIGGER on_subscription_updated
  AFTER INSERT OR UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_limits_from_subscription();
