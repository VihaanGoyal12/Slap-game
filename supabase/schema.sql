-- =============================================================================
-- Tap & Blast - Supabase Leaderboard Schema & Security Policies
-- Run this SQL in your Supabase Project -> SQL Editor
-- =============================================================================

-- 1. Create the leaderboard table
CREATE TABLE IF NOT EXISTS public.leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_key text NOT NULL UNIQUE,
  player_name text NOT NULL,
  best_score integer NOT NULL DEFAULT 0,
  highest_level integer NOT NULL DEFAULT 1,
  best_combo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT leaderboard_player_key_len CHECK (char_length(player_key) BETWEEN 8 AND 128),
  CONSTRAINT leaderboard_player_name_len CHECK (char_length(btrim(player_name)) BETWEEN 1 AND 24),
  CONSTRAINT leaderboard_score_range CHECK (best_score >= 0 AND best_score <= 2500),
  CONSTRAINT leaderboard_level_range CHECK (highest_level BETWEEN 1 AND 5),
  CONSTRAINT leaderboard_combo_range CHECK (best_combo >= 0 AND best_combo <= best_score)
);

-- 2. Index for fast top-10 queries
CREATE INDEX IF NOT EXISTS leaderboard_best_score_idx
  ON public.leaderboard (best_score DESC, updated_at ASC);

-- 3. Enable Row Level Security
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

-- 4. Column-level privileges:
--    Prevent anon/authenticated from directly inserting, updating, deleting,
--    or reading private player_key values.
REVOKE ALL ON public.leaderboard FROM anon, authenticated;
GRANT SELECT (id, player_name, best_score, highest_level, best_combo, created_at, updated_at)
  ON public.leaderboard TO anon, authenticated;

-- 5. RLS Policy: Allow public read-only access to leaderboard entries
DROP POLICY IF EXISTS "Public can read leaderboard" ON public.leaderboard;
CREATE POLICY "Public can read leaderboard"
  ON public.leaderboard
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 6. Secure RPC function for submitting / updating scores
--    - Validates inputs & enforces level consistency
--    - Updates an existing player row only if the new score is higher
--    - Preserves existing best_score if new score is lower
--    - Prevents duplicate rows per player_key
CREATE OR REPLACE FUNCTION public.submit_leaderboard_score(
  p_player_key text,
  p_player_name text,
  p_score integer,
  p_level integer,
  p_combo integer
)
RETURNS TABLE (
  id uuid,
  player_name text,
  best_score integer,
  highest_level integer,
  best_combo integer,
  is_new_best boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_name text;
  v_expected_level integer;
  v_safe_combo integer;
  v_prev_best integer;
  v_row public.leaderboard%ROWTYPE;
BEGIN
  IF p_player_key IS NULL OR char_length(btrim(p_player_key)) < 8 OR char_length(btrim(p_player_key)) > 128 THEN
    RAISE EXCEPTION 'Invalid player identifier';
  END IF;

  v_clean_name := regexp_replace(btrim(coalesce(p_player_name, '')), '\s+', ' ', 'g');
  IF char_length(v_clean_name) < 1 OR char_length(v_clean_name) > 24 THEN
    RAISE EXCEPTION 'Player name must be between 1 and 24 characters';
  END IF;

  IF p_score IS NULL OR p_score < 0 OR p_score > 2500 THEN
    RAISE EXCEPTION 'Score out of valid bounds';
  END IF;

  -- Compute authoritative level from thresholds: 0, 25, 55, 95, 150
  v_expected_level := CASE
    WHEN p_score >= 150 THEN 5
    WHEN p_score >= 95 THEN 4
    WHEN p_score >= 55 THEN 3
    WHEN p_score >= 25 THEN 2
    ELSE 1
  END;

  IF p_level IS NULL OR p_level <> v_expected_level THEN
    RAISE EXCEPTION 'Level does not match score threshold';
  END IF;

  v_safe_combo := greatest(0, least(coalesce(p_combo, 0), p_score));

  SELECT l.best_score INTO v_prev_best
  FROM public.leaderboard l
  WHERE l.player_key = btrim(p_player_key);

  INSERT INTO public.leaderboard (
    player_key,
    player_name,
    best_score,
    highest_level,
    best_combo
  )
  VALUES (
    btrim(p_player_key),
    v_clean_name,
    p_score,
    v_expected_level,
    v_safe_combo
  )
  ON CONFLICT (player_key) DO UPDATE SET
    player_name = EXCLUDED.player_name,
    best_score = GREATEST(public.leaderboard.best_score, EXCLUDED.best_score),
    highest_level = GREATEST(public.leaderboard.highest_level, EXCLUDED.highest_level),
    best_combo = GREATEST(public.leaderboard.best_combo, EXCLUDED.best_combo),
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN QUERY
  SELECT
    v_row.id,
    v_row.player_name,
    v_row.best_score,
    v_row.highest_level,
    v_row.best_combo,
    (v_prev_best IS NULL OR p_score > v_prev_best) AS is_new_best;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_leaderboard_score(text, text, integer, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_leaderboard_score(text, text, integer, integer, integer) TO anon, authenticated;
