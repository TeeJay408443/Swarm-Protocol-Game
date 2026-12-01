-- Apply in the Supabase SQL Editor after schema.sql.
-- Admin functions expose only game-account data and require the verified developer account.
CREATE TABLE IF NOT EXISTS public.player_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  callsign text NOT NULL DEFAULT 'Operative',
  battle_coins bigint NOT NULL DEFAULT 0 CHECK (battle_coins BETWEEN 0 AND 1000000000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.player_data_admin_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_user_id uuid NOT NULL REFERENCES auth.users(id),
  player_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  changes jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_data_admin_audit ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read own player profile" ON public.player_profiles;
CREATE POLICY "Read own player profile" ON public.player_profiles FOR SELECT USING (auth.uid() = user_id);

INSERT INTO public.player_profiles (user_id, callsign)
SELECT id, COALESCE(NULLIF(raw_user_meta_data->>'username', ''), split_part(email, '@', 1), 'Operative')
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_assert_player_tools()
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE admin_id uuid := auth.uid();
BEGIN
  IF admin_id IS NULL OR lower(COALESCE(auth.jwt()->>'email', '')) <> '408443@guhsd.net' THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN admin_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_players(p_search text DEFAULT '', p_limit integer DEFAULT 25, p_offset integer DEFAULT 0)
RETURNS TABLE (
  user_id uuid, email text, callsign text, battle_coins bigint,
  total_enemies_defeated integer, total_coins_collected integer,
  longest_damage_free_wave_streak integer, top_score integer, best_run_seconds integer
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.admin_assert_player_tools();
  RETURN QUERY
    SELECT u.id, COALESCE(u.email, ''),
      COALESCE(p.callsign, u.raw_user_meta_data->>'username', 'Operative'),
      COALESCE(p.battle_coins, 0),
      COALESCE(st.total_enemies_defeated, 0), COALESCE(st.total_coins_collected, 0),
      COALESCE(st.longest_damage_free_wave_streak, 0),
      COALESCE((SELECT max(s.final_score) FROM public.scores s WHERE s.user_id = u.id), 0),
      COALESCE((SELECT max(s.survival_seconds) FROM public.scores s WHERE s.user_id = u.id), 0)
    FROM auth.users u
    LEFT JOIN public.player_profiles p ON p.user_id = u.id
    LEFT JOIN public.player_stats st ON st.user_id = u.id
    WHERE COALESCE(p.callsign, u.raw_user_meta_data->>'username', '') ILIKE '%' || COALESCE(p_search, '') || '%'
       OR COALESCE(u.email, '') ILIKE '%' || COALESCE(p_search, '') || '%'
    ORDER BY u.created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 25), 1), 100)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.player_adjust_own_battle_coins(p_delta bigint)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE player_id uuid := auth.uid(); new_balance bigint;
BEGIN
  IF player_id IS NULL OR p_delta NOT BETWEEN -1000000 AND 1000000 THEN
    RAISE EXCEPTION 'Invalid coin adjustment' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.player_profiles(user_id, callsign)
    VALUES (player_id, COALESCE(NULLIF(auth.jwt()->'user_metadata'->>'username', ''), 'Operative'))
    ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.player_profiles SET battle_coins = battle_coins + p_delta, updated_at = now()
    WHERE user_id = player_id AND battle_coins + p_delta BETWEEN 0 AND 1000000000
    RETURNING battle_coins INTO new_balance;
  IF new_balance IS NULL THEN RAISE EXCEPTION 'Insufficient coins or balance limit reached'; END IF;
  RETURN new_balance;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_player(
  p_user_id uuid, p_callsign text, p_battle_coins bigint,
  p_total_enemies_defeated integer, p_total_coins_collected integer,
  p_longest_damage_free_wave_streak integer, p_top_score integer
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE admin_id uuid := public.admin_assert_player_tools();
BEGIN
  IF p_callsign IS NULL OR length(trim(p_callsign)) NOT BETWEEN 1 AND 24
    OR p_battle_coins NOT BETWEEN 0 AND 1000000000
    OR p_total_enemies_defeated < 0 OR p_total_coins_collected < 0
    OR p_longest_damage_free_wave_streak < 0 OR p_top_score < 0 THEN
    RAISE EXCEPTION 'Invalid player data' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.player_profiles(user_id, callsign, battle_coins)
    VALUES (p_user_id, trim(p_callsign), p_battle_coins)
    ON CONFLICT (user_id) DO UPDATE SET callsign = EXCLUDED.callsign,
      battle_coins = EXCLUDED.battle_coins, updated_at = now();
  INSERT INTO public.player_stats(user_id, total_enemies_defeated, total_coins_collected, longest_damage_free_wave_streak)
    VALUES (p_user_id, p_total_enemies_defeated, p_total_coins_collected, p_longest_damage_free_wave_streak)
    ON CONFLICT (user_id) DO UPDATE SET total_enemies_defeated = EXCLUDED.total_enemies_defeated,
      total_coins_collected = EXCLUDED.total_coins_collected,
      longest_damage_free_wave_streak = EXCLUDED.longest_damage_free_wave_streak, updated_at = now();
  UPDATE public.scores SET final_score = p_top_score
    WHERE id = (SELECT id FROM public.scores WHERE user_id = p_user_id ORDER BY final_score DESC, created_at ASC LIMIT 1);
  INSERT INTO public.player_data_admin_audit(admin_user_id, player_user_id, changes)
    VALUES (admin_id, p_user_id, jsonb_build_object('callsign', p_callsign, 'battle_coins', p_battle_coins,
      'total_enemies_defeated', p_total_enemies_defeated, 'total_coins_collected', p_total_coins_collected,
      'longest_damage_free_wave_streak', p_longest_damage_free_wave_streak, 'top_score', p_top_score));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_assert_player_tools() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_players(text, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_update_player(uuid, text, bigint, integer, integer, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_players(text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_player(uuid, text, bigint, integer, integer, integer, integer) TO authenticated;
REVOKE ALL ON FUNCTION public.player_adjust_own_battle_coins(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.player_adjust_own_battle_coins(bigint) TO authenticated;
