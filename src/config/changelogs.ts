export type ChangelogCategory = 'modes' | 'gear' | 'balance' | 'systems'

export interface ChangelogChangeItem {
  category: ChangelogCategory
  summary: string
  detail?: string
}

export interface ChangelogRelease {
  id: string
  version: string
  date: string
  title: string
  summary: string
  highlights: string[]
  changes: ChangelogChangeItem[]
}

export const CHANGELOG_CATEGORIES: Array<{
  id: 'all' | ChangelogCategory
  label: string
}> = [
  { id: 'all', label: 'All Updates' },
  { id: 'modes', label: 'Modes & Bosses' },
  { id: 'gear', label: 'Gear & Armory' },
  { id: 'balance', label: 'Combat & Balance' },
  { id: 'systems', label: 'Systems' }
]

export const CHANGELOG_CATEGORY_LABELS: Record<ChangelogCategory, string> = {
  modes: 'Modes & Bosses',
  gear: 'Gear & Armory',
  balance: 'Combat & Balance',
  systems: 'Systems'
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    id: 'rel_3_2_malakor_sovereign_tuning',
    version: 'v3.2',
    date: 'Dec 18, 2026',
    title: 'Malakor Sovereign Tuning & Lifesteal Discipline',
    summary:
      'Archon Malakor rises to apex-boss scale with a 2x wider, longer Sovereign Mouth Laser and a far deadlier sealed-hands phase, while magic-weapon lifesteal becomes a mage-hero exclusive capped at 20% of max HP.',
    highlights: [
      'Magic-weapon lifesteal is now exclusive to mage heroes (Chrono Sunder, Glacial Lance, Hellfire Lance & Aether Laser wielders)',
      'Lifesteal orbs can never heal more than 20% of your max HP per orb',
      "Malakor's total HP raised to ~30,000,000 (23M core + 3.5M per hand) to match the other apex bosses",
      'Sovereign Mouth Laser is 2x wider and burns longer — 5.4s, or 6.5s while enraged',
      'Sealed-hands phase 1 overhauled: faster hand cycles and the new Twin Sovereign Crossfire synergy'
    ],
    changes: [
      {
        category: 'balance',
        summary: 'Magic-weapon lifesteal now requires a mage hero',
        detail:
          'Wielding a magic weapon no longer grants lifesteal on its own — only mage-signature heroes (hero_04 Chrono Sunder, hero_09 Glacial Lance, hero_10 Hellfire Lance, hero_11 Aether Laser) siphon green healing orbs from their spell damage.'
      },
      {
        category: 'systems',
        summary: 'Lifesteal capped at 20% of max HP',
        detail:
          'Each lifesteal orb heals at most 20% of your maximum HP, keeping sustain meaningful without letting tanky mage builds become unkillable.'
      },
      {
        category: 'modes',
        summary: "Malakor's HP raised to ~30M to match the apex tier",
        detail:
          'The Unsealed Core now holds 23,000,000 HP with 3,500,000 per sealed hand, scaling only with the run difficulty multiplier like every other apex boss.'
      },
      {
        category: 'modes',
        summary: 'Sovereign Mouth Laser widened and extended',
        detail:
          'The twin-fanged maw beam is now 2x wider (radius 80, or 100 while enraged) and lingers far longer — 5.4 seconds normally and 6.5 seconds enraged — turning the arena into a rotating dodge puzzle.'
      },
      {
        category: 'modes',
        summary: 'Phase 1 (sealed hands) is far more aggressive',
        detail:
          'Both sealed hands cycle attacks faster (2.35s / 2.2s), and their dual-hand synergy fires every 5.6 seconds, alternating between the Obsidian Shackle Beam and a new Twin Sovereign Crossfire: both hands scissor aimed violet rift lances through your position while homing cursed skulls sweep in from both flanks.'
      }
    ]
  },
  {
    id: 'rel_3_1_hero_abilities_summons',
    version: 'v3.1',
    date: 'Dec 17, 2026',
    title: 'Hero Signature Abilities & Living Summons',
    summary:
      'Every operative now commands their own signature ability on E — including hero mage energy beams — while summons break free of their orbits: they free-roam around you, ram or shoot with distinct behaviors, and stack with duplicate gear.',
    highlights: [
      'Hero Signature Abilities (E): all 10 operatives gain a unique combat ability scaling with weapon level & mastery tier',
      'Mage heroes channel cursor-tracking energy beams — Chrono Sunder, Glacial Lance & Hellfire Lance',
      'Summons reworked: free-roaming movement, ram vs shoot behaviors (Void Serpents charge & coil-slam), and stackable duplicates up to 6',
      'New right-side ability HUD with hero-colored cooldown bar & ready pulse',
      'New Exotic summon: Choir of the Celestial Leviathan with rotating starfire beams & seeking star-bolts'
    ],
    changes: [
      {
        category: 'systems',
        summary: 'Moved signature abilities from weapon classes to heroes (E key)',
        detail:
          'Each hero owns a themed ability: Bladestorm variants (Vanguard Blade, Shield Paladin, Storm Assassin, Solar Reaper), Deadeye & Incendiary Volley (Outpost Ranger, Pyrotechnic Specialist), Spirit Legion (Tech Engineer), and sustained energy beams for the mage heroes. Abilities scale with wielded weapon upgrade level and hero mastery tier.'
      },
      {
        category: 'gear',
        summary: 'Added Choir of the Celestial Leviathan — Exotic summon weapon',
        detail:
          'Crate-only Exotic summon that sweeps rotating dual starfire beams while raining seeking star-bolts, trailing star-dust afterimages; Lv 5 unleashes the Choir Cataclysm overdrive with a 120px starfire pulse.'
      },
      {
        category: 'systems',
        summary: 'Summons now free-roam, behave differently, and stack',
        detail:
          'Summon orbit slots are gone — allies wander a loose band around the operative. Void Serpents are rammers: they charge enemies and coil-slam for impact damage, AoE splash, and knockback. Every duplicate copy of a summon weapon in the Armory deploys an additional summon (up to 6 total).'
      },
      {
        category: 'systems',
        summary: 'New right-side signature ability HUD with cooldown bar',
        detail:
          'The ability panel sits on the right of the battlefield with a hero-colored frame, E key badge, pulsing ready glow, and a gradient cooldown bar that refills in real time.'
      },
      {
        category: 'balance',
        summary: 'Weapon classes renamed to Mage & Summoner',
        detail:
          'Class identities clarified: magic weapons are now the Mage class and summon weapons the Summoner class, with hero signature pairings granting +18% damage on matching weapons.'
      }
    ]
  },
  {
    id: 'rel_3_0_chronos_celestial',
    version: 'v3.0',
    date: 'Dec 16, 2026',
    title: 'Area 4: Chronos Singularity, Exotic Rarity & Tactical Relics',
    summary:
      'Massive v3.0 expansion introducing Area 4 (Chronos Singularity), the Exotic apex gear tier, a dedicated Tactical Relic equipment slot, Aether Shards, Overclocking (+1 to +5), and Star-Forge Stat Enchanting.',
    highlights: [
      'New Area 4: Chronos Singularity (20 waves, 6 enemies, 4 bosses ending with Archon Malakor, +125% Coins & Boss Rush Stages 6–7)',
      'New Exotic Rarity tier & Exotic Singularity Vault (plus rare Exotic chance from Calamity Mythic Vault)',
      'New Tactical Relic slot with 7 unique relics triggering active shockwaves, healing barrier pulses, gravity collapses, and emergency Chrono Stasis',
      'Aether Shards progression system: Salvage gear for shards, Overclock items up to +5, and roll 6 tactical Stat Enchants'
    ],
    changes: [
      {
        category: 'modes',
        summary: 'Added Area 4: Chronos Singularity & Boss Rush Stages 6–7',
        detail:
          'Unlocks after clearing Area 3 Wave 20. Features 6 chronometric hostiles, 4 apex bosses crowned by Archon Malakor (Wave 20), 4 Area 4 run upgrades, Endless Mode, and Boss Rush Stages 6–7.'
      },
      {
        category: 'gear',
        summary: 'Introduced Exotic Rarity, Exotic Vault & 14 new Weapons/Accessories',
        detail:
          'Expanded Armory & Shop with Exotic-tier powerhouses including Celestial Starbow: Supernova, Judgment of the Horizon, Eventide Celestial Edge, and Celestial Singularity Nexus.'
      },
      {
        category: 'gear',
        summary: 'Added Tactical Relic Slot with 7 Active-Effect Relics & HUD Indicator',
        detail:
          'Equip a Tactical Relic alongside your weapon and 3 accessories for periodic shockwaves, restorative barriers, void collapses, or emergency Chrono Stasis intervention with live HUD readiness telemetry.'
      },
      {
        category: 'systems',
        summary: 'Added Aether Shards, Overclocking (+1..+5) & Stat Enchanting',
        detail:
          'Dismantle unwanted gear or salvage batches for Aether Shards to Overclock weapons, accessories, and relics up to +5 and apply specialized Star-Forge Stat Enchants synced to Cloud Vault.'
      }
    ]
  },
  {
    id: 'rel_2_8_changelogs_knockback',
    version: 'v2.8',
    date: 'Dec 15, 2026',
    title: 'In-Game Changelogs & Combat Knockback Tuning',
    summary:
      'Added a dedicated patch notes terminal so players can track every release, alongside tighter enemy knockback physics so swarms stay dangerous.',
    highlights: [
      'Dedicated Changelogs view reachable from HQ and Header navigation',
      'Reduced per-hit enemy knockback so fast builds cannot stall swarms indefinitely',
      'Preserved defensive pushback identity on Paladin Shield Bash and Deflect'
    ],
    changes: [
      {
        category: 'systems',
        summary: 'Added Changelogs view with category filters and keyword search',
        detail:
          'Browse chronological update logs from HQ or the Intel menu, filter by update type, and automatically clear unread indicators once viewed.'
      },
      {
        category: 'balance',
        summary: 'Reduced standard enemy attack knockback to 3.5px per hit',
        detail:
          'Heavy, elite, and boss targets now take 40% of base pushback (1.4px) so pursuing enemies can close distance against high-cadence weapons.'
      },
      {
        category: 'balance',
        summary: 'Removed knockback from Burn ticks and Storm chain procs',
        detail:
          'Shield Bash (16px) and Paladin Shield Deflect (32px + 6px/lv) remain the primary crowd-control knockback tools.'
      }
    ]
  },
  {
    id: 'rel_2_7_daily_fuse_cascade',
    version: 'v2.7',
    date: 'Dec 14, 2026',
    title: 'Daily Challenges, Chrono-Eclipse Sovereign & Sequential Fuse All',
    summary:
      'Introduced deterministic 10-wave Daily Challenges crowned by a unique Wave 10 boss, boosted first-clear payouts to 25,000 Coins, and added one-by-one Fuse All playback.',
    highlights: [
      'Daily Challenges scaled at or above Area 3 threat with rotating daily modifiers',
      '25,000 Battle Coins + 2 high-tier boss materials awarded on your first clear each day',
      'Pre-run Tactical Briefing showing daily modifiers and all 3 Chrono-Eclipse Sovereign phases',
      'Fast sequential 1-by-1 Fuse All forge animation with Skip Animation and Batch Summary'
    ],
    changes: [
      {
        category: 'modes',
        summary: 'Launched 10-wave Daily Challenge runs with Chrono-Eclipse Sovereign',
        detail:
          'Every UTC day locks in a deterministic arena theme, 2 combat modifiers from the 6-modifier pool, a Wave 5 Area 3 mid-boss, and the 3-phase Wave 10 Chrono-Eclipse Sovereign encounter.'
      },
      {
        category: 'modes',
        summary: 'Increased Daily Challenge first-clear bonus to 25,000 Coins',
        detail:
          'Consecutive daily victories build your Daily Streak counter, while the Leaderboards screen now filters runs across Campaign, Boss Rush, and Daily Challenge.'
      },
      {
        category: 'modes',
        summary: 'Added pre-run Modifier & Final Boss Briefing dossier',
        detail:
          'Inspect exact daily stat effects and all 3 Chrono-Eclipse Sovereign attack phases before deploying from HQ or Play.'
      },
      {
        category: 'gear',
        summary: 'Added Fuse All button and sequential 1-by-1 Forge Animation',
        detail:
          'Automatically cascades all eligible duplicate pairs across the Armory, playing each fusion step rapidly in order with a Skip Animation control and full results summary.'
      }
    ]
  },
  {
    id: 'rel_2_6_armory_cards_combat',
    version: 'v2.6',
    date: 'Dec 12, 2026',
    title: 'Armory Card Restyling & Weapon Combat Polish',
    summary:
      'Redesigned Armory inventory tiles with high-contrast black borders and rarity-tinted sprite frames, plus slash and scythe visual tuning.',
    highlights: [
      'Refined Armory item cards with crisp outlines and faint rarity backgrounds behind item icons',
      'Clearer star upgrade indicators positioned cleanly below each item sprite',
      'Balanced Murasama slash trajectory opacity and Grim Reaper scythe lifetime'
    ],
    changes: [
      {
        category: 'gear',
        summary: 'Restyled Armory cards with dark outlines and faint rarity sprite backgrounds',
        detail:
          'Equipment cards separate dark structural framing from subtle rarity color washes behind weapon and accessory silhouettes for faster visual scanning.'
      },
      {
        category: 'balance',
        summary: 'Tuned Murasama slash presentation and Grim Reaper scythe uptime',
        detail:
          'Adjusted Murasama slash alpha and player-following behavior alongside tighter Grim Reaper projectile duration so Ranger stacks remain balanced.'
      },
      {
        category: 'balance',
        summary: 'Normalized campaign boss contact damage baselines',
        detail:
          'Scaled late-area boss contact hits cleanly so high-wave encounters emphasize telegraph dodging over sudden single-tick spikes.'
      }
    ]
  },
  {
    id: 'rel_2_5_tree_evolutions_presets',
    version: 'v2.5',
    date: 'Dec 9, 2026',
    title: 'Command Upgrade Tree, Overdrive Evolutions & Heroes 8–10',
    summary:
      'Expanded long-term meta progression with an infinite radial Upgrade Tree, six Lv.5 Overdrive weapon evolutions, three Armory Presets, and Boss Rush.',
    highlights: [
      'Infinite Command Upgrade Tree with Skill Points every 5 levels and full refund resets',
      '6 Overdrive Weapon Evolutions unlocked when weapons reach Lv.5 mid-run',
      '3 one-click Armory Preset slots plus 5-stage Boss Rush Gauntlet',
      'Added Heroes 8–10: Solar Reaper, Cryo Sentinel, and Starforge Pyromancer'
    ],
    changes: [
      {
        category: 'systems',
        summary: 'Added the infinite Command Upgrade Tree',
        detail:
          'Earn 1 Skill Point every 5 account levels and invest into Combat, Vitality, Utility, and Economy branches radiating outward without hard caps.'
      },
      {
        category: 'gear',
        summary: 'Added 6 Lv.5 Overdrive Weapon Evolutions & 3 Armory Loadout Presets',
        detail:
          'Weapons evolve automatically into Overdrive forms at Lv.5 with upgraded attack patterns, and players can save 3 complete weapon/accessory sets.'
      },
      {
        category: 'modes',
        summary: 'Added Boss Rush Gauntlet and Heroes 8–10',
        detail:
          'Battle all 5 arena bosses back-to-back with intermission heals and upgrade drafts, or deploy Solar Reaper, Cryo Sentinel, and Starforge Pyromancer.'
      }
    ]
  },
  {
    id: 'rel_2_4_molten_starforge_audio',
    version: 'v2.4',
    date: 'Dec 5, 2026',
    title: 'Molten Starforge Area 3, Boss Crafting & Global Leaderboards',
    summary:
      'Opened Area 3: Molten Starforge with multi-phase boss encounters, boss material crafting drops, synthesized combat audio, and live cross-device rankings.',
    highlights: [
      'Area 3 Molten Starforge unlocked after clearing Area 2 Wave 20',
      'Boss Material Drops used to forge 4-piece Boss Mythic gear sets in the Armory',
      'Live cross-device Firestore Global Leaderboards & Operative Rankings'
    ],
    changes: [
      {
        category: 'modes',
        summary: 'Opened Area 3: Molten Starforge & Area 1–2 Boss Progression',
        detail:
          'Face new magma-forged enemy rosters, mini-bosses, and final area bosses with boosted Battle Coin multipliers.'
      },
      {
        category: 'gear',
        summary: 'Launched Boss Material Drops & Boss Crafting Journal',
        detail:
          'Defeat campaign and rush bosses to collect unique materials and craft deterministic boss weapons and armor pieces.'
      },
      {
        category: 'systems',
        summary: 'Enabled real-time Global Leaderboards and synthesized Web Audio SFX',
        detail:
          'Run records and operative profiles sync live across devices alongside distinct sound cues for weapons, boss attacks, and forge events.'
      }
    ]
  }
]

