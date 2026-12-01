import { supabase } from './supabase'

export interface AdminPlayer {
  user_id: string
  email: string
  callsign: string
  battle_coins: number
  total_enemies_defeated: number
  total_coins_collected: number
  longest_damage_free_wave_streak: number
  top_score: number
  best_run_seconds: number
}

export async function listAdminPlayers(search: string): Promise<AdminPlayer[]> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('admin_list_players', {
    p_search: search.trim(),
    p_limit: 50,
    p_offset: 0
  })
  if (error) throw new Error(error.message)
  return (data ?? []) as AdminPlayer[]
}

export async function updateAdminPlayer(player: AdminPlayer): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_update_player', {
    p_user_id: player.user_id,
    p_callsign: player.callsign,
    p_battle_coins: player.battle_coins,
    p_total_enemies_defeated: player.total_enemies_defeated,
    p_total_coins_collected: player.total_coins_collected,
    p_longest_damage_free_wave_streak: player.longest_damage_free_wave_streak,
    p_top_score: player.top_score
  })
  if (error) throw new Error(error.message)
}