export const LATEST_CHANGELOG_ID = CHANGELOG_RELEASES[0].id
export const LATEST_CHANGELOG_VERSION = CHANGELOG_RELEASES[0].version

const LAST_SEEN_CHANGELOG_KEY = 'swarm_protocol_last_seen_changelog_v1'
const memorySeenStore = new Map<string, string>()

function getSeenStorageKey(userId?: string): string {
  return `${LAST_SEEN_CHANGELOG_KEY}_${userId || 'guest'}`
}

export function getLastSeenChangelogId(userId?: string): string | null {
  const key = getSeenStorageKey(userId)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key)
    }
  } catch {
    // Fallback to in-memory store when storage is unavailable
  }
  return memorySeenStore.get(key) ?? null
}

export function markChangelogSeen(userId?: string, releaseId = LATEST_CHANGELOG_ID): void {
  const key = getSeenStorageKey(userId)
  memorySeenStore.set(key, releaseId)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, releaseId)
    }
  } catch {
    // Ignore storage write errors in restricted environments
  }
}

export function hasUnseenChangelog(userId?: string): boolean {
  return getLastSeenChangelogId(userId) !== LATEST_CHANGELOG_ID
}

export function filterChangelogReleases(
  releases: ChangelogRelease[],
  category: 'all' | ChangelogCategory,
  searchQuery: string
): Array<{
  release: ChangelogRelease
  matchingChanges: ChangelogChangeItem[]
}> {
  const normalizedQuery = searchQuery.trim().toLowerCase()

  return releases
    .map((release) => {
      const releaseHeaderMatches =
        !normalizedQuery ||
        release.version.toLowerCase().includes(normalizedQuery) ||
        release.title.toLowerCase().includes(normalizedQuery) ||
        release.summary.toLowerCase().includes(normalizedQuery) ||
        release.highlights.some((h) => h.toLowerCase().includes(normalizedQuery))

      const matchingChanges = release.changes.filter((change) => {
        const categoryMatches = category === 'all' || change.category === category
        if (!categoryMatches) return false
        if (!normalizedQuery) return true
        return (
          releaseHeaderMatches ||
          change.summary.toLowerCase().includes(normalizedQuery) ||
          (change.detail ? change.detail.toLowerCase().includes(normalizedQuery) : false)
        )
      })

      return { release, matchingChanges }
    })
    .filter(({ matchingChanges }) => matchingChanges.length > 0)
}
