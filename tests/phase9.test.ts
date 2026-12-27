/**
 * Phase 9: Test & Deploy - Automated Verification Suite
 * Run via: npm test
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AVATAR_ATTACK_AUDIO, AVATAR_ATTACK_SOUND_FILES, getAvatarAttackAudioEvents } from '../src/services/avatarAudio'
import {
  drawAvatarEmergence,
  getAvatarArmRipEvents,
  getAvatarEmergenceStage
} from '../src/game/entities/AvatarEmergence'
import { InfernoRamTrail } from '../src/game/entities/InfernoRamTrail'
import {
  DEFAULT_ACCESSIBILITY_SETTINGS,
  loadAccessibilitySettings,
  saveAccessibilitySettings
} from '../src/themes/accessibility'
import { drawCatalogItemSprite, drawWorldRelicSprite, drawWorldWeaponSprite } from '../src/game/weaponVisuals'
import { EXO_MECHS_ENCOUNTER_ID, getExoMechTemplate } from '../src/config/exoMechs'
import { ExoMechEncounter } from '../src/game/systems/ExoMechEncounter'
import { Camera } from '../src/game/engine/Camera'
import { InputManager } from '../src/game/engine/InputManager'
import { drawExoSpawnBanner } from '../src/game/entities/ExoMechRenderer'
import AudioService, {
  EXO_MECH_SOUND_TYPES,
  EXO_MECH_WIKI_SOUND_CUES,
  EXO_MECH_WIKI_AUDIO_URLS,
  ASTRAL_SCOURGE_YOUTUBE_URL,
  ASTRAL_SCOURGE_YOUTUBE_VIDEO_ID,
  AVATAR_OF_EMPTINESS_YOUTUBE_URL,
  AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID,
  AVATAR_OF_EMPTINESS_YOUTUBE_START_SECONDS,
  BOSS_ENCOUNTER_SOUND_TYPES,
  AVATAR_ORIGINAL_SFX_ASSETS,
  buildYouTubeEmbedUrl,
  DEVOURER_BEAT_DROP_SECONDS,
  DEVOURER_YOUTUBE_URL,
  DEVOURER_YOUTUBE_VIDEO_ID,
  INFERO_CHAMPION_YOUTUBE_URL,
  INFERO_CHAMPION_YOUTUBE_VIDEO_ID,
  MUSIC_TRACK_METADATA,
  getWeaponSoundType,
  parseYouTubeVideoId
} from '../src/services/AudioService'

import {
  BOSS_RUNTIME_PACE_MULTIPLIER,
  GAME_CONFIG,
  ENEMY_DAMAGE_MULTIPLIER,
  ENEMY_RUNTIME_PACE_MULTIPLIER,
  REGULAR_ENEMY_BASE_HP_MULTIPLIER,
  REGULAR_ENEMY_DAMAGE_MULTIPLIER,
  REGULAR_ENEMY_MAX_HIT_HEALTH_RATIO,
  getEnemyHitDamage,
  WAVE_CONFIG,
  SCORING_CONFIG,
  LEVEL_UP_CONFIG,
  MAX_WEAPON_UPGRADE_LEVEL,
  getEnemyScaling,
  getAstralRiftspikeWaveCount,
  getRegularEnemyScaling,
  getShieldUpgradeCooldownSeconds,
  getWaveRangedSpawnLimit,
  getWaveSpawnConfig,
  isShieldUpgradeId,
  selectEnemyTypeIndexForWave,
  getUpgradeLevelStats,
  getUpgradeLevelPerkHint,
  getUpgradeOverdriveHint,
  getXpForNextLevel,
  MAX_LEVEL_SHIELD_DEFLECT_COOLDOWN_SECONDS,
  DEFAULT_ATTACK_KNOCKBACK_PX,
  computeAttackKnockbackDistance
} from '../src/config/gameConstants'
import {
  ELITE_MAX_ACTIVE,
  ELITE_MIN_WAVE,
  ELITE_SPAWN_CHANCE,
  getEliteColor,
  getEliteProfile,
  getEliteVariantForCategory,
  shouldSpawnElite
} from '../src/config/eliteEnemies'
import {
  ENDLESS_BOSS_ATTACK_RATE,
  ENDLESS_HAZARD_CONFIG,
  ENDLESS_MODIFIERS,
  ENDLESS_SCARCE_HEALING_MULTIPLIER,
  isPlayerInsideEndlessHazard
} from '../src/config/endlessModifiers'
import {
  AREA_TWO_BOSSES,
  AREA_TWO_ENEMIES,
  AREA_THREE_BOSSES,
  AREA_THREE_ENEMIES,
  AREA_THREE_MAX_WAVE,
  ASTRAL_SCOURGE_CONTACT_DAMAGE,
  ASTRAL_SCOURGE_GRID_LASER_DAMAGE,
  ASTRAL_SCOURGE_PHASE_ONE_HP,
  ASTRAL_SCOURGE_PHASE_TWO_CUTSCENE_SECONDS,
  ASTRAL_SCOURGE_PHASE_TWO_DELAY_SECONDS,
  ASTRAL_SCOURGE_PHASE_TWO_HP,
  ASTRAL_SCOURGE_PHASE_TWO_ORBIT_RADIUS,
  ASTRAL_SCOURGE_PHASE_TWO_SEGMENT_COUNT,
  computeBossCutsceneShake,
  computeDevourerCutsceneCameraFrame,
  AVATAR_CUTSCENE_DURATION_SECONDS,
  AVATAR_CUTSCENE_CRAWL_START_SECONDS,
  AVATAR_CUTSCENE_SCREAM_SECONDS,
  computeAvatarIntroCameraFrame,
  getAvatarCrawlProgress,
  getAvatarRiftCenteringProgress,
  computeDevourerCutsceneShake,
  DEVOURER_CUTSCENE_DURATION_SECONDS,
  DEVOURER_CUTSCENE_THEME,
  DEV_SPAWNABLE_ENEMIES,
  GAME_AREAS,
  getAreaBossTemplateForWave,
  getAreaById,
  getAreaFinalBossHp,
  getAreaFinalBossCutsceneTheme,
  getAreaMaxWave,
  getAreaEnemies,
  getAreaMiniBossCap,
  getAreaOneBossBuff,
  getAreaTwoBossBuff,
  getAreaThreeBossBuff,
  getAstralScourgePhaseTwoCutsceneTheme,
  getDevSpawnableEnemyById,
  AVATAR_OF_EMPTINESS_ID,
  AVATAR_OF_EMPTINESS_TEMPLATE,
  AVATAR_OF_EMPTINESS_CUTSCENE_THEME,
  AREA_FOUR_BOSSES,
  AREA_FOUR_ENEMIES,
  getWave15BossCombatProfile,
  getWave15CutsceneTheme,
  getWave15FinalBossHp,
  MOLTEN_STARFORGE_FINAL_BOSS_ID,
  isAreaUnlocked,
  isSecretDevOnlyBossId,
  SECRET_DEVOURER_OF_GODS_CUTSCENE_LINES,
  SECRET_DEVOURER_OF_GODS_ID,
  SECRET_DEVOURER_OF_GODS_TEMPLATE,
  selectAreaEnemyTemplateForWave,
  shouldSpawnRegularEnemiesInWave,
  TWIN_HAND_AWAKENING_CUTSCENE_THEME,
  WAVE_15_CUTSCENE_DURATION_SECONDS,
  WAVE_15_FINAL_BOSS_BASE_HP
} from '../src/config/arenas'
import {
  TWIN_HAND_BOSS_ID,
  TWIN_HAND_BOSS_STATS,
  TWIN_HAND_BOSS_TEMPLATE,
  TWIN_HAND_LEFT_ID,
  TWIN_HAND_LEFT_TEMPLATE,
  TWIN_HAND_RIGHT_ID,
  TWIN_HAND_RIGHT_TEMPLATE
} from '../src/config/twinHandBoss'
import {
  linkTwinHandEncounter,
  notifyTwinHandDefeated,
  unsealTwinHandCore,
  updateTwinHandBoss
} from '../src/game/entities/TwinHandBoss'
import {
  BOSS_CRAFTING_RECIPES,
  BOSS_DROP_MATERIALS,
  GEAR_FUSION_RECIPES,
  getBossDropSetId,
  PLAYABLE_BOSS_DROP_SETS
} from '../src/config/bossCrafting'
import {
  areSkillPrerequisitesMet,
  buildConstellationGraph,
  computeSkillTreeBonuses,
  computeSpentSkillTreeResources,
  getEarnedSkillPointsForLevel,
  getHighestInvestedRing,
  getNextSkillPointLevel,
  INFINITE_CONSTELLATION_SECTORS,
  LEVELS_PER_SKILL_POINT,
  parseInfiniteNodeId,
  resolveSkillTreeNode,
  SKILL_BRANCHES,
  SKILL_TREE_NODES
} from '../src/config/skillTree'
import {
  getSkillPointSummary,
  getSkillTreeBonuses,
  getSkillTreeState,
  resetSkillTree,
  upgradeSkillNode
} from '../src/services/skillTree'
import {
  BOSS_PRACTICE_ENCOUNTERS,
  getBossPracticeEncounter
} from '../src/config/bossPractice'
import {
  computeHeroBurnPerTick,
  getArcSlashConfig,
  getChronoCloneConfig,
  getEngineerSummonBonuses,
  getGrimReaperWeaponConfig,
  getHeroAbility,
  getHeroDamageReduction,
  getHeroFireRateBonus,
  getHeroUpgradeCost,
  getMuramasaWeaponConfig,
  getPairedHeroArcSlashBonus,
  getPaladinConfig,
  getPyroBurnConfig,
  getRangerHomingConfig,
  getStormAssassinConfig,
  getSolarReaperConfig,
  getCryoSentinelConfig,
  getStarforgePyromancerConfig,
  getHeroCritBonuses,
  getSummonCountForUpgrade,
  getHeroSignatureAbility,
  getTempestSphereWeaponConfig,
  HERO_ABILITY_CONSTANTS,
  HERO_UPGRADE_COSTS,
  MAX_HERO_UPGRADE_LEVEL,
  resolveStartingUpgradeIds,
  shouldApplyHomingForHero
} from '../src/config/heroAbilities'
import {
  applyBossRushCombatTuning,
  BOSS_RUSH_AREA_ID,
  BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER,
  BOSS_RUSH_BOSS_HP_MULTIPLIER,
  BOSS_RUSH_CLEAR_BONUS_COINS,
  BOSS_RUSH_INTERMISSION_HEAL_RATIO,
  BOSS_RUSH_STAGES,
  BOSS_RUSH_TOTAL_STAGES,
  computeBossRushStageCoinReward,
  getBossRushStage
} from '../src/config/bossRush'
import { getBossRushRecord, recordBossRushAttempt } from '../src/services/bossRush'
import {
  DAILY_CHALLENGE_AREA_ID,
  DAILY_CHALLENGE_BASE_THREAT,
  DAILY_CHALLENGE_BOSS_COMBAT_PROFILE,
  DAILY_CHALLENGE_BOSS_ID,
  DAILY_CHALLENGE_BOSS_TEMPLATE,
  DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS,
  DAILY_CHALLENGE_FIRST_CLEAR_COINS,
  DAILY_CHALLENGE_MAX_WAVE,
  DAILY_MODIFIER_POOL,
  getDailyChallengeSpec
} from '../src/config/dailyChallenge'
import {
  getDailyChallengeRecord,
  isConsecutiveDateKey,
  isDailyClearedToday,
  recordDailyChallengeAttempt
} from '../src/services/dailyChallenge'
import {
  ARMORY_PRESET_SLOT_COUNT,
  applyArmoryPreset,
  clearArmoryPreset,
  getArmoryPresets,
  isPresetPopulated,
  renameArmoryPreset,
  saveArmoryPreset
} from '../src/services/armoryPresets'
import {
  WEAPON_EVOLUTIONS,
  getActiveWeaponEvolutions,
  getEligibleUnclaimedEvolutions,
  getEvolutionActivationHint,
  getEvolutionUpgradeCardId,
  isWeaponEvolutionActive,
  parseEvolutionUpgradeCardId
} from '../src/config/weaponEvolutions'
import {
  ALL_HEROES,
  getUnlockableHeroSpec,
  isUnlockableHero
} from '../src/config/unlockableHeroes'
import {
  AREA_FOUR_UPGRADES,
  AREA_THREE_UPGRADES,
  AREA_TWO_UPGRADES,
  getAvailableRunUpgrades,
  isAreaTwoUpgradesUnlocked
} from '../src/config/areaUpgrades'
import {
  CRIT_CONFIG,
  UNIVERSAL_CRIT_UPGRADES,
  computeCritTextSwayAngle,
  formatDamageFloatingText,
  getDamageFloatingTextProfile,
  getPassiveCritUpgradeBonuses,
  getWeaponCritProfile,
  rollCriticalHit
} from '../src/config/critSystem'
import { heroes, enemies, upgrades, achievements } from '../src/db/seedData'
import { validateSeedData } from '../src/db/validateSeed'
import { getEnemies, getHeroes, getUpgrades } from '../src/services/database'
import {
  calculateScoreFormula,
  estimateWaveFromSeconds,
  evaluateAchievements,
  getScores,
  mergeAndFilterScores
} from '../src/services/scores'
import {
  devGiftGearToAccount,
  devModifyAccountCoins,
  devRenameAccount,
  devResetAccountStats,
  devSetAccountStatus,
  devUnlockHeroForAccount,
  fetchGlobalOperatives,
  getLocalAccountStatus
} from '../src/services/cloudSync'
import { validateLoadoutInput } from '../src/services/loadouts'
import { Collision } from '../src/game/utils/collision'
import { ScoreManager } from '../src/game/ScoreManager'
import { XPManager } from '../src/game/XPManager'
import { WaveManager } from '../src/game/WaveManager'
import { GAME_ARENA_SIZE } from '../src/game/constants'
import { isVisiblePlayerWeaponId, Player } from '../src/game/entities/Player'
import {
  BossArenaBounds,
  BossTelegraphAttack,
  ClosingSideLaserMode,
  ASTRAL_SCOURGE_PHASE_TWO_GRID_COOLDOWN_SECONDS,
  checkBossTelegraphHit,
  checkInferoFireColumnHit,
  checkAstralScourgeTailHit,
  checkDevourerSegmentHit,
  checkEnemyAoeHit,
  Enemy,
  getAstralOrbitalGridLines,
  getAstralScourgePhaseTwoAttackKind,
  getCommanderBossAttackKind,
  getInferoChampionAttackKind,
  getInferoSpinningGridProjectilePaths,
  getAstralTargetedLaserLines,
  getWave15BossAttackKind,
  getRotatingCrossLaserSegments,
  getClosingSideLaserRects,
  getClosingSideLaserTrackRects,
  resolveAstralOrbitalRingCollision,
  resolveEnemyCollisions
} from '../src/game/entities/Enemy'
import { Coin } from '../src/game/entities/Coin'
import {
  createNamelessAttack,
  AVATAR_PHASE_ATTACKS,
  AVATAR_PHASE_ONE_GROUPS,
  AVATAR_DIMENSION_ATTACKS,
  AVATAR_PHASE_FOUR_ATTACKS,
  drawAvatarOfEmptiness,
  drawAvatarOfEmptinessBackdrop,
  drawNamelessAttackTelegraph,
  updateNamelessAttack,
  type NamelessAttackPattern
} from '../src/game/entities/NamelessDeity'
import { drawAvatarProjectile } from '../src/game/entities/AvatarProjectiles'
import { Projectile } from '../src/game/entities/Projectile'
import { Summon } from '../src/game/entities/Summon'
import {
  registerAccount,
  loginAccount,
  logoutAccount,
  getLocalAuthState,
  listSavedAccounts
} from '../src/services/auth'
import {
  getLocalPlayerTelemetry,
  hydratePlayerTelemetry,
  recordAreaCompletion,
  submitScore
} from '../src/services/scores'
import { computePostGameMetrics, formatSurvivalClock } from '../src/config/postGameSummary'
import { isConfiguredSupabase } from '../src/services/supabase'
import {
  DEV_AUTHORIZED_EMAIL,
  DevLiveAction,
  dispatchDevAction,
  getDevSettings,
  grantDevCoins,
  isDevAuthorizedEmail,
  resetDevSettings,
  subscribeDevActions,
  updateDevSettings
} from '../src/services/devTools'
import {
  computeEquippedAccessoryBonuses,
  getActiveWeaponAccessorySynergies,
  awardBossDropsForEnemy,
  awardMalakorFirstKillBonus,
  craftBossRecipe,
  countPossibleFusions,
  creditShopCoins,
  equipShopWeapon,
  formatRotationCountdown,
  fuseAllGearStacks,
  fuseGearStacks,
  FUSION_COPIES_REQUIRED,
  FUSION_SHARD_COST_PER_MATERIAL,
  getFusionShardAssistCost,
  grantShopGearItem,
  getInventoryStacks,
  getShopAccountState,
  getShopItemById,
  getShopRotation,
  getShopWeaponById,
  getShopAccessoryById,
  getStackCount,
  getStarScaledAccessoryBonuses,
  getStarScaledWeaponStats,
  getSupplyCrateById,
  getTotalStackCount,
  getBossDropJournal,
  isBadGearRarity,
  MALAKOR_FIRST_KILL_EXOTIC_ID,
  MAX_EQUIPPED_ACCESSORIES,
  MAX_GEAR_STARS,
  openMultipleSupplyCrates,
  openSupplyCrate,
  pickRarityFromCrate,
  purchaseShopItem,
  RARITY_META,
  salvageShopItem,
  SHOP_ACCESSORIES,
  SHOP_RELICS,
  SHOP_CATALOG,
  CRAFTED_ACCESSORIES,
  CRAFTED_WEAPONS,
  SHOP_ROTATION_INTERVAL_MS,
  SHOP_WEAPONS,
  WEAPON_ACCESSORY_SYNERGIES,
  shopWeaponsAsUpgrades,
  sortGearStacks,
  SUPPLY_CRATES,
  toggleEquipAccessory
} from '../src/services/shop'
import { getWeaponVisualBehavior } from '../src/game/weaponVisuals'
import {
  ALL_WEAPON_CLASSES,
  getHeroSignatureClass,
  getHeroSignatureClassMultiplier,
  getWeaponClass,
  getWeaponClassAbilityPower,
  HERO_SIGNATURE_CLASS_DAMAGE_BONUS,
  WEAPON_CLASS_META
} from '../src/config/weaponClasses'
import {
  computeDifficultyCoinPayout,
  formatDifficultyCoinLabel,
  GAME_DIFFICULTIES,
  getDifficultyById
} from '../src/config/difficulties'
import {
  computeHeroMasteryBonuses,
  evaluateHeroMasteryProgress,
  formatMasteryBonusSummary,
  getHeroMasteryProgress,
  getHeroMasteryTiers,
  HERO_MASTERY_TIERS,
  recordHeroRoundsCompleted
} from '../src/services/heroMastery'
import {
  getAllHeroUpgradeLevels,
  getHeroUpgradeLevel,
  purchaseHeroSignatureUpgrade
} from '../src/services/heroUpgrades'
import {
  checkAndSyncMilestoneHeroUnlocks,
  isHeroUnlocked,
  setHeroUnlockedForDev,
  unlockHeroWithCoins
} from '../src/services/heroUnlocks'
import { createLoadout, getExtendedLoadout } from '../src/services/loadouts'

describe('Phase 9: Swarm Protocol Core Mechanics & Data Integrity', () => {
  it('spawns capped elite variants only on eligible regular waves and applies their profiles', () => {
    assert.equal(ELITE_MIN_WAVE, 4)
    assert.equal(ELITE_MAX_ACTIVE, 2)
    assert.equal(ELITE_SPAWN_CHANCE, 0.075)
    assert.equal(getEliteVariantForCategory('Heavy Swarm'), 'bulwark')
    assert.equal(getEliteVariantForCategory('Fast Flanker'), 'skirmisher')
    assert.equal(getEliteVariantForCategory('Ranged Sniper'), 'artillerist')
    assert.equal(getEliteVariantForCategory('Mini-Boss'), null)
    assert.equal(shouldSpawnElite(3, 0, 0), false)
    assert.equal(shouldSpawnElite(4, 0, 0.05), true)
    assert.equal(shouldSpawnElite(5, 0, 0), false, 'boss waves stay free of extra elite spawns')
    assert.equal(shouldSpawnElite(6, ELITE_MAX_ACTIVE, 0), false)
    assert.equal(shouldSpawnElite(6, 0, ELITE_SPAWN_CHANCE), false)
    assert.equal(getEliteColor('astral_citadel', 'artillerist'), '#C4B5FD')
    assert.ok(getEliteProfile('bulwark').hpMultiplier > 1)

    const template = AREA_TWO_ENEMIES.find((entry) => entry.category === 'Heavy Swarm')!
    const elite = new Enemy({
      enemyData: template,
      eliteVariant: 'bulwark',
      eliteColor: '#FBBF24'
    })
    const normalHealth = elite.maxHealth
    const normalSpeed = elite.baseSpeed
    elite.applyEliteProfile()
    assert.equal(elite.isElite, true)
    assert.ok(elite.maxHealth > normalHealth)
    assert.ok(elite.baseSpeed < normalSpeed)
    assert.ok(elite.coinValue > template.coin_value)
    assert.equal(elite.color, '#FBBF24')

    const boss = new Enemy({ enemyData: AREA_TWO_BOSSES[0], isBoss: true, eliteVariant: 'artillerist' })
    const bossHealth = boss.maxHealth
    boss.applyEliteProfile()
    assert.equal(boss.isElite, false)
    assert.equal(boss.maxHealth, bossHealth, 'boss stats are never changed by elite profiles')
  })

  it('keeps regular hits moderately stronger while preserving the current boss damage reduction', () => {
    assert.equal(ENEMY_DAMAGE_MULTIPLIER, 0.7)
    assert.equal(REGULAR_ENEMY_DAMAGE_MULTIPLIER, 0.8)
    assert.equal(REGULAR_ENEMY_MAX_HIT_HEALTH_RATIO, 0.6)
    const regularTemplates = [...enemies, ...AREA_TWO_ENEMIES, ...AREA_THREE_ENEMIES]
      .filter((template) => template.category !== 'Boss' && template.category !== 'Mini-Boss')
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 650, y: 500, hero })
    for (const template of regularTemplates) {
      const enemy = new Enemy({ x: 500, y: 500, enemyData: template, target: player })
      const oldBase = template.category === 'Heavy Swarm'
        ? Math.max(12, Math.round(template.hp * 0.18))
        : Math.max(8, Math.round(template.hp * 0.2))
      assert.equal(enemy.damage, oldBase, 'raw stats retain their original baseline')
      assert.equal(getEnemyHitDamage(enemy.damage), Math.max(1, Math.round(oldBase * 0.8)), template.name)
      assert.equal(enemy.maxHealth, template.hp, 'health is unchanged')
      assert.equal(enemy.coinValue, template.coin_value, 'coin rewards are unchanged')
      if (enemy.canShoot) {
        enemy.isSpawning = false
        enemy.cutsceneDelayTimer = 0
        enemy.shootCooldown = 0
        enemy.damageScale = 2
        enemy.update(0.01, player)
        assert.ok(enemy.projectiles.length > 0, `${template.name} must fire`)
        const projectileBase = template.category === 'Ranged Caster'
          ? 11 : template.id === 'ene_a2_03' ? 13 : 12
        for (const projectile of enemy.projectiles) {
          assert.equal(projectile.damage, Math.round(projectileBase * 2))
          assert.equal(getEnemyHitDamage(projectile.damage), Math.round(projectileBase * 2 * 0.8))
        }
      }
    }
    assert.equal(getEnemyHitDamage(new Enemy({ damage: 100 }).damage), 80)
    assert.equal(getEnemyHitDamage(new Enemy({ damage: 100 }).damage, true), 70)
    assert.equal(getEnemyHitDamage(1000, false, 100), 60, 'a regular hit is capped at 60% of max health')
    assert.equal(getEnemyHitDamage(1000, false, 10), 6, 'the cap follows player maximum health')
    assert.equal(getEnemyHitDamage(new Enemy({ damage: 1 }).damage), 1)
    assert.equal(getEnemyHitDamage(new Enemy({ damage: 100, isBoss: true }).damage, true), 140)
    const champion = new Enemy({
      x: 500, y: 500, enemyData: AREA_THREE_BOSSES[3], target: player,
      isBoss: true, isFinalBoss: true
    })
    champion.isSpawning = false
    champion.cutsceneDelayTimer = 0
    assert.equal(champion.damage, 58)
    assert.equal(getEnemyHitDamage(champion.damage, true), 41)
    for (const template of [...AREA_TWO_ENEMIES, ...AREA_THREE_ENEMIES]
      .filter((template) => template.category === 'Mini-Boss')) {
      const mini = new Enemy({ enemyData: template })
      const expectedBase = template.id === 'ene_a3_06'
        ? 34
        : template.id === 'ene_a3_05'
          ? 28
          : Math.max(16, Math.round(template.hp * 0.08))
      assert.equal(getEnemyHitDamage(mini.damage, true), Math.round(expectedBase * 0.7), 'mini-boss tuning is preserved')
    }
    const championAttack = champion.spawnTelegraphedAttack('infero_aimed_ram')!
    assert.ok(championAttack)
    assert.equal(getEnemyHitDamage(championAttack.damage, true), Math.max(1, Math.round(championAttack.damage * 0.7)))
  })

  it('validates canonical seed data (35 entities + foreign keys)', () => {
    const result = validateSeedData()
    assert.equal(result.valid, true, `Seed validation failed: ${result.errors.join('; ')}`)
    assert.equal(heroes.length, 6)
    assert.equal(enemies.length, 4)
    assert.equal(upgrades.length, 21)
    assert.equal(achievements.length, 4)

    const fireball = upgrades.find(u => u.id === 'upg_21')
    assert.ok(fireball, 'Inferno Fireball upg_21 must exist in seedData')
    assert.equal(fireball.name, 'Inferno Fireball')
    assert.equal(fireball.category, 'AoE Weapon')

    const boss = enemies.find(e => e.id === 'ene_04')
    assert.ok(boss, 'Boss ene_04 must exist in seedData')
    assert.equal(boss.name, 'Aegis Commander Drone')
    assert.equal(boss.hp, 240)
    assert.equal(boss.coin_value, 50)
  })

  it('enforces scoring formula S = 10t + 25c and edge cases', () => {
    assert.equal(SCORING_CONFIG.SECONDS_MULTIPLIER, 10)
    assert.equal(SCORING_CONFIG.COINS_MULTIPLIER, 25)

    assert.equal(calculateScoreFormula(600, 400), 16000)
    assert.equal(calculateScoreFormula(0, 0), 0)
    assert.equal(calculateScoreFormula(-12, -5), 0)
    assert.equal(calculateScoreFormula(45.9, 10), 450 + 250)
    assert.equal(estimateWaveFromSeconds(0), 1)
    assert.equal(estimateWaveFromSeconds(132), 5)

    const manager = new ScoreManager()
    manager.start()
    manager.update(60000) // 60 seconds
    manager.addCoins(12)
    assert.equal(manager.calculateFinalScore(), 60 * 10 + 12 * 25)
  })

  it('calibrates player and enemy speeds relative to BASE_PLAYER_SPEED = 220 px/s', () => {
    assert.equal(GAME_CONFIG.BASE_PLAYER_SPEED, 220)

    const ranger = heroes.find(h => h.id === 'hero_02')!
    const player = new Player({ hero: ranger })
    assert.equal(player.maxHealth, ranger.hp)
    assert.equal(player.speed, ranger.speed * 220)

    const spore = enemies.find(e => e.id === 'ene_01')!
    const enemy = new Enemy({ enemyData: spore })
    assert.equal(enemy.speed, spore.speed * 220)
  })

  it('applies optional Endless modifier effects to boss cooldowns, healing, and dodge zones', () => {
    assert.deepEqual(
      ENDLESS_MODIFIERS.map((modifier) => modifier.id),
      ['boss_tempo', 'scarce_repairs', 'hazard_pulse']
    )

    const player = new Player({ x: 0, y: 0 })
    player.health = 50
    player.healingMultiplier = ENDLESS_SCARCE_HEALING_MULTIPLIER
    player.heal(40)
    assert.equal(player.health, 70, 'Scarce Repairs should halve restored health')

    const enemyData = enemies.find((entry) => entry.id === 'ene_01')!
    const boss = new Enemy({ x: 700, y: 700, enemyData, target: player })
    boss.isBoss = true
    boss.isSpawning = false
    boss.canShoot = false
    boss.launchesAoeProjectiles = true
    boss.attackRateMultiplier = ENDLESS_BOSS_ATTACK_RATE
    boss.attackCooldown = 1
    boss.shootCooldown = 1
    boss.aoeCooldown = 1
    boss.specialCooldown = 1
    boss.update(0.25, player)
    assert.ok(Math.abs(boss.attackCooldown - 0.7) < 0.001)
    assert.ok(Math.abs(boss.shootCooldown - 0.7) < 0.001)
    assert.ok(Math.abs(boss.aoeCooldown - 0.7) < 0.001)
    assert.ok(Math.abs(boss.specialCooldown - 0.7) < 0.001)

    assert.equal(ENDLESS_HAZARD_CONFIG.intervalSeconds, 22)
    assert.equal(ENDLESS_HAZARD_CONFIG.warningSeconds, 1.25)
    assert.equal(isPlayerInsideEndlessHazard({ x: 0, y: 0 }, { x: 100, y: 0 }, 20), true)
    assert.equal(isPlayerInsideEndlessHazard({ x: 0, y: 0 }, { x: 170, y: 0 }, 20), false)
  })

  it('enforces exact circle-to-circle collision detection', () => {
    // Distance 50 < (32 + 24) => collision
    assert.equal(
      Collision.circleCircle({ x: 0, y: 0, radius: 32 }, { x: 50, y: 0, radius: 24 }),
      true
    )
    // Distance 60 > (32 + 24) => no collision
    assert.equal(
      Collision.circleCircle({ x: 0, y: 0, radius: 32 }, { x: 60, y: 0, radius: 24 }),
      false
    )
  })

  it('triggers Wave 5 Mini-Boss schedule and 30s+3s wave cycle constants', () => {
    assert.equal(WAVE_CONFIG.WAVE_DURATION_SECONDS, 30)
    assert.equal(WAVE_CONFIG.BREATHER_DURATION_SECONDS, 3)
    assert.equal(WAVE_CONFIG.TOTAL_CYCLE_SECONDS, 33)
    assert.equal(WAVE_CONFIG.MAX_WAVE, 15)
    assert.equal(WaveManager.isBossWave(5), true)
    assert.equal(WaveManager.isBossWave(10), true)
    assert.equal(WaveManager.isBossWave(15), true)
    assert.equal(WaveManager.isBossWave(4), false)

    const boss = WaveManager.getBossEnemy()
    assert.ok(boss)
    assert.equal(boss.id, 'ene_04')
  })

  it('levels up at 240 XP and generates 3 upgrade cards', () => {
    const xp = new XPManager()
    let leveledUpTo = 0
    let offeredCards = 0

    xp.onLevelUp((level, cards) => {
      leveledUpTo = level
      offeredCards = cards.length
    })

    const didNotLevel = xp.addXP(100, 'partial test')
    assert.equal(didNotLevel, false)

    const didLevel = xp.addXP(LEVEL_UP_CONFIG.XP_TO_LEVEL - 100, 'test')
    assert.equal(didLevel, true)
    assert.equal(leveledUpTo, 2)
    assert.equal(offeredCards, 3)
  })

  it('validates Armory loadout creation constraints', () => {
    const invalidEmpty = validateLoadoutInput({
      loadout_name: '   ',
      hero_id: '',
      primary_upgrade_id: ''
    })
    assert.equal(invalidEmpty.valid, false)
    assert.equal(invalidEmpty.errors.length, 3)

    const validLoadout = validateLoadoutInput({
      loadout_name: 'Vanguard Overload',
      hero_id: 'hero_01',
      primary_upgrade_id: 'upg_12'
    })
    assert.equal(validLoadout.valid, true)
    assert.equal(validLoadout.errors.length, 0)
  })

  it('evaluates achievement unlock thresholds accurately (ach_01..ach_04)', () => {
    const locked = evaluateAchievements({
      total_enemies_defeated: 50,
      max_single_run_coins: 200,
      longest_damage_free_wave_streak: 2
    })
    assert.equal(locked.filter(a => a.unlocked).length, 0)

    const unlocked = evaluateAchievements({
      total_enemies_defeated: 1200,
      max_single_run_coins: 550,
      longest_damage_free_wave_streak: 3
    })
    assert.equal(unlocked.filter(a => a.unlocked).length, 4)
  })

  it('keeps Coin dimensions strictly positive on initial spawn frames to prevent IndexSizeError', () => {
    const coin = new Coin({ x: 100, y: 100, value: 1 })
    coin.update(0.016)
    assert.ok(coin.width / 2 - 2 > 0, `Expected inner coin radius > 0, got ${coin.width / 2 - 2}`)
    coin.update(0.6)
    assert.equal(coin.width, 20)
  })

  it('supports endless leveling past level 10 with 2.4x harder scaling XP thresholds', () => {
    assert.equal(LEVEL_UP_CONFIG.MAX_LEVEL, Number.POSITIVE_INFINITY)
    assert.equal(getXpForNextLevel(1), 240)
    assert.equal(getXpForNextLevel(16), 960)
    assert.ok(getXpForNextLevel(12) > getXpForNextLevel(1))

    const xp = new XPManager()
    xp.addXP(12000, 'endless test')
    assert.ok(xp.getLevel() > 12, `Expected level > 12, got ${xp.getLevel()}`)
    assert.equal(xp.isMaxLevel(), false)
  })

  it('scales enemy HP, speed, and damage over waves and survival time', () => {
    const early = getEnemyScaling(1, 0)
    const mid = getEnemyScaling(4, 180)
    const late = getEnemyScaling(10, 480)

    assert.equal(early.hpMultiplier, 1)
    assert.ok(mid.hpMultiplier > early.hpMultiplier)
    assert.ok(late.hpMultiplier > mid.hpMultiplier)
    assert.ok(late.speedMultiplier > mid.speedMultiplier)
    assert.ok(late.damageMultiplier > mid.damageMultiplier)
    assert.ok(late.hpMultiplier < 20, 'health growth stays below the previous steep curve')
    assert.ok(late.damageMultiplier < 3, 'damage growth stays gradual over early waves')
    const regularEarly = getRegularEnemyScaling(1, 0)
    const regularLate = getRegularEnemyScaling(10, 480)
    assert.equal(regularEarly.hpMultiplier, early.hpMultiplier)
    assert.ok(regularLate.hpMultiplier > late.hpMultiplier)
    assert.ok(regularLate.damageMultiplier > late.damageMultiplier)
    assert.ok(regularLate.speedMultiplier > late.speedMultiplier)
    assert.equal(getEnemyScaling(10, 480).hpMultiplier, late.hpMultiplier, 'boss curve remains unchanged')
  })

  it('keeps Exo Mechs dev-only and outside normal waves, journals, and crafting', () => {
    const entry = getDevSpawnableEnemyById(EXO_MECHS_ENCOUNTER_ID)!
    assert.ok(entry)
    assert.equal(entry.isSecretDevOnly, true)
    assert.equal(entry.isBoss, true)
    assert.equal(entry.group, 'Secret Boss')
    assert.equal(isSecretDevOnlyBossId(EXO_MECHS_ENCOUNTER_ID), true)
    assert.equal(dispatchDevAction('not-a-dev@example.com', {
      type: 'spawn_enemy', enemyId: EXO_MECHS_ENCOUNTER_ID
    }).success, false)
    const actions: DevLiveAction[] = []
    const stop = subscribeDevActions((action) => actions.push(action))
    assert.equal(dispatchDevAction(DEV_AUTHORIZED_EMAIL, {
      type: 'spawn_enemy', enemyId: EXO_MECHS_ENCOUNTER_ID
    }).success, true)
    stop()
    assert.equal(actions.length, 1)
    for (const area of GAME_AREAS) {
      assert.ok(getAreaEnemies(area.id).every((enemy) => !enemy.id.startsWith(EXO_MECHS_ENCOUNTER_ID)))
      for (let wave = 1; wave <= 25; wave++) {
        assert.ok(!getAreaBossTemplateForWave(area.id, wave).id.startsWith(EXO_MECHS_ENCOUNTER_ID))
      }
    }
    for (const role of ['ares', 'artemis', 'apollo', 'thanatos'] as const) {
      assert.equal(isSecretDevOnlyBossId(getExoMechTemplate(role).id), true)
      assert.equal(getDevSpawnableEnemyById(getExoMechTemplate(role).id), undefined)
      assert.equal(getBossDropSetId(getExoMechTemplate(role).id), null)
    }
    assert.equal(getBossDropSetId(EXO_MECHS_ENCOUNTER_ID), null)
  })

  it('coordinates all seven Exo Mechs stages and protects withdrawn mechs from damage', () => {
    const player = new Player({ x: 500, y: 500, hero: heroes[0] })
    const bounds = { left: 100, top: 100, width: 1000, height: 650 }
    const fight = new ExoMechEncounter(player, bounds)
    const ares = fight.enemies.find((enemy) => enemy.exoMech!.role === 'ares')!
    const twins = fight.enemies.filter((enemy) => ['artemis', 'apollo'].includes(enemy.exoMech!.role))
    const worm = fight.enemies.find((enemy) => enemy.exoMech!.role === 'thanatos')!
    const active = () => fight.enemies.filter((enemy) => !enemy.exoMech!.withdrawn).map((enemy) => enemy.exoMech!.role).sort()
    const finishSpawn = () => {
      for (const enemy of fight.enemies) if (!enemy.exoMech!.withdrawn) enemy.isSpawning = false
    }
    const hitGate = (targets: Enemy[]) => {
      finishSpawn()
      for (const enemy of targets) enemy.takeDamage(1e10)
      fight.update()
    }
    assert.deepEqual(active(), ['thanatos'])
    assert.equal(fight.announcementTitle, 'XM-05 // THANATOS')
    const before = worm.health
    worm.takeDamage(10000)
    assert.equal(worm.health, before)
    hitGate([worm])
    assert.equal(fight.phase, 2)
    assert.deepEqual(active(), ['apollo', 'ares', 'artemis'])
    assert.equal(fight.announcementTitle, 'XF-09 + XS-01 + XS-03 // ARES, ARTEMIS & APOLLO')
    assert.equal(ares.isSpawning, true)
    assert.equal(ares.exoMech!.entranceRotorPending, true)
    assert.equal(ares.exoMech!.entrance!.duration, 1.8)
    const entryStartY = ares.y
    ares.update(0.9, player)
    assert.ok(ares.y > entryStartY, 'Ares descends into the center while Thanatos remains active')
    assert.ok(worm.isAlive && worm.exoMech!.withdrawn, 'Thanatos withdraws while Ares and the twins deploy')
    for (let frame = 0; frame < 20 && ares.isSpawning; frame++) ares.update(0.05, player)
    assert.equal(ares.isSpawning, false)
    assert.ok(Math.abs(ares.getCenter().x - (bounds.left + bounds.width / 2)) < 1)
    assert.ok(Math.abs(ares.getCenter().y - (bounds.top + bounds.height / 2)) < 1)
    for (let frame = 0; frame < 8 && !ares.telegraphs.length; frame++) ares.update(0.05, player)
    const entranceRotor = ares.telegraphs.find((attack) => attack.kind === 'rotating_cross_lasers')!
    assert.ok(entranceRotor, 'Ares opens with the multi-laser rotor after landing')
    assert.equal(entranceRotor.beamCount, 8)
    assert.equal(entranceRotor.locksMovement, true)
    assert.equal(ares.exoMech!.entranceRotorPending, false)
    const centerX = bounds.left + bounds.width / 2
    const centerY = bounds.top + bounds.height / 2
    for (let frame = 0; frame < 60; frame++) ares.update(0.05, player)
    assert.equal(entranceRotor.hasTriggered, true)
    assert.ok(ares.exoMech!.particles.length > 180, 'rotor particles are not hard-capped')
    assert.ok(Math.abs(ares.getCenter().x - centerX) < 1, 'Ares holds the exact arena center during the rotor')
    assert.ok(Math.abs(ares.getCenter().y - centerY) < 1)

    hitGate([ares])
    assert.equal(ares.health, Math.ceil(ares.maxHealth * 0.7), 'overkill cannot skip the reinforcement gate')
    assert.equal(fight.phase, 3)
    assert.equal(active().length, 4)
    hitGate([worm])
    assert.equal(fight.phase, 4)
    assert.deepEqual(active(), ['thanatos'])
    assert.equal(worm.exoMech!.berserk, true)
    hitGate([worm])
    assert.equal(fight.phase, 5)
    assert.deepEqual(active(), ['apollo', 'artemis'], 'the higher-health twin group starts Phase 5 alone')
    hitGate(twins)
    assert.equal(twins[0].health, twins[1].health, 'both twins share one synchronized health pool')
    assert.equal(fight.phase, 5)
    assert.deepEqual(active(), ['apollo', 'ares', 'artemis'], 'the second survivor joins when both are at 70%')
    hitGate([ares])
    assert.equal(fight.phase, 6)
    assert.deepEqual(active(), ['ares'])
    assert.equal(ares.exoMech!.berserk, true)
    assert.equal(ares.exoMech!.aresOverloadCooldown, 10,
      'Ares gets its ten-second body idle after entering the solo berserk phase')
    finishSpawn()
    ares.takeDamage(1e10)
    fight.update()
    assert.equal(fight.phase, 7)
    assert.deepEqual(active(), ['apollo', 'artemis'])
    assert.ok(twins.every((twin) => twin.exoMech!.berserk))
    hitGate([twins[0]])
    assert.ok(twins.every((twin) => !twin.isAlive), 'one fatal hit defeats the shared twin group')
    assert.equal(fight.completed, true)
    assert.equal(fight.phase, 8)
    assert.ok(fight.consumeAnnouncement()?.includes('OFFLINE'))
    assert.equal(fight.consumeAnnouncement(), null)
    assert.ok(fight.enemies.every((enemy) => !enemy.isFinalBoss))
  })

  it('gives Exo Mechs bounded attacks, safe warning lines, locked rams, and segmented armor', () => {
    const player = new Player({ x: 560, y: 550, hero: heroes[0] })
    const bounds = { left: 100, top: 100, width: 1000, height: 650 }
    const fight = new ExoMechEncounter(player, bounds)
    for (const enemy of fight.enemies) {
      enemy.exoMech!.withdrawn = false
      enemy.isSpawning = false
      enemy.exoMech!.attackTimer = 0
      assert.equal(enemy.isKnockbackImmune, true)
      enemy.applyFreeze(10)
      assert.equal(enemy.freezeTimer, 0)
      enemy.update(0.05, player)
      const warning = enemy.telegraphs[0]
      if (warning) {
        assert.equal(warning.hasTriggered, false)
        assert.ok(warning.chargeDuration >= 0.4)
      }
    }
    const artemis = fight.enemies.find((enemy) => enemy.exoMech!.role === 'artemis')!
    const laser = artemis.telegraphs[0]
    const lockedLine = { ...laser.gridLines![0] }
    player.x += 90
    player.y += 80
    for (let i = 0; i < 24; i++) artemis.update(0.05, player)
    assert.deepEqual(laser.gridLines![0], lockedLine)
    assert.equal(laser.hasTriggered, true)
    assert.equal(checkBossTelegraphHit(laser, { x: lockedLine.x1, y: lockedLine.y1, radius: 10 }), true)
    const apollo = fight.enemies.find((enemy) => enemy.exoMech!.role === 'apollo')!
    apollo.exoMech!.phaseTwo = true
    apollo.exoMech!.attackIndex = 0
    apollo.exoMech!.specialAttackIndex = 1
    apollo.exoMech!.attackTimer = 0
    apollo.exoMech!.specialAttackTimer = 0
    apollo.update(0.05, player)
    apollo.update(0.05, player)
    const dash = { ...apollo.exoMech!.dash! }
    assert.ok(dash.warning >= 0.8)
    player.x -= 170
    apollo.update(0.5, player)
    assert.equal(apollo.exoMech!.dash!.dx, dash.dx)
    assert.equal(apollo.exoMech!.dash!.dy, dash.dy)
    const worm = fight.enemies.find((enemy) => enemy.exoMech!.role === 'thanatos')!
    assert.equal(worm.exoMech!.segments.length, 102)
    const part = worm.exoMech!.segments[4]
    assert.equal(checkDevourerSegmentHit(worm, { x: part.x, y: part.y, radius: 10 }), true)
    for (let i = 0; i < 600; i++) {
      for (const enemy of fight.enemies) {
        enemy.update(0.05, player)
        const center = enemy.getCenter()
        assert.ok(center.x >= bounds.left && center.x <= bounds.left + bounds.width)
        assert.ok(center.y >= bounds.top && center.y <= bounds.top + bounds.height)
        assert.ok(enemy.projectiles.length < 100)
        assert.ok(enemy.telegraphs.length < 40)
      }
    }
    assert.ok(worm.exoMech!.segments.every((part) => part.x >= bounds.left && part.y >= bounds.top))
    worm.exoMech!.time = 4
    worm.exoMech!.segments[0].openAt = 0
    worm.exoMech!.segments[0].openUntil = 100
    worm.update(0.01, player)
    assert.equal(worm.exoMech!.ventOpen, true)
    assert.equal(worm.damageReduction, 0.1)
  })

  it('renders Exo Mech sprites and warning paths with finite coordinates on small arenas', () => {
    const player = new Player({ x: 180, y: 300, hero: heroes[0] })
    const fight = new ExoMechEncounter(player, { left: 0, top: 0, width: 400, height: 540 })
    const camera = new Camera({ width: 400, height: 540 })
    let drawCalls = 0
    const ctx = new Proxy({}, {
      get: (_target, key) => key === 'measureText'
        ? () => ({ width: 90 })
        : (...args: unknown[]) => {
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg))
          drawCalls++
        },
      set: () => true
    }) as CanvasRenderingContext2D
    for (const enemy of fight.enemies) {
      enemy.exoMech!.withdrawn = true
      const before = drawCalls
      enemy.draw(ctx, camera)
      assert.equal(drawCalls, before, 'withdrawn enemies are not rendered')
      enemy.exoMech!.withdrawn = false
      enemy.isSpawning = false
      enemy.exoMech!.attackTimer = 0
      for (let i = 0; i < 200; i++) enemy.update(0.05, player)
      enemy.draw(ctx, camera)
      enemy.drawTelegraphs(ctx, camera)
      assert.ok(drawCalls > before)
      assert.ok(enemy.x >= 0 && enemy.x + enemy.width <= 400)
      assert.ok(enemy.y >= 0 && enemy.y + enemy.height <= 540)
    }
  })

  it('deploys mechs without moving and keeps uncapped particles alive through reactor-collapse deaths', () => {
    const player = new Player({ x: 500, y: 500, hero: heroes[0] })
    const fight = new ExoMechEncounter(player, { left: 0, top: 0, width: 1000, height: 700 })
    for (const enemy of fight.enemies) enemy.sharedHealthPool = null
    for (const enemy of fight.enemies) {
      const s = enemy.exoMech!
      s.withdrawn = false
      enemy.isSpawning = true
      enemy.spawnTime = 0
      enemy.spawnDelay = 1.25
      const origin = enemy.getCenter()
      for (let frame = 0; frame < 20; frame++) enemy.update(0.05, player)
      assert.deepEqual(enemy.getCenter(), origin, 'the machine stays stationary during deployment')
      assert.equal(enemy.telegraphs.length, 0)
      assert.equal(enemy.projectiles.length, 0)
      assert.ok(s.particles.length > 0)
      for (let frame = 0; frame < 10; frame++) enemy.update(0.05, player)
      assert.equal(enemy.isSpawning, false)
      assert.ok(s.particles.every((particle) => Number.isFinite(particle.x) && Number.isFinite(particle.y)))

      s.healthGate = 0
      const killed = enemy.takeDamage(1e10)
      assert.equal(killed, true)
      assert.equal(enemy.isAlive, false)
      assert.equal(enemy.isDying, true)
      assert.equal(s.deathBurstStarted, true)
      assert.ok(enemy.deathDuration >= 1.4)
      assert.ok(s.particles.length >= 40)
      assert.equal(enemy.telegraphs.length, 0)
      assert.equal(enemy.projectiles.length, 0)
      const deathParticle = s.particles[s.particles.length - 1]
      const initialAge = deathParticle.age
      enemy.updateDeath(0.1)
      assert.equal(deathParticle.age, initialAge + 0.1, 'death particles are updated by the death lifecycle')
      s.withdrawn = true
      assert.equal(enemy.updateDeath(0.5), false)
      assert.ok(s.particles.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)))
      assert.equal(enemy.updateDeath(0.9), true)
      assert.equal(enemy.isDying, false)
      assert.equal(s.particles.length, 0)
    }
  })

  it('follows the documented Exo Mech attack timing and vulnerable windows', () => {
    const player = new Player({ x: 520, y: 420, hero: heroes[0] })
    const fight = new ExoMechEncounter(player, { left: 0, top: 0, width: 1100, height: 750 })
    const activate = (enemy: Enemy) => {
      enemy.exoMech!.withdrawn = false
      enemy.isSpawning = false
    }

    const ares = fight.enemies.find((enemy) => enemy.exoMech!.role === 'ares')!
    activate(ares)
    ares.exoMech!.lastMechAlive = false
    ares.exoMech!.attackTimer = 99
    ares.exoMech!.aresWeaponTimers = { laser: 99, tesla: 0, plasma: 99, gauss: 99 }
    ares.update(0.05, player)
    const tesla = ares.telegraphs.find((attack) => attack.warningLabel === 'ARES // FOUR-SPHERE TESLA CHAIN')!
    assert.ok(tesla, 'the Tesla arm fires independently of Ares’s body timer')
    assert.equal(tesla.chargeDuration, 2.4)
    assert.equal(tesla.gridLines!.length, 4)
    assert.equal(ares.projectiles.filter((projectile) => projectile.exoProjectileType === 'tesla_sphere').length, 4)
    assert.equal(ares.projectiles.filter((projectile) => projectile.teslaLaunched).length, 0,
      'Tesla nodes stay hidden until their warning finishes')
    for (let frame = 0; frame < 50; frame++) ares.update(0.05, player)
    assert.ok(ares.projectiles.filter((projectile) => projectile.teslaLaunched).length > 0,
      'Tesla spheres launch sequentially after the warning')
    ares.telegraphs = []
    ares.exoMech!.berserk = true
    ares.exoMech!.aresOverloadCooldown = 0
    ares.exoMech!.aresWeaponTimers = { laser: 99, tesla: 99, plasma: 99, gauss: 99 }
    ares.update(0.05, player)
    const overload = ares.telegraphs.find((attack) => attack.warningLabel === 'ARES // EXO OVERLOAD BEAM')!
    assert.equal(overload.chargeDuration, 2, 'Normal difficulty uses a two-second overload warning')
    assert.equal(overload.beamCount, 8, 'normal difficulty uses eight overload rays')
    assert.equal(overload.activeDuration, 10)
    assert.equal(overload.locksMovement, true)
    assert.ok(overload.turnAcceleration)

    const artemis = fight.enemies.find((enemy) => enemy.exoMech!.role === 'artemis')!
    activate(artemis)
    artemis.exoMech!.specialAttackTimer = 0
    artemis.update(0.05, player)
    assert.ok(artemis.telegraphs.some((attack) => attack.warningLabel === 'ARTEMIS // LASER COLUMN'))
    assert.ok(artemis.exoMech!.dash, 'the Phase 1 column volley ends with a locked dash')

    const apollo = fight.enemies.find((enemy) => enemy.exoMech!.role === 'apollo')!
    activate(apollo)
    apollo.exoMech!.phaseTwo = true
    apollo.exoMech!.otherMechActive = true
    apollo.exoMech!.specialAttackTimer = 0
    apollo.update(0.05, player)
    const rockets = apollo.telegraphs.find((attack) => attack.warningLabel === 'APOLLO // HOMING ROCKET BARRAGE')!
    assert.equal(rockets.projectileCount, 2, 'the barrage is reduced while other mechs are active')
    apollo.telegraphs = []
    apollo.exoMech!.specialAttackIndex = 1
    apollo.exoMech!.specialAttackTimer = 0
    apollo.exoMech!.dash = null
    apollo.update(0.05, player)
    assert.equal(apollo.exoMech!.comboChargesRemaining, 3)
    apollo.update(0.05, player)
    const lockedDash = { ...apollo.exoMech!.dash! }
    assert.ok(lockedDash.warning >= 0.9)
    assert.ok(apollo.telegraphs.some((attack) => attack.warningLabel?.includes('EIGHT-RAY CHARGE BURST')))
    player.x -= 170
    apollo.update(0.3, player)
    assert.equal(apollo.exoMech!.dash!.dx, lockedDash.dx, 'each charge locks its direction before launch')

    const thanatos = fight.enemies.find((enemy) => enemy.exoMech!.role === 'thanatos')!
    activate(thanatos)
    thanatos.exoMech!.segments = []
    thanatos.exoMech!.specialAttackTimer = 0
    thanatos.update(0.05, player)
    assert.equal(thanatos.exoMech!.segments.length, 102)
    assert.equal(thanatos.exoMech!.segments.filter((segment) => segment.open).length, 0,
      'the first vent wave opens segments gradually after its warning')
    const closedSegment = thanatos.exoMech!.segments[0]
    assert.equal(checkDevourerSegmentHit(thanatos, {
      x: closedSegment.x, y: closedSegment.y, radius: 4
    }, true), false, 'closed segments cannot be targeted by player projectiles')
    assert.equal(thanatos.takeDamage(100), false)
    assert.equal(thanatos.health, thanatos.maxHealth - 1,
      'closed Thanatos armor reduces incoming damage to a near-immune chip')
    thanatos.health = thanatos.maxHealth
    for (let frame = 0; frame < 30; frame++) thanatos.update(0.05, player)
    assert.equal(thanatos.exoMech!.segments.filter((segment) => segment.open).length, 25,
      'normal difficulty opens twenty-five segments across the 1.5-second volley')
    const openSegment = thanatos.exoMech!.segments.find((segment) => segment.open)!
    assert.equal(checkDevourerSegmentHit(thanatos, {
      x: openSegment.x, y: openSegment.y, radius: 4
    }, true), true)
    assert.equal(thanatos.exoMech!.thanatosSequence?.fired, 25)
    const ventLaser = thanatos.telegraphs.find((attack) => attack.warningLabel?.includes('VENT LASER'))
    assert.equal(ventLaser?.chargeDuration, 0.6, 'each segment gives an individual 0.6-second warning')
    for (let frame = 0; frame < 20; frame++) thanatos.update(0.05, player)
    assert.equal(thanatos.exoMech!.specialAttackIndex, 1, 'the opening sequence waits through the final 0.6-second beam warning')
    assert.equal(thanatos.damageReduction, 0.1, 'open vents expose the boss at ten-percent damage reduction')
    thanatos.exoMech!.specialAttackIndex = 1
    thanatos.exoMech!.attackTimer = 0
    thanatos.update(0.05, player)
    assert.equal(thanatos.exoMech!.dash?.duration, 7)
    assert.equal(thanatos.exoMech!.dash?.accelerationDuration, 6)
    assert.equal(thanatos.exoMech!.dash?.decelerationDuration, 1)
    assert.equal(thanatos.exoMech!.thanatosSequence?.kind, 'charge')
    thanatos.exoMech!.dash = null
    thanatos.exoMech!.thanatosSequence = null
    thanatos.telegraphs = []
    thanatos.exoMech!.specialAttackIndex = 1
    thanatos.exoMech!.attackTimer = 0
    thanatos.exoMech!.berserk = true
    thanatos.update(0.05, player)
    const gamma = thanatos.telegraphs.find((attack) => attack.warningLabel?.includes('GAMMA'))!
    assert.equal(gamma.chargeDuration, 3)
    assert.equal(gamma.activeDuration, 3)
    const beforeTrack = gamma.x
    player.x += 50
    thanatos.update(0.05, player)
    assert.notEqual(gamma.x, beforeTrack, 'Gamma follows the player during its safe crosshair warning')
    for (let frame = 0; frame < 60; frame++) thanatos.update(0.05, player)
    assert.equal(gamma.hasTriggered, true)
    assert.equal(thanatos.exoMech!.ventOpen, true, 'Thanatos is vulnerable while Gamma fires')
    assert.equal(checkBossTelegraphHit(gamma, { x: gamma.x, y: gamma.y, radius: 8 }), false,
      'the tracked center remains inside the safe gap')
  })

  it('renders mech deployment, all new attacks and withdrawn death effects with finite canvas values', () => {
    const player = new Player({ x: 200, y: 300, hero: heroes[0] })
    const fight = new ExoMechEncounter(player, { left: 0, top: 0, width: 450, height: 600 })
    for (const enemy of fight.enemies) enemy.sharedHealthPool = null
    const camera = new Camera({ width: 450, height: 600 })
    let calls = 0
    const properties: Record<string | symbol, unknown> = { globalAlpha: 1 }
    const ctx = new Proxy(properties, {
      get: (target, key) => key in target ? target[key] : key === 'measureText'
        ? () => ({ width: 80 })
        : (...args: unknown[]) => {
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg))
          calls++
        },
      set: (target, key, value) => {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), `finite canvas property ${String(key)}`)
        target[key] = value
        return true
      }
    }) as unknown as CanvasRenderingContext2D
    for (const enemy of fight.enemies) {
      const s = enemy.exoMech!
      s.withdrawn = false
      enemy.spawnDelay = 1.25
      enemy.isSpawning = true
      enemy.update(0.15, player)
      enemy.draw(ctx, camera)
      assert.ok(calls > 0)
      enemy.isSpawning = false
      s.berserk = true
      for (let frame = 0; frame < 250; frame++) {
        enemy.update(0.05, player)
        enemy.draw(ctx, camera)
        enemy.drawTelegraphs(ctx, camera)
      }
      s.healthGate = 0
      enemy.takeDamage(1e10)
      s.withdrawn = true
      for (const dt of [0.02, 0.35, 0.35, 0.35]) {
        enemy.updateDeath(dt)
        const before = calls
        enemy.draw(ctx, camera)
        assert.ok(calls > before, 'reactor death remains visible after encounter withdrawal')
      }
    }
    const beforeBanner = calls
    drawExoSpawnBanner(
      ctx, 450, 600,
      'XF-09 // ARES DESCENDING',
      'ARES // DESCENT INTO THE ARENA',
      '#F472B6', 0.6
    )
    assert.ok(calls > beforeBanner, 'boss arrival banner draws a screen-space identity effect')
  })

  it('covers the signature cannon, rocket, plasma, and overcharge attacks with clear warnings', () => {
    const player = new Player({ x: 560, y: 430, hero: heroes[0] })
    const bounds = { left: 0, top: 0, width: 1200, height: 760 }
    const fight = new ExoMechEncounter(player, bounds)
    const ares = fight.enemies.find((enemy) => enemy.exoMech!.role === 'ares')!
    ares.exoMech!.withdrawn = false
    ares.isSpawning = false
    ares.exoMech!.lastMechAlive = false
    ares.exoMech!.otherMechActive = true
    ares.exoMech!.aresWeaponTimers = { laser: 0, tesla: 99, plasma: 99, gauss: 99 }
    ares.update(0.01, player)
    assert.equal(ares.telegraphs.some((attack) =>
      attack.warningLabel?.includes('EXO OVERLOAD BEAM')
    ), false, 'Ares does not use its body Overload attack before entering berserk')
    const laserCannon = ares.telegraphs.find((attack) =>
      attack.kind === 'cosmic_laser_walls' && attack.warningLabel === 'ARES // EXOTHERMAL LASER SWEEP'
    )!
    assert.equal(laserCannon.beamCount, 1)
    assert.equal(laserCannon.angle, Math.PI / 2, 'the laser cannon starts vertical')
    assert.equal(laserCannon.chargeDuration, 2.4)
    assert.equal(laserCannon.aresLaserSweep?.sweepDuration, 1)
    assert.equal(laserCannon.wikiSoundCharge, 'ares_laser_charge')
    assert.equal(laserCannon.wikiSoundDelay, 0.73)
    assert.equal(laserCannon.wikiSoundTrigger, 'ares_laser_fire')
    for (let frame = 0; frame < 49; frame++) ares.update(0.05, player)
    assert.equal(laserCannon.hasTriggered, true)
    assert.notEqual(laserCannon.angle, Math.PI / 2,
      'the beam sweeps toward its locked player angle after the warning')

    ares.telegraphs = []
    ares.exoMech!.aresWeaponTimers!.tesla = 0
    ares.update(0.01, player)
    const tesla = ares.telegraphs.find((attack) => attack.warningLabel === 'ARES // FOUR-SPHERE TESLA CHAIN')!
    assert.ok(tesla)
    assert.equal(tesla.gridLines!.length, 4)
    assert.equal(ares.projectiles.filter((p) => p.exoProjectileType === 'tesla_sphere').length, 4)
    for (let frame = 0; frame < Math.ceil((tesla.chargeDuration + 0.01) / 0.05); frame++) {
      ares.update(0.05, player)
    }
    assert.equal(tesla.hasTriggered, true)
    const teslaLine = tesla.gridLines![0]
    assert.equal(checkBossTelegraphHit(tesla, {
      x: (teslaLine.x1 + teslaLine.x2) / 2,
      y: (teslaLine.y1 + teslaLine.y2) / 2,
      radius: 8
    }), true, 'the charged Tesla chain uses the exact visible line geometry')

    ares.telegraphs = []
    ares.projectiles = []
    ares.exoMech!.aresWeaponTimers!.plasma = 0
    ares.update(0.01, player)
    const plasmaWarning = ares.telegraphs.find((attack) => attack.kind === 'bullet_hell')!
    assert.equal(plasmaWarning.exoProjectileType, 'plasma_core')
    assert.equal(plasmaWarning.projectileSplitAfter, 2)
    assert.equal(ares.projectiles.length, 0)
    for (let frame = 0; frame < Math.ceil((plasmaWarning.chargeDuration + 0.02) / 0.05); frame++) {
      ares.update(0.05, player)
    }
    assert.ok(ares.projectiles.some((p) => p.exoProjectileType === 'plasma_core'))
    ares.update(2.05, player)
    assert.ok(ares.projectiles.some((p) => !p.exoProjectileType), 'plasma cores split into a radial shard fan')

    ares.telegraphs = []
    ares.projectiles = []
    ares.exoMech!.aresWeaponTimers!.gauss = 0
    ares.update(0.01, player)
    const nuke = ares.telegraphs.find((attack) => attack.warningLabel === 'ARES // GAUSS NUKE LOCK')!
    assert.equal(nuke.hasTriggered, false, 'the nuke warning stays harmless while Ares charges')
    for (let frame = 0; frame < Math.ceil((nuke.chargeDuration + 0.01) / 0.05); frame++) {
      ares.update(0.05, player)
    }
    const nukeProjectile = ares.projectiles.find((projectile) => projectile.exoProjectileType === 'gauss_nuke')!
    assert.equal(nukeProjectile.homingStopDistance, 300)
    assert.equal(ares.projectiles.filter((projectile) => projectile.exoProjectileType === 'gauss_spark').length, 12)
    ares.update(3, player)
    const blast = ares.telegraphs.find((attack) => attack.warningLabel === 'ARES // GAUSS NUKE SHOCKWAVE')!
    assert.equal(blast.hasTriggered, false, 'the green shockwave radius warns before dealing damage')
    ares.update(0.2, player)
    ares.update(0.2, player)
    assert.equal(blast.hasTriggered, true)
    assert.equal(checkBossTelegraphHit(blast, { x: blast.x, y: blast.y, radius: 10 }), true)

    const twins = fight.enemies.filter((enemy) => ['artemis', 'apollo'].includes(enemy.exoMech!.role))
    for (const twin of twins) twin.health = twin.maxHealth * 0.62
    fight.update()
    assert.ok(twins.every((twin) => !twin.exoMech!.phaseTwo), 'twins stay in phase one above 60%')
    for (const twin of twins) twin.health = twin.maxHealth * 0.59
    fight.update()
    assert.ok(twins.every((twin) => twin.exoMech!.phaseTwo), 'twins switch to phase two below 60%')
    const artemis = twins.find((twin) => twin.exoMech!.role === 'artemis')!
    artemis.exoMech!.withdrawn = false
    artemis.isSpawning = false
    artemis.telegraphs = []
    artemis.exoMech!.specialAttackIndex = 0
    artemis.exoMech!.lastMechAlive = false
    artemis.exoMech!.specialAttackTimer = 0
    artemis.exoMech!.attackTimer = 99
    artemis.update(0.01, player)
    const shotgunBursts = artemis.telegraphs.filter((attack) =>
      attack.warningLabel?.startsWith('ARTEMIS // SHOTGUN')
    )
    assert.equal(shotgunBursts.length, 2)
    assert.ok(shotgunBursts.every((attack) => attack.projectileCount === 6))
    assert.ok(shotgunBursts.every((attack) => attack.wikiSoundTrigger === 'artemis_shotgun'))
    artemis.telegraphs = []
    artemis.exoMech!.specialAttackIndex = 1
    artemis.exoMech!.specialAttackTimer = 0
    artemis.exoMech!.attackTimer = 99
    artemis.update(0.01, player)
    const exothermal = artemis.telegraphs.find((attack) =>
      attack.warningLabel === 'ARTEMIS // EXOTHERMAL BEAM'
    )!
    assert.equal(exothermal.activeDuration, 3)
    assert.equal(exothermal.beamCount, 1)
    assert.equal(exothermal.wikiSoundTrigger, 'artemis_spin_beam')
    const apollo = twins.find((twin) => twin.exoMech!.role === 'apollo')!
    apollo.exoMech!.withdrawn = false
    apollo.isSpawning = false
    apollo.exoMech!.phaseTwo = true
    apollo.exoMech!.specialAttackIndex = 0
    apollo.exoMech!.specialAttackTimer = 0
    apollo.exoMech!.otherMechActive = true
    apollo.exoMech!.attackTimer = 99
    apollo.update(0.01, player)
    const rockets = apollo.telegraphs.find((attack) => attack.kind === 'bullet_hell')!
    assert.equal(rockets.exoProjectileType, 'plasma_rocket')
    assert.equal(rockets.projectileCount, 2)
    apollo.update(rockets.chargeDuration + 0.01, player)
    assert.ok(apollo.projectiles.some((p) =>
      p.exoProjectileType === 'plasma_rocket' &&
      p.homingTurnRate &&
      p.homingStopDistance === 240
    ))

    const lastAres = fight.enemies.find((enemy) => enemy.exoMech!.role === 'ares')!
    lastAres.telegraphs = []
    lastAres.exoMech!.berserk = true
    lastAres.exoMech!.lastMechAlive = true
    lastAres.exoMech!.aresOverloadRunning = false
    lastAres.exoMech!.aresOverloadCooldown = 0
    lastAres.exoMech!.aresWeaponTimers = { laser: 99, tesla: 99, plasma: 99, gauss: 99 }
    lastAres.update(0.01, player)
    const overload = lastAres.telegraphs.find((attack) => attack.kind === 'rotating_cross_lasers')!
    assert.equal(overload.beamCount, 8)
    assert.equal(overload.chargeDuration, 2)
    assert.equal(overload.activeDuration, 10)
    assert.ok(overload.turnAcceleration)
  })

  it('matches Ares Tesla range, orb-count, and weapon-reload variants', () => {
    const makeAres = (difficulty: string) => {
      const player = new Player({ x: 2480, y: 1980, hero: heroes[0] })
      const bounds = { left: 0, top: 0, width: 5000, height: 4000 }
      const fight = new ExoMechEncounter(player, bounds, 1, 1, difficulty)
      const ares = fight.enemies.find((enemy) => enemy.exoMech!.role === 'ares')!
      ares.exoMech!.withdrawn = false
      ares.isSpawning = false
      ares.exoMech!.attackTimer = 99
      ares.exoMech!.aresOverloadCooldown = 99
      ares.exoMech!.aresWeaponTimers = { laser: 99, tesla: 0, plasma: 99, gauss: 99 }
      return { player, ares }
    }
    const easy = makeAres('easy')
    easy.ares.update(0.01, easy.player)
    const easyChain = easy.ares.telegraphs.find((attack) => attack.warningLabel?.includes('TESLA'))!
    assert.equal(easyChain.warningLabel, 'ARES // SNAPPED TESLA DISCHARGE',
      'Easy snaps arcs when orbs exceed its 60-tile separation')
    assert.equal(easyChain.gridLines?.length, 0)

    const normal = makeAres('normal')
    normal.ares.update(0.01, normal.player)
    const normalChain = normal.ares.telegraphs.find((attack) => attack.warningLabel?.includes('TESLA'))!
    assert.equal(normalChain.warningLabel, 'ARES // FOUR-SPHERE TESLA CHAIN',
      'Normal keeps the arcs connected below its 75-tile threshold')
    assert.equal(normalChain.gridLines?.length, 4)

    const s = normal.ares.exoMech!
    for (const [overrides, expectedCount] of [
      [{ twinsActive: true }, 3],
      [{ berserk: true, twinsActive: false }, 5],
      [{ enraged: true, berserk: true, twinsActive: false }, 6]
    ] as const) {
      Object.assign(s, overrides)
      normal.ares.telegraphs = []
      normal.ares.projectiles = []
      s.aresWeaponTimers!.tesla = 0
      normal.ares.update(0.01, normal.player)
      assert.equal(normal.ares.projectiles.filter((projectile) =>
        projectile.exoProjectileType === 'tesla_sphere'
      ).length, expectedCount)
    }
  })

  it('exposes original Exo Mech sound cues through the shared audio settings service', () => {
    assert.deepEqual(EXO_MECH_SOUND_TYPES, [
      'mech_deploy', 'mech_lock', 'mech_fire', 'mech_impact', 'mech_destroy',
      'exo_spawn', 'exo_enrage', 'exo_killed',
      'ares_circle_laser_start', 'ares_circle_laser_loop', 'ares_circle_laser_end',
      'ares_enraged', 'ares_laser_charge', 'ares_laser_fire', 'ares_tesla_charge',
      'ares_plasma_charge', 'ares_gauss_charge', 'ares_gauss_explosion',
      'twins_dash_telegraph', 'twins_dash', 'twins_target_selection',
      'artemis_shotgun', 'artemis_spin_beam', 'apollo_missile_launch'
    ])
    assert.deepEqual([
      EXO_MECH_WIKI_SOUND_CUES.ares_circle_laser_start,
      EXO_MECH_WIKI_SOUND_CUES.ares_circle_laser_loop,
      EXO_MECH_WIKI_SOUND_CUES.ares_circle_laser_end
    ], [
      'AresCircleLaserStart.ogg',
      'AresCircleLaserLoop.ogg',
      'AresCircleLaserEnd.ogg'
    ])
    for (const [cue, file] of Object.entries(EXO_MECH_WIKI_SOUND_CUES)) {
      assert.ok(EXO_MECH_WIKI_AUDIO_URLS[cue as keyof typeof EXO_MECH_WIKI_AUDIO_URLS]?.startsWith('https://'))
      assert.ok(file.endsWith('.ogg'))
    }
    const audio = new AudioService()
    for (const sound of EXO_MECH_SOUND_TYPES) assert.doesNotThrow(() => audio.playExoMechSound(sound))
    audio.stopExoMechSound('ares_circle_laser_loop')
    audio.toggleMute()
    for (const sound of EXO_MECH_SOUND_TYPES) assert.doesNotThrow(() => audio.playExoMechSound(sound))
    audio.destroy()
  })

  it('uses original Avatar recordings and keeps other boss audio cues available', () => {
    for (const cue of [
      'astral_spawn',
      'astral_phase',
      'astral_ring_charge',
      'astral_grid_fire',
      'astral_laser',
      'astral_rift',
      'astral_victory',
      'nameless_spawn',
      'nameless_phase',
      'nameless_telegraph',
      'nameless_starburst',
      'nameless_snap',
      'nameless_slash',
      'nameless_dreamcatcher',
      'nameless_supernova',
      'nameless_quasar',
      'nameless_solar',
      'nameless_sword',
      'nameless_punch',
      'nameless_clock',
      'nameless_clock_reverse',
      'nameless_clock_strike',
      'nameless_beam_charge',
      'nameless_beam',
      'nameless_creation',
      'nameless_victory',
      'inferno_spawn',
      'inferno_phase',
      'inferno_spear_volley',
      'inferno_fire_column',
      'inferno_ram',
      'inferno_sunfire',
      'inferno_victory'
    ]) {
      assert.ok(BOSS_ENCOUNTER_SOUND_TYPES.includes(cue as typeof BOSS_ENCOUNTER_SOUND_TYPES[number]))
    }
    for (const cue of BOSS_ENCOUNTER_SOUND_TYPES.filter((sound) => sound.startsWith('nameless_'))) {
      assert.ok(AVATAR_ORIGINAL_SFX_ASSETS[cue], `${cue} should use an original Avatar sound`)
    }
    assert.equal(AVATAR_ORIGINAL_SFX_ASSETS.nameless_spawn, '/audio/avatar/Phase1IntroAppear.ogg')
    assert.equal(AVATAR_ORIGINAL_SFX_ASSETS.avatar_arm_rip, '/audio/avatar/AvatarArmTear.ogg')
    for (const asset of new Set(Object.values(AVATAR_ORIGINAL_SFX_ASSETS))) {
      assert.equal(readFileSync(`public${asset}`).subarray(0, 4).toString(), 'OggS')
    }
    for (const { charge, fire } of Object.values(AVATAR_ATTACK_AUDIO)) {
      if (charge) assert.ok(AVATAR_ATTACK_SOUND_FILES[charge])
      if (fire) assert.ok(AVATAR_ATTACK_SOUND_FILES[fire])
    }
    assert.equal(AVATAR_ATTACK_AUDIO.chronos_hand.fire, 'avatar_zero_fire')
    assert.equal(AVATAR_ATTACK_AUDIO.dreamcatcher.fire, 'avatar_lily_fire')
    assert.equal(AVATAR_ATTACK_AUDIO.arm_portal_frenzy.fire, 'avatar_portal_fire')
    assert.equal(AVATAR_ATTACK_AUDIO.rift_shadow_hands.fire, 'avatar_thorn_fire')
    assert.deepEqual(getAvatarAttackAudioEvents('rift_shadow_hands', true, 0), [
      { event: 'fire', cue: 'avatar_thorn_fire' }
    ])

    const audio = new AudioService()
    for (const cue of BOSS_ENCOUNTER_SOUND_TYPES) {
      assert.doesNotThrow(() => audio.playBossEncounterSound(cue))
    }
    audio.toggleMute()
    for (const cue of BOSS_ENCOUNTER_SOUND_TYPES) {
      assert.doesNotThrow(() => audio.playBossEncounterSound(cue))
    }
    audio.destroy()
  })

  it('keeps cinematic main bosses, including Astral Scourge, immune to knockback', () => {
    const regular = new Enemy()
    const finalBoss = new Enemy({ isFinalBoss: true })
    const wave15Boss = new Enemy({ isWave15SpecialBoss: true })
    const scourgeTemplate = AREA_TWO_BOSSES.find((enemy) => enemy.id === 'boss_a2_20')!
    const scourge = new Enemy({ enemyData: scourgeTemplate, isFinalBoss: true })
    assert.equal(regular.isKnockbackImmune, false)
    assert.equal(finalBoss.isKnockbackImmune, true)
    assert.equal(wave15Boss.isKnockbackImmune, true)
    assert.equal(scourge.isAstralScourge, true)
    assert.equal(scourge.isKnockbackImmune, true)

    const bossPosition = { x: scourge.x, y: scourge.y }
    const add = new Enemy({ x: scourge.x, y: scourge.y })
    resolveEnemyCollisions([scourge, add])
    assert.deepEqual({ x: scourge.x, y: scourge.y }, bossPosition)
    assert.notDeepEqual({ x: add.x, y: add.y }, bossPosition, 'collision force moves the regular enemy instead')
  })

  it('defaults damage numbers on and prevents bosses and mini-bosses from being frozen', () => {
    assert.equal(DEFAULT_ACCESSIBILITY_SETTINGS.showDamageNumbers, true)

    const boss = new Enemy()
    boss.isBoss = true
    boss.isSpawning = false
    boss.applyFreeze(2)
    assert.equal(boss.freezeTimer, 0)

    const miniBoss = new Enemy()
    miniBoss.isMiniBoss = true
    miniBoss.isSpawning = false
    miniBoss.applyFreeze(2)
    assert.equal(miniBoss.freezeTimer, 0)
  })

  it('activates Companion Robot and Temporal Echo summon attacks', () => {
    const hero = heroes.find(h => h.id === 'hero_03')!
    const player = new Player({ x: 500, y: 500, hero })
    const spore = enemies.find(e => e.id === 'ene_01')!
    const enemy = new Enemy({ x: 600, y: 500, enemyData: spore, target: player })
    enemy.isSpawning = false

    const bot = new Summon({
      kind: 'companion_robot',
      upgradeId: 'upg_01',
      x: 540,
      y: 500,
      damage: 15,
      cooldown: 0.8
    })
    const botResult = bot.update(0.25, player, [enemy], [{ x: 500, y: 500 }])
    assert.ok(botResult?.projectile, 'Companion Robot must fire a laser projectile when ready')
    assert.equal(botResult?.projectile?.damage, 15)

    const echo = new Summon({
      kind: 'temporal_echo',
      upgradeId: 'upg_14',
      x: 470,
      y: 500,
      damage: 18,
      cooldown: 2.0
    })
    const echoResult = echo.update(0.25, player, [enemy], [{ x: 460, y: 500 }, { x: 500, y: 500 }])
    assert.ok(echoResult?.projectile, 'Temporal Echo must fire a piercing phase bolt')
    assert.ok(echoResult?.pulse, 'Temporal Echo must emit a temporal distortion pulse')
  })

  it('adds the Starheart Wisp weapon with a following companion and level-scaled star volleys', () => {
    const weapon = getShopWeaponById('wpn_starheart_wisp')!
    assert.equal(weapon.name, 'Starheart Wisp')
    assert.equal(weapon.category, 'Summon')
    assert.equal(weapon.crateOnly, true)
    assert.equal(weapon.damage, 58)
    assert.equal(weapon.cooldown_s, 0.98)
    assert.equal(getSummonCountForUpgrade('wpn_starheart_wisp', 5, 'hero_01'), 1)
    assert.equal(getWeaponVisualBehavior('wpn_starheart_wisp').label, 'Starheart Wisp')
    assert.equal(getWeaponCritProfile('wpn_starheart_wisp').critChanceBonus, 0.12)
    assert.match(getUpgradeLevelPerkHint('wpn_starheart_wisp', 3), /Three-lance/)
    assert.match(getUpgradeOverdriveHint('wpn_starheart_wisp'), /Five piercing star-lances/)

    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 500, y: 500, hero })
    const targetTemplate = enemies.find((entry) => entry.id === 'ene_01')!
    const target = new Enemy({ x: 620, y: 500, enemyData: targetTemplate, target: player })
    target.isSpawning = false
    const wisp = new Summon({
      kind: 'starheart_wisp',
      upgradeId: weapon.id,
      x: 580,
      y: 500,
      damage: 30,
      cooldown: weapon.cooldown_s,
      level: 1
    })
    const before = { x: wisp.x, y: wisp.y }
    const firstShot = wisp.update(0.25, player, [target], [])
    assert.ok(Math.hypot(wisp.x - before.x, wisp.y - before.y) > 0)
    assert.ok(firstShot?.projectile, 'the Wisp automatically fires at a nearby enemy')
    assert.equal(firstShot?.projectile?.type, 'Spear')
    assert.equal(firstShot?.extraProjectiles?.length, 0)

    for (const level of [2, 3, 4]) {
      const upgradedWisp = new Summon({
        kind: 'starheart_wisp',
        upgradeId: weapon.id,
        x: 580,
        y: 500,
        damage: 80,
        cooldown: weapon.cooldown_s,
        level
      })
      const volley = upgradedWisp.update(0.25, player, [target], [])
      assert.equal(
        (volley?.extraProjectiles?.length || 0) + 1,
        level,
        `level ${level} should fire one lance per upgrade level`
      )
      assert.equal(volley?.projectile?.maxPierces, level === 2 ? 2 : level)
    }

    const overdriveWisp = new Summon({
      kind: 'starheart_wisp',
      upgradeId: weapon.id,
      x: 580,
      y: 500,
      damage: 120,
      cooldown: weapon.cooldown_s,
      level: 5
    })
    const overdrive = overdriveWisp.update(0.25, player, [target], [])
    assert.equal(overdrive?.extraProjectiles?.length, 4)
    assert.equal(overdrive?.projectile?.maxPierces, 6)
    assert.equal(overdrive?.projectile?.color, '#FDE68A')
    assert.equal(overdrive?.pulse?.radius, 92)
    assert.ok((overdrive?.pulse?.damage || 0) > 0)
  })

  it('hunts like Terraria summons: free-roams to distant targets instead of hugging the player', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 400, y: 800, hero })
    const template = enemies.find((entry) => entry.id === 'ene_01')!

    const target = new Enemy({ x: 1200, y: 800, enemyData: template, target: player })
    target.isSpawning = false

    const wisp = new Summon({
      kind: 'starheart_wisp',
      upgradeId: 'wpn_starheart_wisp',
      x: 420,
      y: 820,
      damage: 30,
      cooldown: 0.98,
      level: 1
    })
    const beforeDist = Math.hypot(
      wisp.x - target.getCenter().x,
      wisp.y - target.getCenter().y
    )
    let fired = false
    for (let tick = 0; tick < 60; tick++) {
      const result = wisp.update(0.05, player, [target], [])
      if (result?.projectile) fired = true
    }
    const afterDist = Math.hypot(
      wisp.x - target.getCenter().x,
      wisp.y - target.getCenter().y
    )
    assert.ok(
      afterDist < beforeDist - 300,
      `Wisp should close on a target far from the player (${Math.round(beforeDist)}px -> ${Math.round(afterDist)}px)`
    )
    assert.ok(fired, 'Wisp opens fire once it hunts into attack range')

    const serpent = new Summon({
      kind: 'void_serpent',
      upgradeId: 'upg_void_serpent',
      x: 420,
      y: 800,
      damage: 40,
      cooldown: 1.2
    })
    let ramHit: ReturnType<NonNullable<ReturnType<Summon['update']>>['ram']> = undefined
    for (let tick = 0; tick < 120 && !ramHit; tick++) {
      const result = serpent.update(0.05, player, [target], [])
      if (result?.ram) ramHit = result.ram
    }
    assert.ok(ramHit, 'Void Serpent charges and impacts a target far from the player')
    assert.ok((ramHit?.damage || 0) > 0)
  })

  it('keeps blue Ranged Sniper drones inside visible skirmish range rather than fleeing to screen edge', () => {
    const hero = heroes.find(h => h.id === 'hero_01')!
    const player = new Player({ x: 1000, y: 1000, hero })
    const droneData = enemies.find(e => e.id === 'ene_03')!

    // Drone starts far away (420px): should move closer toward visible mid-range
    const farDrone = new Enemy({ x: 1420, y: 1000, enemyData: droneData, target: player })
    farDrone.isSpawning = false
    const initialFarDist = Math.hypot(
      farDrone.getCenter().x - player.getCenter().x,
      farDrone.getCenter().y - player.getCenter().y
    )
    farDrone.update(0.5, player)
    const afterFarDist = Math.hypot(
      farDrone.getCenter().x - player.getCenter().x,
      farDrone.getCenter().y - player.getCenter().y
    )
    assert.ok(
      afterFarDist < initialFarDist,
      `Expected far blue sniper drone to close in from ${initialFarDist}px, got ${afterFarDist}px`
    )

    // Drone at mid-range (210px): should circle-strafe around player without retreating to edge
    const midDrone = new Enemy({ x: 1210, y: 1000, enemyData: droneData, target: player })
    midDrone.isSpawning = false
    midDrone.update(0.4, player)
    const afterMidDist = Math.hypot(
      midDrone.getCenter().x - player.getCenter().x,
      midDrone.getCenter().y - player.getCenter().y
    )
    assert.ok(
      afterMidDist >= 150 && afterMidDist <= 265,
      `Expected blue sniper drone to stay in 150-265px visible range, got ${afterMidDist}px`
    )
  })

  it('creates accounts, authenticates logins, rejects bad credentials, ignores placeholder Supabase config, and isolates telemetry', async () => {
    assert.equal(
      isConfiguredSupabase('https://your-project-id.supabase.co', 'your-supabase-anon-key-here'),
      false
    )
    assert.equal(isConfiguredSupabase('', ''), false)
    assert.equal(
      isConfiguredSupabase('https://realproject123.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_valid_len'),
      true
    )

    const reg = await registerAccount({
      username: 'CyberNova',
      email: 'nova@swarm.test',
      password: 'password123',
      favoriteHero: 'hero_02'
    })
    assert.equal(reg.success, true)
    assert.ok(reg.user)
    assert.equal(getLocalAuthState().user?.email, 'nova@swarm.test')
    assert.ok(listSavedAccounts().some(a => a.username === 'CyberNova'))

    // Duplicate email rejected
    const dup = await registerAccount({
      username: 'OtherName',
      email: 'nova@swarm.test',
      password: 'password123'
    })
    assert.equal(dup.success, false)

    // Logout clears session
    await logoutAccount()
    assert.equal(getLocalAuthState().user, null)

    // Wrong password rejected
    const badLogin = await loginAccount({ identifier: 'nova@swarm.test', password: 'wrong' })
    assert.equal(badLogin.success, false)

    // Valid login via callsign restores session
    const goodLogin = await loginAccount({ identifier: 'CyberNova', password: 'password123' })
    assert.equal(goodLogin.success, true)
    assert.equal(goodLogin.user?.id, reg.user?.id)

    // Per-account telemetry isolation
    await submitScore({
      userId: reg.user!.id,
      playerName: 'CyberNova',
      survivalSeconds: 120,
      coinsCollected: 40,
      enemiesDefeated: 25,
      damageFreeWaveStreak: 2,
      heroUsed: 'hero_02'
    })
    const acctStats = getLocalPlayerTelemetry(reg.user!.id)
    const otherStats = getLocalPlayerTelemetry('acct_unrelated_test')
    assert.equal(acctStats.total_games, 1)
    assert.equal(otherStats.total_games, 0)
  })

  it('starts with no pre-seeded fake leaderboard entries and computes Lv 1-5 Overdrive + Sentinel Turret', async () => {
    const currentScores = await getScores()
    assert.equal(
      currentScores.some((s) => s.id.startsWith('seed_score_')),
      false,
      'Pre-seeded fake ranked leaderboard entries must be removed'
    )

    assert.equal(MAX_WEAPON_UPGRADE_LEVEL, 5)
    const lv1 = getUpgradeLevelStats(20, 1.0, 1)
    const lv2 = getUpgradeLevelStats(20, 1.0, 2)
    const lv3 = getUpgradeLevelStats(20, 1.0, 3)
    const lv4 = getUpgradeLevelStats(20, 1.0, 4)
    const lv5 = getUpgradeLevelStats(20, 1.0, 5)

    // Upgrades start weak at Lv 1 and scale monotonically through Lv 5 Overdrive
    assert.equal(lv1.damage, 11)
    assert.ok(lv1.cooldown_s > 1.0)
    assert.equal(lv1.isMaxEvolution, false)
    assert.ok(lv1.damage < lv2.damage && lv2.damage < lv3.damage && lv3.damage < lv4.damage && lv4.damage < lv5.damage)
    assert.ok(lv1.cooldown_s > lv2.cooldown_s && lv2.cooldown_s > lv3.cooldown_s && lv3.cooldown_s > lv4.cooldown_s && lv4.cooldown_s > lv5.cooldown_s)
    assert.ok(lv5.damage >= lv4.damage * 1.6, 'Level 5 Overdrive should deliver a massive damage jump')
    assert.equal(lv5.isMaxEvolution, true)
    assert.ok(getUpgradeLevelPerkHint('upg_10', 2).length > 0)
    assert.ok(getUpgradeOverdriveHint('upg_20').includes('LV 5 OVERDRIVE'))

    // Higher enemy spawn counts per wave and reduced ranged drone weight
    const spawnW1 = getWaveSpawnConfig(1, 0)
    const spawnW3 = getWaveSpawnConfig(3, 66)
    assert.ok(spawnW1.spawnRate >= 1.8 && spawnW1.waveBurst >= 6)
    assert.ok(spawnW3.spawnRate > spawnW1.spawnRate)
    assert.ok(spawnW3.waveBurst > spawnW1.waveBurst)
    assert.ok(spawnW3.maxActiveEnemies > spawnW1.maxActiveEnemies)
    assert.equal(selectEnemyTypeIndexForWave(3, 0.55), 0)
    assert.equal(selectEnemyTypeIndexForWave(3, 0.89), 1)
    assert.equal(selectEnemyTypeIndexForWave(3, 0.90), 2)

    // Wave-by-wave enemy scaling check
    const w1 = getEnemyScaling(1, 0)
    const w2 = getEnemyScaling(2, 33)
    const w5 = getEnemyScaling(5, 132)
    assert.equal(w1.hpMultiplier, 1)
    assert.ok(w2.hpMultiplier > w1.hpMultiplier && w2.hpMultiplier >= 1.2 && w2.damageMultiplier > 1.15)
    assert.ok(w5.hpMultiplier > w2.hpMultiplier * 1.4)

    // Sentinel Turret (upg_20) Lv 1 & Lv 5 Overdrive attack behavior
    const hero = heroes.find(h => h.id === 'hero_03')!
    const player = new Player({ x: 500, y: 500, hero })
    const spore = enemies.find(e => e.id === 'ene_01')!
    const enemy = new Enemy({ x: 610, y: 500, enemyData: spore, target: player })
    enemy.isSpawning = false

    const turretLv1 = new Summon({
      kind: 'sentinel_turret',
      upgradeId: 'upg_20',
      x: 520,
      y: 500,
      damage: 20,
      cooldown: 0.65,
      level: 1
    })
    const res1 = turretLv1.update(0.25, player, [enemy], [{ x: 500, y: 500 }])
    assert.ok(res1?.projectile)
    assert.equal(res1?.extraProjectiles, undefined)

    const turretLv5 = new Summon({
      kind: 'sentinel_turret',
      upgradeId: 'upg_20',
      x: 520,
      y: 500,
      damage: lv5.damage,
      cooldown: lv5.cooldown_s,
      level: 5
    })
    const res5 = turretLv5.update(0.25, player, [enemy], [{ x: 500, y: 500 }])
    assert.ok(res5?.projectile && res5?.extraProjectiles?.length === 1)
    assert.equal(res5?.projectile?.maxPierces, 3)

    // Distinct attack projectile sprites (Flame, IceShard, ChronoBlade) & level-up heal behavior
    const flame = new Projectile({ type: 'Flame', damage: 12, color: '#FF5500' })
    const shard = new Projectile({ type: 'IceShard', damage: 22, color: '#22D3EE' })
    const chrono = new Projectile({ type: 'ChronoBlade', damage: 18, color: '#C084FC' })
    assert.equal(flame.type, 'Flame')
    assert.equal(shard.type, 'IceShard')
    assert.equal(chrono.type, 'ChronoBlade')
    flame.update(0.1)
    assert.equal(flame.trail.length, 1)

    player.takeDamage(60)
    const damagedHp = player.health
    const healAmount = Math.max(15, Math.round(player.maxHealth * 0.4))
    player.heal(healAmount)
    assert.ok(player.health > damagedHp && player.health <= player.maxHealth)
  })

  it('prevents overlapping enemies via resolveEnemyCollisions, caps wave ranged spawns (5-10 scaling higher), and triggers boss dodgeable telegraph attacks', () => {
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 500, y: 500, hero })
    const spore = enemies.find((e) => e.id === 'ene_01')!
    const bossData = enemies.find((e) => e.id === 'ene_04')!

    // 1. Overlapping enemies at identical/close positions must separate cleanly
    const e1 = new Enemy({ x: 600, y: 500, enemyData: spore, target: player })
    const e2 = new Enemy({ x: 600, y: 500, enemyData: spore, target: player })
    const e3 = new Enemy({ x: 608, y: 504, enemyData: spore, target: player })
    resolveEnemyCollisions([e1, e2, e3], 2000, 4)
    const pairs: Array<[Enemy, Enemy]> = [
      [e1, e2],
      [e1, e3],
      [e2, e3]
    ]
    for (const [a, b] of pairs) {
      const dist = Math.hypot(
        a.getCenter().x - b.getCenter().x,
        a.getCenter().y - b.getCenter().y
      )
      assert.ok(
        dist >= a.width / 2 + b.width / 2 - 1,
        `Expected separated enemy centers >= ${a.width / 2 + b.width / 2 - 1}px, got ${dist}px`
      )
    }

    // 2. Per-wave ranged enemy quota stays 5-10 in standard waves and scales slightly higher later
    assert.equal(getWaveRangedSpawnLimit(1), 0)
    assert.equal(getWaveRangedSpawnLimit(2), 0)
    assert.equal(getWaveRangedSpawnLimit(3), 5)
    assert.equal(getWaveRangedSpawnLimit(5), 7)
    assert.equal(getWaveRangedSpawnLimit(8), 10)
    assert.ok(getWaveRangedSpawnLimit(14) > 10 && getWaveRangedSpawnLimit(14) <= 16)
    assert.notEqual(selectEnemyTypeIndexForWave(5, 0.99, false), 2)

    // 3. Wave 5 Boss spawns big dodgeable telegraph indicators that hit inside and miss when dodged
    const boss = new Enemy({ x: 760, y: 500, enemyData: bossData, target: player, isBoss: true })
    boss.isSpawning = false
    boss.specialCooldown = 0.05
    boss.update(0.1, player)
    assert.equal(boss.telegraphs.length, 1, 'Boss must initiate a telegraphed big attack')

    const slam = boss.telegraphs[0]
    assert.equal(slam.hasTriggered, false)
    const playerCircle = { x: player.getCenter().x, y: player.getCenter().y, radius: player.width / 2 }
    assert.equal(checkBossTelegraphHit(slam, playerCircle), true)

    // Player dodges outside the indicator radius before charge completes
    const dodgedCircle = {
      x: slam.x + slam.radius + 80,
      y: slam.y,
      radius: player.width / 2
    }
    assert.equal(checkBossTelegraphHit(slam, dodgedCircle), false)

    // Advance telegraph through full wind-up -> triggers blast
    boss.update(slam.chargeDuration + 0.05, player)
    assert.equal(slam.hasTriggered, true)

    // Check Mega Laser corridor telegraph hit & dodge
    const laser = boss.spawnTelegraphedAttack('mega_laser')!
    assert.ok(laser && laser.kind === 'mega_laser')
    assert.equal(checkBossTelegraphHit(laser, playerCircle), true)
    const perpX = -Math.sin(laser.angle || 0)
    const perpY = Math.cos(laser.angle || 0)
    const sideStepCircle = {
      x: playerCircle.x + perpX * (laser.radius + 60),
      y: playerCircle.y + perpY * (laser.radius + 60),
      radius: playerCircle.radius
    }
    assert.equal(checkBossTelegraphHit(laser, sideStepCircle), false)
  })

  it('credits Battle Coins from combat, blocks direct weapon buys, sells accessories, and equips crate gear in Armory', async () => {
    const shopTestUser = `shop_user_${Date.now()}`

    // Canonical seed upgrade count is 21; crafted weapons are combat-usable but stay outside Shop/Crate catalogs.
    assert.equal(upgrades.length, 21)
    assert.equal(SHOP_WEAPONS.length, 20)
    assert.equal(SHOP_ACCESSORIES.length, 16)
    assert.equal(shopWeaponsAsUpgrades().length, SHOP_WEAPONS.length + CRAFTED_WEAPONS.length)

    // Higher Shop pricing & Celestial Seeker Swarm Epic rarity verified
    assert.ok((getShopItemById('wpn_plasma_lance')?.price ?? 0) >= 200)
    assert.ok((getShopItemById('wpn_void_reaper')?.price ?? 0) >= 2000)
    assert.equal(getShopWeaponById('wpn_celestial_swarm')?.rarity, 'epic')
    assert.equal(getShopWeaponById('wpn_celestial_swarm')?.tierLabel, 'Epic')
    assert.equal(getShopWeaponById('wpn_celestial_swarm')?.accentColor, '#C084FC')

    // Initial empty wallet
    const initial = getShopAccountState(shopTestUser)
    assert.equal(initial.balance, 0)
    assert.equal(initial.ownedIds.length, 0)

    // Battle coins credited via submitScore (when not pre-banked) and live creditShopCoins without double counting
    await submitScore({
      userId: shopTestUser,
      playerName: 'ShopTester',
      survivalSeconds: 60,
      coinsCollected: 50,
      enemiesDefeated: 20,
      damageFreeWaveStreak: 1,
      heroUsed: 'hero_01'
    })
    assert.equal(getShopAccountState(shopTestUser).balance, 50)

    // Live banking during run + submitScore(coinsAlreadyBanked: true) must NOT double count
    creditShopCoins(shopTestUser, 100)
    await submitScore({
      userId: shopTestUser,
      playerName: 'ShopTester',
      survivalSeconds: 45,
      coinsCollected: 100,
      enemiesDefeated: 30,
      damageFreeWaveStreak: 1,
      heroUsed: 'hero_01',
      coinsAlreadyBanked: true
    })
    assert.equal(getShopAccountState(shopTestUser).balance, 150)

    // Deterministic 10-minute rotation timestamp (weapons & accessories on sale)
    const testNowMs = 1_700_000_000_000
    const rotation = getShopRotation(testNowMs)
    const nonRotationWeaponId = SHOP_WEAPONS.find(
      (weapon) => !rotation.entries.some((entry) => entry.item.id === weapon.id)
    )!.id
    assert.equal(rotation.entries.length, 6)
    assert.equal(rotation.entries.filter((e) => e.item.kind === 'weapon').length, 3)
    assert.equal(rotation.entries.filter((e) => e.item.kind === 'accessory').length, 3)
    assert.ok(rotation.remainingMs > 0 && rotation.remainingMs <= SHOP_ROTATION_INTERVAL_MS)
    assert.equal(formatRotationCountdown(61_000), '01:01')
    for (const entry of rotation.entries) {
      assert.equal(isBadGearRarity(entry.item.rarity), false)
      assert.ok(entry.salePrice < entry.originalPrice)
      assert.ok(entry.discountPercent >= 15 && entry.discountPercent <= 35)
    }

    // Advancing 10 minutes advances windowIndex and rotates inventory
    const nextRotation = getShopRotation(testNowMs + SHOP_ROTATION_INTERVAL_MS)
    assert.equal(nextRotation.windowIndex, rotation.windowIndex + 1)
    assert.notDeepEqual(
      nextRotation.entries.map((e) => e.item.id),
      rotation.entries.map((e) => e.item.id)
    )

    // Cannot equip unowned weapon, cannot direct-buy permanent/non-rotation items or bad crate gear, and cannot buy sale item exceeding wallet
    const unownedEquip = equipShopWeapon(shopTestUser, 'wpn_plasma_lance')
    assert.equal(unownedEquip.success, false)
    const nonRotationWeaponBlocked = purchaseShopItem(shopTestUser, nonRotationWeaponId, testNowMs)
    assert.equal(nonRotationWeaponBlocked.success, false)
    const nonRotationAccBlocked = purchaseShopItem(shopTestUser, 'acc_titanium_core', testNowMs)
    assert.equal(nonRotationAccBlocked.success, false)
    const crateOnlyDirect = purchaseShopItem(shopTestUser, 'wpn_rusty_pistol', testNowMs)
    assert.equal(crateOnlyDirect.success, false)
    // At testNowMs, acc_chrono_accelerator is on sale for 865c (> 150c balance)
    const tooExpensiveSaleAcc = purchaseShopItem(shopTestUser, 'acc_chrono_accelerator', testNowMs)
    assert.equal(tooExpensiveSaleAcc.success, false)

    // Top up wallet for rotation sale purchases & crate roll (total 150 + 3850 = 4000)
    creditShopCoins(shopTestUser, 3850) // balance -> 4000

    // Non-rotation items remain blocked even with plenty of coins
    assert.equal(purchaseShopItem(shopTestUser, nonRotationWeaponId, testNowMs).success, false)
    assert.equal(purchaseShopItem(shopTestUser, 'acc_titanium_core', testNowMs).success, false)

    // Unlock Plasma Lance via Tactical Crate roll (rng: 0.65 -> uncommon, then pick wpn_plasma_lance index 0)
    const crateRolls = [0.65, 0.01]
    let cIdx = 0
    const crateUnlock = openSupplyCrate(shopTestUser, 'crate_tactical', () => crateRolls[cIdx++] ?? 0)
    assert.equal(crateUnlock.success, true)
    assert.equal(crateUnlock.item?.id, 'wpn_plasma_lance')
    assert.equal(getShopAccountState(shopTestUser).balance, 3740) // 4000 - 260

    // Purchase a rotating Weapon & 3 rotating Accessories at their discounted sale prices
    const rotWeapon = rotation.entries.find((e) => e.item.kind === 'weapon')!
    const rotAccessories = rotation.entries.filter((e) => e.item.kind === 'accessory')
    assert.equal(rotAccessories.length, 3)

    const boughtRotWeapon = purchaseShopItem(shopTestUser, rotWeapon.item.id, testNowMs)
    assert.equal(boughtRotWeapon.success, true)
    assert.equal(boughtRotWeapon.pricePaid, rotWeapon.salePrice)
    assert.equal(boughtRotWeapon.discountPercent, rotWeapon.discountPercent)

    for (const accEntry of rotAccessories) {
      const res = purchaseShopItem(shopTestUser, accEntry.item.id, testNowMs)
      assert.equal(res.success, true)
      assert.equal(res.pricePaid, accEntry.salePrice)
    }

    // Buying an already-owned rotating item stacks another 0★ copy for Armory Fusion
    const secondAccCopy = purchaseShopItem(shopTestUser, rotAccessories[0].item.id, testNowMs)
    assert.equal(secondAccCopy.success, true)
    assert.equal(secondAccCopy.stars, 0)
    assert.equal(secondAccCopy.newCount, 2)
    assert.equal(getTotalStackCount(secondAccCopy.state, rotAccessories[0].item.id), 2)

    // Acquire a 4th distinct accessory from the next 10-minute rotation to test the 3-slot accessory cap
    const fourthAccEntry = nextRotation.entries.find(
      (e) =>
        e.item.kind === 'accessory' &&
        !rotAccessories.some((existing) => existing.item.id === e.item.id)
    )!
    assert.equal(
      purchaseShopItem(shopTestUser, fourthAccEntry.item.id, testNowMs + SHOP_ROTATION_INTERVAL_MS)
        .success,
      true
    )

    // Equip crate-unlocked weapon in Armory (defaults to 0★)
    const eqWpn = equipShopWeapon(shopTestUser, 'wpn_plasma_lance')
    assert.equal(eqWpn.success, true)
    assert.equal(eqWpn.state.equippedWeaponId, 'wpn_plasma_lance')
    assert.equal(eqWpn.state.equippedWeaponStars, 0)

    // Equip 3 accessories cleanly; 4th rejected until one is unequipped
    assert.equal(toggleEquipAccessory(shopTestUser, 'acc_chrono_accelerator').success, true)
    assert.equal(toggleEquipAccessory(shopTestUser, 'acc_magnet_array').success, true)
    assert.equal(toggleEquipAccessory(shopTestUser, 'acc_flux_thrusters').success, true)
    const overSlot = toggleEquipAccessory(shopTestUser, fourthAccEntry.item.id)
    assert.equal(overSlot.success, false)
    assert.equal(overSlot.state.equippedAccessoryIds.length, MAX_EQUIPPED_ACCESSORIES)

    // Verify combined stat bonuses from the 3 equipped rotation accessories
    const finalState = getShopAccountState(shopTestUser)
    const bonuses = computeEquippedAccessoryBonuses(
      finalState.equippedAccessoryIds,
      finalState.equippedAccessoryStars
    )
    assert.equal(bonuses.speedMultiplier, 1.3) // 1 + 0.12 (chrono) + 0.18 (flux)
    assert.equal(bonuses.cooldownRateMultiplier, 1.24)
    assert.equal(bonuses.xpMultiplier, 1.15)
    assert.equal(bonuses.magnetRangeMultiplier, 1.9)
    assert.equal(bonuses.bonusCoinChance, 0.25)

    // Loadouts referencing crate-unlocked Shop weapons resolve full primary_upgrade metadata
    const createdLoadout = await createLoadout(
      {
        loadout_name: 'Shop Plasma Spec',
        hero_id: 'hero_02',
        primary_upgrade_id: 'wpn_plasma_lance'
      },
      shopTestUser
    )
    const extended = await getExtendedLoadout(createdLoadout.id)
    assert.ok(extended?.primary_upgrade)
    assert.equal(extended?.primary_upgrade?.name, 'Plasma Lance Mk.II')

    // Shop weapons & Inferno Fireball support Lv 1 -> Lv 5 Overdrive hints and Fireball AoE burn stats
    assert.ok(getUpgradeOverdriveHint('wpn_plasma_lance').includes('LV 5 OVERDRIVE'))
    assert.ok(getUpgradeLevelPerkHint('wpn_celestial_swarm', 3).length > 0)
    assert.ok(getUpgradeLevelPerkHint('upg_21', 1).toLowerCase().includes('burn'))
    assert.ok(getUpgradeOverdriveHint('upg_21').includes('LV 5 OVERDRIVE'))

    const fireballProj = new Projectile({
      type: 'Fireball',
      damage: 32,
      explosionRadius: 72,
      burnRadius: 72,
      burnDuration: 2.65,
      burnDamage: 10
    })
    assert.equal(fireballProj.type, 'Fireball')
    assert.equal(fireballProj.burnRadius, 72)
    assert.equal(fireballProj.burnDuration, 2.65)
    assert.equal(fireballProj.burnDamage, 10)
  })

  it('opens Supply Crates with bad-item risk, rarer high-tier drops, 0★ stacking duplicates, and Armory salvaging', () => {
    const crateUser = `crate_user_${Date.now()}`
    assert.equal(SUPPLY_CRATES.length, 4)

    const salvageCrate = getSupplyCrateById('crate_salvage')!
    const apexCrate = getSupplyCrateById('crate_apex')!

    // Scarcity order: high-tier drops are much rarer than common/bad drops on salvage crates, and apex has higher rare+ odds
    const salvageBadWeight = (salvageCrate.rarityWeights.scrap || 0) + (salvageCrate.rarityWeights.faulty || 0)
    const salvageHighWeight =
      (salvageCrate.rarityWeights.rare || 0) +
      (salvageCrate.rarityWeights.epic || 0) +
      (salvageCrate.rarityWeights.legendary || 0)
    const apexHighWeight =
      (apexCrate.rarityWeights.rare || 0) +
      (apexCrate.rarityWeights.epic || 0) +
      (apexCrate.rarityWeights.legendary || 0) +
      (apexCrate.rarityWeights.mythic || 0)

    assert.ok(salvageBadWeight > 0.45)
    assert.ok(salvageHighWeight < 0.1)
    assert.ok(apexHighWeight > salvageHighWeight)

    assert.equal(pickRarityFromCrate(salvageCrate, 0.05), 'scrap')
    assert.equal(pickRarityFromCrate(salvageCrate, 0.9995), 'legendary')

    creditShopCoins(crateUser, 1500)

    // Deterministic roll 1: roll into Scrap gear (bad item) at 0★
    const rollsBad = [0.05, 0.6]
    let idxBad = 0
    const badResult = openSupplyCrate(crateUser, 'crate_salvage', () => rollsBad[idxBad++] ?? 0)
    assert.equal(badResult.success, true)
    assert.equal(badResult.rarity, 'scrap')
    assert.equal(badResult.stars, 0)
    assert.equal(badResult.newCount, 1)
    assert.equal(badResult.isBadGear, true)
    assert.equal(isBadGearRarity(badResult.rarity!), true)
    assert.equal(badResult.isDuplicate, false)
    assert.ok(badResult.item)

    // Deterministic roll 2: rolling exact same scrap item stacks 0★ count to 2 for fusion
    let idxDup = 0
    const dupResult = openSupplyCrate(crateUser, 'crate_salvage', () => rollsBad[idxDup++] ?? 0)
    assert.equal(dupResult.success, true)
    assert.equal(dupResult.isDuplicate, true)
    assert.equal(dupResult.stars, 0)
    assert.equal(dupResult.newCount, 2)
    assert.equal(dupResult.totalOwnedCount, 2)
    assert.equal(dupResult.refundCoins, 0)

    // Deterministic roll 3: Apex crate roll in [0.955, 0.99) yields Legendary gear
    const rollsLegend = [0.97, 0.1]
    let idxLeg = 0
    const legendResult = openSupplyCrate(crateUser, 'crate_apex', () => rollsLegend[idxLeg++] ?? 0)
    assert.equal(legendResult.success, true)
    assert.equal(legendResult.rarity, 'legendary')
    assert.equal(legendResult.isBadGear, false)

    // Check negative accessory penalty & salvage 1 copy at a time from stack
    const badAccBonuses = computeEquippedAccessoryBonuses(['acc_lead_boots'])
    assert.ok(badAccBonuses.speedMultiplier < 1)

    const beforeSalvageBalance = getShopAccountState(crateUser).balance
    const salvageOne = salvageShopItem(crateUser, badResult.item!.id, 0)
    assert.equal(salvageOne.success, true)
    assert.equal(salvageOne.newCount, 1)
    assert.equal(salvageOne.refundCoins, badResult.item!.salvageValue)
    assert.equal(salvageOne.state.balance, beforeSalvageBalance + badResult.item!.salvageValue)
    assert.equal(salvageOne.state.ownedIds.includes(badResult.item!.id), true)

    const salvageTwo = salvageShopItem(crateUser, badResult.item!.id, 0)
    assert.equal(salvageTwo.success, true)
    assert.equal(salvageTwo.newCount, 0)
    assert.equal(salvageTwo.state.ownedIds.includes(badResult.item!.id), false)
  })

  it('stacks multiple gear copies starting at 0★ and fuses them in Armory Forge up to 5★', () => {
    const forgeUser = `forge_user_${Date.now()}`
    assert.equal(MAX_GEAR_STARS, 5)
    assert.equal(FUSION_COPIES_REQUIRED, 2)

    // Give enough coins for 32 crate pulls of Standard Alloy Vest (32 * 95 = 3040)
    creditShopCoins(forgeUser, 12000)

    // Collect 32 copies of acc_alloy_vest (0★) via deterministic Salvage Crate rolls (0.6 -> common, 0.9 -> acc_alloy_vest)
    const alloySeq = [0.6, 0.9]
    for (let i = 0; i < 32; i++) {
      let sIdx = 0
      const dropRes = openSupplyCrate(forgeUser, 'crate_salvage', () => alloySeq[sIdx++] ?? 0)
      assert.equal(dropRes.success, true)
      assert.equal(dropRes.item?.id, 'acc_alloy_vest')
    }

    const beforeForge = getShopAccountState(forgeUser)
    assert.equal(getStackCount(beforeForge, 'acc_alloy_vest', 0), 32)
    assert.equal(getTotalStackCount(beforeForge, 'acc_alloy_vest'), 32)

    // Equip 0★ Alloy Vest before fusing to verify equipped star tier auto-promotes during fusion
    assert.equal(toggleEquipAccessory(forgeUser, 'acc_alloy_vest', 0).success, true)
    assert.equal(getShopAccountState(forgeUser).equippedAccessoryStars['acc_alloy_vest'], 0)

    // Cascade fusions: 32x 0★ -> 16x 1★ -> 8x 2★ -> 4x 3★ -> 2x 4★ -> 1x 5★
    let countForTier = 16
    for (let star = 0; star < MAX_GEAR_STARS; star++) {
      for (let f = 0; f < countForTier; f++) {
        const fuseRes = fuseGearStacks(forgeUser, 'acc_alloy_vest', star)
        assert.equal(fuseRes.success, true)
        assert.equal(fuseRes.fromStars, star)
        assert.equal(fuseRes.toStars, star + 1)
      }
      countForTier = countForTier / 2
    }

    const afterFiveStar = getShopAccountState(forgeUser)
    assert.equal(getStackCount(afterFiveStar, 'acc_alloy_vest', 5), 1)
    assert.equal(getTotalStackCount(afterFiveStar, 'acc_alloy_vest'), 1)
    assert.equal(afterFiveStar.equippedAccessoryStars['acc_alloy_vest'], 5)

    // Cannot fuse past 5★ or when fewer than 2 copies remain
    const maxFuseFail = fuseGearStacks(forgeUser, 'acc_alloy_vest', 5)
    assert.equal(maxFuseFail.success, false)

    // Verify 5★ accessory stat scaling (+100% HP: 15 -> 30 Max HP) propagates to combat bonuses
    const vest = getShopAccessoryById('acc_alloy_vest')!
    const vest5Stats = getStarScaledAccessoryBonuses(vest, 5)
    assert.equal(vest5Stats.bonusHp, 30)
    const fiveStarBonuses = computeEquippedAccessoryBonuses(
      afterFiveStar.equippedAccessoryIds,
      afterFiveStar.equippedAccessoryStars
    )
    assert.equal(fiveStarBonuses.bonusHp, 30)

    // Verify Crate Weapon stacking + fusion (2 copies of Plasma Lance -> 1★) and stat scaling
    const crateRolls = [0.65, 0.01, 0.65, 0.01]
    let rIdx = 0
    openSupplyCrate(forgeUser, 'crate_tactical', () => crateRolls[rIdx++] ?? 0)
    openSupplyCrate(forgeUser, 'crate_tactical', () => crateRolls[rIdx++] ?? 0)
    assert.equal(getStackCount(getShopAccountState(forgeUser), 'wpn_plasma_lance', 0), 2)

    assert.equal(equipShopWeapon(forgeUser, 'wpn_plasma_lance', 0).success, true)
    const fuseWeapon = fuseGearStacks(forgeUser, 'wpn_plasma_lance', 0)
    assert.equal(fuseWeapon.success, true)
    assert.equal(fuseWeapon.toStars, 1)
    assert.equal(fuseWeapon.state.equippedWeaponStars, 1)

    const plasma = getShopWeaponById('wpn_plasma_lance')!
    const baseStats = getStarScaledWeaponStats(plasma, 0)
    const fiveStarWpnStats = getStarScaledWeaponStats(plasma, 5)
    assert.ok(fiveStarWpnStats.damage >= baseStats.damage * 2)
    assert.ok(fiveStarWpnStats.cooldown_s < baseStats.cooldown_s)

    const upgradeRows = shopWeaponsAsUpgrades({ wpn_plasma_lance: 5 })
    const scaledRow = upgradeRows.find((u) => u.id === 'wpn_plasma_lance')!
    assert.equal(scaledRow.damage, fiveStarWpnStats.damage)

    // Inventory stack entries list both 5★ Alloy Vest and 1★ Plasma Lance
    const inv = getInventoryStacks(fuseWeapon.state)
    assert.ok(inv.some((e) => e.itemId === 'acc_alloy_vest' && e.stars === 5 && e.count === 1))
    assert.ok(inv.some((e) => e.itemId === 'wpn_plasma_lance' && e.stars === 1 && e.count === 1))
  })

  it('batch-fuses all cascading Armory gear stacks with fuseAllGearStacks and promotes equipped stars', () => {
    const batchUser = `fuse_all_user_${Date.now()}`

    // Empty inventory cannot fuse
    assert.equal(countPossibleFusions(getShopAccountState(batchUser)), 0)
    const emptyRes = fuseAllGearStacks(batchUser)
    assert.equal(emptyRes.success, false)
    assert.equal(emptyRes.totalFusions, 0)

    // Seed 5x 0★ Plasma Lance (cascades: 4x -> 2x 1★ -> 1x 2★, leaving 1x 0★ + 1x 2★ = 3 fusions)
    // plus 4x 0★ Alloy Vest (cascades: 4x -> 2x 1★ -> 1x 2★ = 3 fusions)
    // plus 1x 0★ Chrono Accelerator (not fusable = 0 fusions)
    grantShopGearItem(batchUser, 'wpn_plasma_lance', 0, 5)
    grantShopGearItem(batchUser, 'acc_alloy_vest', 0, 4)
    grantShopGearItem(batchUser, 'acc_chrono_accelerator', 0, 1)

    assert.equal(equipShopWeapon(batchUser, 'wpn_plasma_lance', 0).success, true)
    assert.equal(toggleEquipAccessory(batchUser, 'acc_alloy_vest', 0).success, true)

    assert.equal(countPossibleFusions(getShopAccountState(batchUser)), 6)

    const res = fuseAllGearStacks(batchUser)
    assert.equal(res.success, true)
    assert.equal(res.totalFusions, 6)
    assert.equal(res.itemsUpgraded.length, 2)

    assert.equal(getStackCount(res.state, 'wpn_plasma_lance', 0), 1)
    assert.equal(getStackCount(res.state, 'wpn_plasma_lance', 1), 0)
    assert.equal(getStackCount(res.state, 'wpn_plasma_lance', 2), 1)
    assert.equal(getStackCount(res.state, 'acc_alloy_vest', 0), 0)
    assert.equal(getStackCount(res.state, 'acc_alloy_vest', 2), 1)
    assert.equal(getStackCount(res.state, 'acc_chrono_accelerator', 0), 1)

    // Equipped weapon and accessory promote automatically to highest resulting star tier
    assert.equal(res.state.equippedWeaponStars, 2)
    assert.equal(res.state.equippedAccessoryStars['acc_alloy_vest'], 2)
    assert.equal(countPossibleFusions(res.state), 0)
  })

  it('caps waves at Wave 15, anchors Final Boss in upper center, fires closing side lasers past half screen, tracking attacks, and bullet hell', () => {
    assert.equal(WAVE_CONFIG.MAX_WAVE, 15)
    assert.equal(WAVE_CONFIG.MAX_NORMAL_WAVE, 15)
    assert.equal(WaveManager.isBossWave(15), true)

    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 980, y: 1120, hero })
    const bossTemplate = enemies.find((e) => e.id === 'ene_04')!
    const arenaBounds: BossArenaBounds = { left: 360, top: 640, width: 1280, height: 720 }
    const anchorPos = { x: arenaBounds.left + arenaBounds.width / 2, y: arenaBounds.top + 195 }

    const finalBoss = new Enemy({
      x: anchorPos.x - 46,
      y: anchorPos.y - 46,
      enemyData: bossTemplate,
      target: player,
      isBoss: true,
      isStationaryBoss: true,
      isFinalBoss: true,
      anchorPos,
      arenaBounds
    })
    finalBoss.isSpawning = false

    // Stationary boss stays anchored in upper center even after collision resolution & movement ticks
    const collidingAdd = new Enemy({
      x: anchorPos.x - 15,
      y: anchorPos.y - 15,
      enemyData: enemies[0],
      target: player
    })
    collidingAdd.isSpawning = false
    resolveEnemyCollisions([finalBoss, collidingAdd], 2000, 4)
    assert.equal(Math.round(finalBoss.getCenter().x), anchorPos.x)
    assert.equal(Math.round(finalBoss.getCenter().y), anchorPos.y)

    finalBoss.specialCooldown = 0.05
    finalBoss.update(0.1, player)
    assert.ok(
      Math.abs(finalBoss.getCenter().x - anchorPos.x) < 1 &&
        Math.abs(finalBoss.getCenter().y - anchorPos.y) <= 4,
      'Wave 15 Final Boss must remain anchored at the upper center of the screen'
    )

    // First auto-selected special is closing_side_lasers reaching half way across the screen (0.5)
    assert.equal(finalBoss.telegraphs.length, 1)
    const firstTelegraph = finalBoss.telegraphs[0]
    assert.equal(firstTelegraph.kind, 'closing_side_lasers')
    assert.equal(firstTelegraph.hasTriggered, false)
    assert.equal(firstTelegraph.closingReachRatio, 0.5)
    assert.ok(firstTelegraph.safeRect)

    // Verify all 3 closing side laser modes ('left', 'right', 'pincer') stop at half screen (50%) & hit inside beam
    const sideModes: ClosingSideLaserMode[] = ['left', 'right', 'pincer']
    for (const mode of sideModes) {
      const atk = finalBoss.spawnTelegraphedAttack('closing_side_lasers', undefined, mode)!
      assert.equal(atk.kind, 'closing_side_lasers')
      assert.equal(atk.sideMode, mode)
      assert.equal(atk.closingReachRatio, 0.5)

      const trackRects = getClosingSideLaserTrackRects(atk)
      assert.ok(trackRects.length >= 1)
      for (const tr of trackRects) {
        assert.equal(tr.width, arenaBounds.width * 0.5, `${mode} laser track must extend half way across screen`)
      }

      // Advance to full laser sweep
      atk.hasTriggered = true
      atk.activeTimer = atk.activeDuration * 0.85
      const activeRects = getClosingSideLaserRects(atk)
      assert.equal(activeRects[0].width, arenaBounds.width * 0.5)

      // Player standing inside the swept half-screen beam gets hit; player inside safeRect dodges cleanly
      const laserZone = activeRects[0]
      const hitTarget = {
        x: laserZone.x + laserZone.width * 0.75,
        y: laserZone.y + laserZone.height * 0.5,
        radius: player.width / 2
      }
      const sr = atk.safeRect!
      const safeTarget = {
        x: sr.x + sr.width * 0.5,
        y: sr.y + sr.height * 0.5,
        radius: player.width / 2
      }
      assert.equal(checkBossTelegraphHit(atk, hitTarget), true)
      assert.equal(checkBossTelegraphHit(atk, safeTarget), false)
    }

    // Verify closing_side_lasers re-arms hit flag after cooldown while active
    finalBoss.telegraphs = [firstTelegraph]
    firstTelegraph.hasTriggered = true
    firstTelegraph.hasDamagedPlayer = true
    firstTelegraph.hitCooldown = 0
    finalBoss.update(0.6, player)
    assert.equal(firstTelegraph.hasDamagedPlayer, false, 'closing_side_lasers should re-arm after 0.55s hitCooldown')

    // Verify player-following tracking_strikes spawns sequential reticles at player's updated footsteps
    finalBoss.telegraphs = []
    const trackingAtk = finalBoss.spawnTelegraphedAttack('tracking_strikes')!
    assert.equal(trackingAtk.kind, 'tracking_strikes')
    assert.equal(trackingAtk.trackingBlasts?.length, 1)
    player.x += 220
    player.y += 90
    finalBoss.update(0.1, player)
    finalBoss.update(0.55, player)
    assert.ok((trackingAtk.trackingBlasts?.length ?? 0) >= 2, 'tracking_strikes must spawn follow-up blasts at new player coords')
    const newestBlast = trackingAtk.trackingBlasts![trackingAtk.trackingBlasts!.length - 1]
    assert.ok(Math.abs(newestBlast.x - player.getCenter().x) < 20)

    // Verify player-following pursuit_beam tracks initially, then locks aim 0.3s before firing and stays locked
    finalBoss.telegraphs = []
    player.x = anchorPos.x - 320
    player.y = anchorPos.y + 300
    const pursuitAtk = finalBoss.spawnTelegraphedAttack('pursuit_beam')!
    const initialBeamAngle = pursuitAtk.angle!
    player.x = anchorPos.x + 320
    finalBoss.update(0.4, player)
    assert.notEqual(pursuitAtk.angle, initialBeamAngle, 'pursuit_beam must track player during early windup')

    // Advance into the final 0.3s lock-in window and move player to opposite side -> angle must stay locked
    pursuitAtk.chargeTimer = pursuitAtk.chargeDuration - 0.28
    const lockedAngleBeforeFire = pursuitAtk.angle!
    player.x = anchorPos.x - 420
    finalBoss.update(0.2, player)
    assert.equal(pursuitAtk.angle, lockedAngleBeforeFire, 'pursuit_beam must stop tracking 0.3s before firing')

    // Trigger active fire and move player again -> angle must stay locked while firing
    finalBoss.update(0.15, player)
    assert.equal(pursuitAtk.hasTriggered, true)
    assert.equal(pursuitAtk.angle, lockedAngleBeforeFire, 'pursuit_beam must remain locked once firing')

    // Verify bullet_hell emits dense spiral projectile curtains
    finalBoss.telegraphs = []
    finalBoss.projectiles = []
    const bulletHellAtk = finalBoss.spawnTelegraphedAttack('bullet_hell')!
    assert.equal(bulletHellAtk.kind, 'bullet_hell')
    finalBoss.update(1.0, player)
    finalBoss.update(0.5, player)
    assert.ok(finalBoss.projectiles.length >= 20, 'bullet_hell must emit multi-spoke projectile curtains')

    // Verify Wave 15 shoot rotation includes homing seeker orbs
    finalBoss.telegraphs = []
    finalBoss.projectiles = []
    finalBoss.attackPatternIndex = 0
    finalBoss.shootCooldown = 0
    finalBoss.update(0.05, player)
    const homingOrb = finalBoss.projectiles.find((p) => (p.homingTurnRate ?? 0) > 0)
    assert.ok(
      homingOrb,
      'Wave 15 boss must fire homing seeker orbs that curve toward the player'
    )
    const initialDirX = homingOrb.direction.x
    const initialDirY = homingOrb.direction.y
    player.x = anchorPos.x - 420
    player.y = anchorPos.y + 420
    finalBoss.update(0.25, player)
    assert.ok(
      homingOrb.direction.x !== initialDirX || homingOrb.direction.y !== initialDirY,
      'Homing seeker orb trajectory must steer toward the player position'
    )
  })

  it('offers the five campaign apex encounters in boss practice without changing area unlock rules', () => {
    assert.equal(BOSS_PRACTICE_ENCOUNTERS.length, 5)
    assert.deepEqual(
      BOSS_PRACTICE_ENCOUNTERS.map(({ areaId, wave }) => [areaId, wave]),
      [
        ['carbon_sector', 15],
        ['astral_citadel', 15],
        ['astral_citadel', 20],
        ['molten_starforge', 15],
        ['molten_starforge', 20]
      ]
    )
    assert.equal(getBossPracticeEncounter('astral-scourge')?.name, 'Astral Scourge')
    assert.equal(getBossPracticeEncounter('not-a-boss'), undefined)
    assert.equal(isAreaUnlocked('astral_citadel', { wave_15_cleared: false }), false)
    assert.equal(isAreaUnlocked('molten_starforge', { area_2_wave20_cleared: false }), false)
  })

  it('defines three areas and unlocks them through their final-boss victories', async () => {
    assert.equal(GAME_AREAS.length, 3)
    const area1 = getAreaById('carbon_sector')
    const area2 = getAreaById('astral_citadel')
    const area3 = getAreaById('molten_starforge')
    assert.equal(area1.id, 'carbon_sector')
    assert.equal(area2.id, 'astral_citadel')
    assert.notEqual(area1.floorColor, area2.floorColor)
    assert.equal(area2.unlockWaveRequirement, 15)
    assert.ok(area2.coinBonusMultiplier > 1)
    assert.equal(area3.maxWave, 20)
    assert.equal(area3.unlockWaveRequirement, 20)
    assert.equal(area3.coinBonusPercent, 75)
    assert.equal(area3.coinBonusMultiplier, 1.75)
    assert.ok(area3.enemyHpMultiplier > area2.enemyHpMultiplier)

    const areaUser = `area_user_${Date.now()}`
    const freshTelemetry = getLocalPlayerTelemetry(areaUser)
    assert.equal(isAreaUnlocked('carbon_sector', freshTelemetry), true)
    assert.equal(isAreaUnlocked('astral_citadel', freshTelemetry), false)

    // Reaching Wave 15 and losing must keep Area 2 locked
    await submitScore({
      userId: areaUser,
      playerName: 'AreaTester',
      survivalSeconds: 470,
      coinsCollected: 80,
      enemiesDefeated: 120,
      damageFreeWaveStreak: 1,
      waveReached: 15,
      victory: false,
      heroUsed: 'hero_01'
    })
    const afterLoss = getLocalPlayerTelemetry(areaUser)
    assert.equal(afterLoss.highest_wave, 15)
    assert.equal(afterLoss.wave_15_cleared, false)
    assert.equal(isAreaUnlocked('astral_citadel', afterLoss), false)

    // Beating Wave 15 (victory: true) unlocks Area 2
    await submitScore({
      userId: areaUser,
      playerName: 'AreaTester',
      survivalSeconds: 510,
      coinsCollected: 150,
      enemiesDefeated: 180,
      damageFreeWaveStreak: 2,
      waveReached: 15,
      victory: true,
      heroUsed: 'hero_01'
    })
    const afterVictory = getLocalPlayerTelemetry(areaUser)
    assert.equal(afterVictory.wave_15_cleared, true)
    assert.equal(afterVictory.boss_victories, 1)
    assert.equal(isAreaUnlocked('astral_citadel', afterVictory), true)
    assert.equal(isAreaUnlocked('molten_starforge', afterVictory), false)

    await submitScore({
      userId: areaUser,
      playerName: 'AreaTester',
      survivalSeconds: 820,
      coinsCollected: 550,
      enemiesDefeated: 420,
      damageFreeWaveStreak: 4,
      waveReached: 20,
      victory: true,
      areaId: 'astral_citadel',
      heroUsed: 'hero_01'
    })
    const afterAreaTwoFinal = getLocalPlayerTelemetry(areaUser)
    assert.equal(afterAreaTwoFinal.area_2_wave20_cleared, true)
    assert.equal(isAreaUnlocked('molten_starforge', afterAreaTwoFinal), true)
    const afterAreaThreeFinal = recordAreaCompletion('molten_starforge', areaUser)
    assert.equal(afterAreaThreeFinal.area_3_wave20_cleared, true)
  })

  it('populates Area 2 with 5 distinct enemies including slow tanky AoE-indicator mini-boss', async () => {
    const a2Enemies = getAreaEnemies('astral_citadel')
    assert.equal(a2Enemies.length, 5)
    assert.equal(AREA_TWO_ENEMIES.length, 5)

    const [tankSwarm, fastSwarm, rangedOne, rangedTwo, miniBoss] = a2Enemies
    const standardSwarm = enemies.find((e) => e.id === 'ene_01')!

    // 1. Slower, tankier swarmer vs faster, slightly weaker swarmer
    assert.ok(tankSwarm.hp > standardSwarm.hp, 'Area 2 tank swarmer must be tankier than Spore Zombie')
    assert.ok(tankSwarm.speed < standardSwarm.speed, 'Area 2 tank swarmer must be slower than Spore Zombie')
    assert.ok(fastSwarm.speed > tankSwarm.speed, 'Area 2 fast swarmer must be much faster than tank swarmer')
    assert.ok(fastSwarm.hp < tankSwarm.hp, 'Area 2 fast swarmer must be weaker than tank swarmer')

    // 2. Two distinct ranged enemies shoot projectiles at player
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 800, y: 800, hero })

    const r1 = new Enemy({ x: 1020, y: 800, enemyData: rangedOne, target: player })
    r1.isSpawning = false
    r1.shootCooldown = 0
    r1.update(0.05, player)
    assert.equal(r1.canShoot, true)
    assert.equal(r1.projectiles.length, 1, 'Prism Bolt Weaver should fire focused single crystal bolt')

    const r2 = new Enemy({ x: 1020, y: 800, enemyData: rangedTwo, target: player })
    r2.isSpawning = false
    r2.shootCooldown = 0
    r2.update(0.05, player)
    assert.equal(r2.canShoot, true)
    assert.equal(r2.projectiles.length, 3, 'Astral Arcanist should fire 3-orb fanned projectile spread')

    // 3. Slow tanky mini-boss launches AoE projectile with ground landing indicator so player can dodge
    assert.ok(miniBoss.hp >= 240, 'Mini-boss must be tanky')
    assert.ok(miniBoss.speed < tankSwarm.speed, 'Mini-boss must be slow')

    const warden = new Enemy({ x: 1120, y: 800, enemyData: miniBoss, target: player })
    warden.isSpawning = false
    warden.isBoss = false
    assert.equal(warden.isMiniBoss, true)
    assert.equal(warden.launchesAoeProjectiles, true)

    warden.aoeCooldown = 0.02
    warden.update(0.05, player)
    assert.equal(warden.aoeProjectiles.length, 1, 'Mini-boss must launch an AoE mortar projectile')

    const aoe = warden.aoeProjectiles[0]
    assert.equal(aoe.hasDetonated, false)
    assert.ok(aoe.radius >= 80, 'AoE indicator radius should be clearly visible')
    assert.ok(aoe.flightDuration >= 1.2, 'AoE flight duration must give player time to dodge')

    const playerInsideZone = { x: aoe.targetX, y: aoe.targetY, radius: player.width / 2 }
    const playerDodged = { x: aoe.targetX + aoe.radius + 70, y: aoe.targetY, radius: player.width / 2 }
    assert.equal(checkEnemyAoeHit(aoe, playerInsideZone), true)
    assert.equal(checkEnemyAoeHit(aoe, playerDodged), false)

    // Advance past flightDuration -> mortar lands and detonates
    warden.update(aoe.flightDuration + 0.05, player)
    assert.equal(aoe.hasDetonated, true)

    // 4. Area 2 wave spawning selects all 5 archetypes cleanly & respects caps
    assert.equal(getAreaMiniBossCap(2), 0)
    assert.equal(getAreaMiniBossCap(3), 1)
    assert.equal(getAreaMiniBossCap(8), 2)

    assert.equal(
      selectAreaEnemyTemplateForWave('astral_citadel', 1, { roll: 0.2 }).template.id,
      'ene_a2_01'
    )
    assert.equal(
      selectAreaEnemyTemplateForWave('astral_citadel', 1, { roll: 0.8 }).template.id,
      'ene_a2_02'
    )
    assert.equal(
      selectAreaEnemyTemplateForWave('astral_citadel', 2, { roll: 0.85, subRoll: 0.2, canSpawnRanged: true }).template.id,
      'ene_a2_03'
    )
    assert.equal(
      selectAreaEnemyTemplateForWave('astral_citadel', 2, { roll: 0.85, subRoll: 0.8, canSpawnRanged: true }).template.id,
      'ene_a2_04'
    )
    assert.equal(
      selectAreaEnemyTemplateForWave('astral_citadel', 3, { roll: 0.95, canSpawnMiniBoss: true }).template.id,
      'ene_a2_05'
    )

    // 5. Codex enemy database lists Area 1 (4), Area 2 enemies (5), and Area 2 bosses (4) = 13 entries
    const codexEnemies = await getEnemies()
    assert.ok(codexEnemies.length >= 13)
    for (const a2 of AREA_TWO_ENEMIES) {
      assert.ok(codexEnemies.some((e) => e.id === a2.id))
    }
    for (const b2 of AREA_TWO_BOSSES) {
      assert.ok(codexEnemies.some((e) => e.id === b2.id))
    }
  })

  it('deploys Area 4 AoE bombardiers, distant continuum weavers, and the Hourglass Tyrant mini-boss', () => {
    const bombardier = AREA_FOUR_ENEMIES.find((enemy) => enemy.id === 'ene_a4_07')!
    const weaver = AREA_FOUR_ENEMIES.find((enemy) => enemy.id === 'ene_a4_08')!
    const tyrant = AREA_FOUR_ENEMIES.find((enemy) => enemy.id === 'ene_a4_09')!
    assert.ok(bombardier && weaver && tyrant)
    assert.equal(bombardier.category, 'Ranged Caster')
    assert.equal(weaver.category, 'Ranged Sniper')
    assert.equal(tyrant.category, 'Mini-Boss')

    assert.equal(
      selectAreaEnemyTemplateForWave('chronos_singularity', 6, { roll: 0.7, subRoll: 0.8 })
        .template.id,
      'ene_a4_07'
    )
    assert.equal(
      selectAreaEnemyTemplateForWave('chronos_singularity', 6, { roll: 0.7, subRoll: 0.95 })
        .template.id,
      'ene_a4_08'
    )
    const tyrantPick = selectAreaEnemyTemplateForWave('chronos_singularity', 6, {
      roll: 0.9,
      subRoll: 0.9,
      canSpawnMiniBoss: true
    })
    assert.equal(tyrantPick.template.id, 'ene_a4_09')
    assert.equal(tyrantPick.isMiniBoss, true)

    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 500, y: 500, hero })

    const bombardierEnemy = new Enemy({
      x: 900,
      y: 900,
      enemyData: bombardier,
      target: player
    })
    assert.equal(bombardierEnemy.launchesAoeProjectiles, true)
    assert.equal(bombardierEnemy.movementPattern, 'flee')
    assert.equal(bombardierEnemy.fleeMinDistance, 260)

    const weaverEnemy = new Enemy({ x: 900, y: 900, enemyData: weaver, target: player })
    assert.equal(weaverEnemy.width, 96)
    assert.equal(weaverEnemy.movementPattern, 'flee')
    assert.equal(weaverEnemy.minionSpawnInterval > 0, true)
    weaverEnemy.isSpawning = false
    weaverEnemy.minionSpawnCooldown = 0
    weaverEnemy.update(0.1, player)
    assert.equal(weaverEnemy.consumePendingMinionSpawns(), 1)
    assert.equal(weaverEnemy.consumePendingMinionSpawns(), 0)

    const tyrantEnemy = new Enemy({ x: 900, y: 900, enemyData: tyrant, target: player })
    assert.equal(tyrantEnemy.isMiniBoss, true)
    assert.equal(tyrantEnemy.launchesAoeProjectiles, true)
    assert.equal(tyrantEnemy.width, 74)
  })

  it('builds the 20-wave Molten Starforge with stronger rewards and a Wave 20 finale', () => {
    assert.equal(AREA_THREE_MAX_WAVE, 20)
    assert.equal(getAreaMaxWave('molten_starforge'), 20)
    assert.equal(getAreaEnemies('molten_starforge').length, 6)
    assert.equal(AREA_THREE_BOSSES.length, 4)
    assert.equal(getAreaBossTemplateForWave('molten_starforge', 15).id, 'boss_a3_15')
    assert.equal(
      getAreaBossTemplateForWave('molten_starforge', 20).id,
      MOLTEN_STARFORGE_FINAL_BOSS_ID
    )
    assert.equal(getAreaBossTemplateForWave('molten_starforge', 20).name, 'Inferno Champion')
    assert.equal(MOLTEN_STARFORGE_FINAL_BOSS_ID, 'boss_a3_20')
    assert.equal(getAreaFinalBossHp('molten_starforge'), 2250000)
    assert.equal(
      getAreaFinalBossHp('molten_starforge') *
        getWave15BossCombatProfile('molten_starforge').hpMultiplier,
      12375000
    )
    assert.equal(getWave15BossCombatProfile('molten_starforge').totalPhases, 2)
    assert.equal(getWave15BossCombatProfile('molten_starforge').damageReduction, 0.38)
    const areaThreeEnemyIds = AREA_THREE_ENEMIES.map((enemy) => enemy.id)
    assert.equal(new Set(areaThreeEnemyIds).size, AREA_THREE_ENEMIES.length)
    assert.ok(areaThreeEnemyIds.every((id) => id.startsWith('ene_a3_')))
    assert.ok(areaThreeEnemyIds.every((id) => !AREA_TWO_ENEMIES.some((enemy) => enemy.id === id)))
    assert.ok(areaThreeEnemyIds.every((id) => !enemies.some((enemy) => enemy.id === id)))
    for (let wave = 1; wave <= AREA_THREE_MAX_WAVE; wave++) {
      for (const roll of [0, 0.2, 0.5, 0.8, 0.999]) {
        const selected = selectAreaEnemyTemplateForWave('molten_starforge', wave, {
          roll,
          subRoll: 0.75,
          canSpawnMiniBoss: true
        })
        assert.ok(
          areaThreeEnemyIds.includes(selected.template.id),
          `Wave ${wave} must use a unique Starforge enemy, got ${selected.template.id}`
        )
      }
    }
    const inferoCutscene = getAreaFinalBossCutsceneTheme('molten_starforge')
    assert.equal(inferoCutscene.durationSeconds, 8.2)
    assert.equal(inferoCutscene.warningCriticalText, 'THE FIRST FIRE TAKES FLIGHT')
    assert.equal(getInferoChampionAttackKind(1, 0), 'inferno_spear_volley')
    assert.equal(getInferoChampionAttackKind(2, 3), 'inferno_spear_volley')
    assert.equal(getInferoChampionAttackKind(3, 3), getInferoChampionAttackKind(2, 3))
    for (const phase of [1, 2]) {
      const cycle = Array.from({ length: phase === 2 ? 9 : 7 }, (_, index) =>
        getInferoChampionAttackKind(phase, index)
      )
      assert.deepEqual(
        new Set(cycle),
        new Set([
          'tracking_strikes',
          'inferno_spear_volley',
          'infero_spinning_lattice',
          'infero_underflame_swoops',
          'infero_aimed_ram',
          'infero_rebound_lances',
          ...(phase === 2 ? ['infero_orbiting_lances', 'infero_spear_cascade'] : [])
        ])
      )
      assert.equal(cycle.filter((kind) => kind === 'infero_aimed_ram').length, 2)
      assert.ok(cycle.every((kind, index) =>
        kind !== 'infero_aimed_ram' ||
        cycle[(index + 1) % cycle.length] !== 'infero_aimed_ram'
      ))
    }
    assert.equal(getAreaThreeBossBuff(15).damageReduction, 0.42)
    assert.equal(shouldSpawnRegularEnemiesInWave(15, false, false, 'molten_starforge'), false)
    assert.equal(shouldSpawnRegularEnemiesInWave(20, false, false, 'molten_starforge'), false)

    const leviathan = selectAreaEnemyTemplateForWave('molten_starforge', 10, {
      roll: 0.99,
      subRoll: 0.75,
      canSpawnMiniBoss: true
    })
    assert.equal(leviathan.template.id, 'ene_a3_06')
    assert.equal(leviathan.isMiniBoss, true)
    assert.equal(AREA_THREE_UPGRADES.length, 6)
    assert.ok(getWave15CutsceneTheme('molten_starforge').kind === 'w15_starforge')
    assert.equal(getWave15BossAttackKind('primordial_starforge', 1, 0), 'pursuit_beam')
    assert.equal(getWave15BossAttackKind('primordial_starforge', 3, 0), 'singularity_grid')
  })

  it('gives every minor boss its own phased signature attack cycle', () => {
    assert.equal(getCommanderBossAttackKind('ene_04', 1, 0), 'aegis_siege_volley')
    assert.equal(getCommanderBossAttackKind('boss_a2_05', 1, 0), 'prism_shatter_ring')
    assert.equal(getCommanderBossAttackKind('boss_a2_10', 1, 0), 'vortex_gravity_crush')
    assert.equal(getCommanderBossAttackKind('boss_a3_05', 1, 0), 'bombardment_ring')
    assert.equal(getCommanderBossAttackKind('boss_a3_10', 1, 0), 'orbital_slam')
    assert.equal(getCommanderBossAttackKind('boss_a4_05', 1, 0), 'orbital_slam')
    assert.equal(getCommanderBossAttackKind('boss_a4_10', 1, 0), 'mega_laser')

    const minorBossIds = [
      'ene_04',
      'boss_a2_05',
      'boss_a2_10',
      'boss_a3_05',
      'boss_a3_10',
      'boss_a4_05',
      'boss_a4_10'
    ]
    const validKinds = new Set([
      'orbital_slam',
      'mega_laser',
      'bombardment_ring',
      'aegis_siege_volley',
      'prism_shatter_ring',
      'vortex_gravity_crush',
      'tracking_strikes',
      'bullet_hell',
      'rotating_cross_lasers',
      'void_meteor_salvo',
      'singularity_grid',
      'pursuit_beam',
      'cosmic_laser_walls'
    ])
    for (const bossId of minorBossIds) {
      for (const phase of [1, 2, 3]) {
        for (let cycleIndex = 0; cycleIndex < 8; cycleIndex++) {
          const kind = getCommanderBossAttackKind(bossId, phase, cycleIndex)
          assert.ok(validKinds.has(kind), `${bossId} phase ${phase} produced invalid kind ${kind}`)
        }
      }
    }

    assert.notDeepEqual(
      [1, 2, 3, 4].map((i) => getCommanderBossAttackKind('ene_04', 1, i)),
      [1, 2, 3, 4].map((i) => getCommanderBossAttackKind('boss_a2_05', 1, i))
    )
    assert.equal(getCommanderBossAttackKind('unknown_boss', 1, 0), 'orbital_slam')
  })

  it('telegraphs a screen-wide blazing spear barrage and emits fiery trails', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1320,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.shootCooldown = 100
    boss.specialCooldown = 100
    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0

    const initialBossX = boss.getCenter().x
    const attack = boss.spawnTelegraphedAttack('inferno_spear_volley')!
    assert.ok(attack.warningLabel?.startsWith('BLAZING SPEAR BARRAGE //'))
    assert.ok(attack.projectileCount !== undefined && attack.projectileCount >= 18 && attack.projectileCount <= 22)
    assert.equal(attack.projectileLanes?.length, attack.projectileCount)
    assert.equal(attack.gridLines?.length, attack.projectileCount)
    assert.equal(attack.hasTriggered, false)

    const launchDirection = attack.sideMode === 'left' ? -1 : 1
    boss.update(0.05, player)
    assert.ok((boss.getCenter().x - initialBossX) * launchDirection > 0)
    for (let frame = 1; frame < 100 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.ok(Math.abs(boss.getCenter().x - attack.inferoLaunchX!) < 70)
    assert.equal(boss.projectiles.length, 0)
    assert.ok(
      attack.gridLines?.every((line) =>
        attack.sideMode === 'left' ? line.x2 > line.x1 + 1300 : line.x2 < line.x1 - 1300
      )
    )

    for (let spearIndex = 0; spearIndex < attack.projectileCount!; spearIndex++) {
      const shotDelay = attack.projectileLanes![spearIndex].delay
      boss.update(shotDelay + 0.01, player)
      assert.equal(boss.projectiles.length, spearIndex + 1, 'only one spear should launch per interval')
    }
    assert.ok(boss.projectiles.every((projectile) => projectile.isBlazingSpear))
    assert.ok(boss.projectiles.some((projectile) => (projectile.trailParticles?.length ?? 0) > 0))
  })

  it('locks Infero’s ram direction at the player and never tracks during the charge', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0
    boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1450 })

    const attack = boss.spawnTelegraphedAttack('infero_aimed_ram')!
    const initialBossCenter = boss.getCenter()
    const lockedAim = player.getCenter()
    const targetX = attack.ramTargetX!
    const targetY = attack.ramTargetY!
    assert.equal(attack.hasTriggered, false)
    assert.ok(Math.hypot(targetX - initialBossCenter.x, targetY - initialBossCenter.y) > 300)

    player.x = 1700
    player.y = 1500
    for (let frame = 0; frame < 20 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.deepEqual(
      { x: attack.ramAimX, y: attack.ramAimY },
      { x: lockedAim.x, y: lockedAim.y },
      'the warning remains locked to the player position from the start'
    )
    assert.deepEqual(
      { x: attack.ramTargetX, y: attack.ramTargetY },
      { x: targetX, y: targetY },
      'moving the player does not redirect the ram'
    )
    assert.deepEqual(boss.getCenter(), initialBossCenter, 'the boss holds position during the warning')

    for (let frame = 0; frame < 30 && boss.telegraphs.includes(attack); frame++) {
      boss.update(0.05, player)
    }
    const finalBossCenter = boss.getCenter()
    assert.ok(Math.hypot(finalBossCenter.x - targetX, finalBossCenter.y - targetY) < 2)
    assert.ok(finalBossCenter.x >= 0 && finalBossCenter.x <= GAME_ARENA_SIZE)
    assert.ok(finalBossCenter.y >= 0 && finalBossCenter.y <= GAME_ARENA_SIZE)
  })

  it('throws radial Infero lances, stops them, then indicates and launches their aimed return', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0
    boss.shootCooldown = 100
    boss.specialCooldown = 100
    boss.setVisibleWorldBounds({ left: 0, right: 2400, top: 0, bottom: 1800 })

    const attack = boss.spawnTelegraphedAttack('infero_rebound_lances')!
    assert.ok(attack.lanceRoundCount === 2 || attack.lanceRoundCount === 3)
    assert.equal(attack.lanceWaypoints?.length, attack.lanceRoundCount)
    assert.ok(attack.lanceWaypoints!.every((point, index, points) =>
      points.slice(index + 1).every((other) =>
        Math.hypot(point.x - other.x, point.y - other.y) > 100
      )
    ), 'each lance volley should use a distinct arena location')
    for (let frame = 0; frame < 80 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.equal(boss.projectiles.length, 10)
    assert.ok(boss.projectiles.every((projectile) => projectile.inferoLancePhase === 'outbound'))

    for (let frame = 0; frame < 34; frame++) boss.update(0.05, player)
    const stoppedLance = boss.projectiles.find(
      (projectile) => projectile.inferoLancePhase === 'paused' || projectile.inferoLancePhase === 'aiming'
    )
    assert.ok(stoppedLance)
    assert.ok(
      Math.hypot(stoppedLance!.x - attack.lanceWaypoints![0].x, stoppedLance!.y - attack.lanceWaypoints![0].y) >
        300,
      'the radial lances should travel a substantial distance before stopping'
    )
    const aimingLance = boss.projectiles.find(
      (projectile) => projectile.inferoLancePhase === 'aiming'
    )
    assert.ok(aimingLance, 'stopped lances should present a clear aimed indicator')
    assert.equal(aimingLance!.speed, 0)
    const lockedTarget = {
      x: aimingLance!.inferoLanceTargetX,
      y: aimingLance!.inferoLanceTargetY
    }
    const lockedDirection = { ...aimingLance!.direction }
    assert.deepEqual(lockedTarget, player.getCenter())

    player.x += 260
    player.y -= 180
    boss.update(0.05, player)
    assert.deepEqual(
      { x: aimingLance!.inferoLanceTargetX, y: aimingLance!.inferoLanceTargetY },
      lockedTarget,
      'the indicator stays aligned with its locked target during the windup'
    )
    assert.deepEqual(aimingLance!.direction, lockedDirection)

    for (let frame = 0; frame < 30 && aimingLance!.inferoLancePhase !== 'launched'; frame++) {
      boss.update(0.05, player)
    }
    assert.equal(aimingLance!.inferoLancePhase, 'launched')
    assert.ok(aimingLance!.speed >= 700)
    assert.deepEqual(aimingLance!.direction, lockedDirection)

    for (let round = 1; round < attack.lanceRoundCount!; round++) {
      for (
        let frame = 0;
        frame < 100 && (attack.lanceVolleyCount ?? 0) < round + 1;
        frame++
      ) {
        boss.update(0.05, player)
      }
      assert.equal(attack.lanceVolleyCount, round + 1)
      const roundCenter = boss.getCenter()
      const waypoint = attack.lanceWaypoints![round]
      assert.ok(
        Math.hypot(roundCenter.x - waypoint.x, roundCenter.y - waypoint.y) < 4,
        `Infero should reach the next arena location before round ${round + 1}`
      )
    }
  })

  it('orbits Infero’s phase-two lances around the player before locking and launching', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.specialCooldown = 100
    boss.shootCooldown = 100
    boss.setVisibleWorldBounds({ left: 0, right: 2400, top: 0, bottom: 1800 })

    const attack = boss.spawnTelegraphedAttack('infero_orbiting_lances')!
    assert.equal(attack.projectileCount, 8)
    assert.equal(attack.orbitDuration, 2.05)
    assert.equal(attack.hasTriggered, false)
    for (let frame = 0; frame < 30 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.equal(boss.projectiles.length, 8)
    assert.ok(boss.projectiles.every((projectile) =>
      projectile.inferoLancePhase === 'orbiting' && projectile.isBlazingSpear
    ))

    player.x += 45
    player.y -= 30
    boss.update(0.1, player)
    const orbitCenter = player.getCenter()
    const orbitingLance = boss.projectiles[0]
    assert.ok(Math.abs(
      Math.hypot(orbitingLance.x - orbitCenter.x, orbitingLance.y - orbitCenter.y) -
        (attack.orbitRadius ?? 205)
    ) < 2, 'the lance ring follows the player at a readable radius')

    for (let frame = 0; frame < 50 && orbitingLance.inferoLancePhase === 'orbiting'; frame++) {
      boss.update(0.05, player)
    }
    assert.ok(boss.projectiles.every((projectile) => projectile.inferoLancePhase === 'aiming'))
    assert.ok(boss.projectiles.every((projectile) => projectile.speed === 0))
    const lockedTarget = {
      x: orbitingLance.inferoLanceTargetX,
      y: orbitingLance.inferoLanceTargetY
    }
    const lockedDirection = { ...orbitingLance.direction }
    assert.deepEqual(lockedTarget, player.getCenter())

    player.x += 180
    player.y += 120
    boss.update(0.05, player)
    assert.deepEqual(
      { x: orbitingLance.inferoLanceTargetX, y: orbitingLance.inferoLanceTargetY },
      lockedTarget,
      'the aim telegraph stays locked even if the player moves'
    )
    assert.deepEqual(orbitingLance.direction, lockedDirection)

    for (let frame = 0; frame < 20 && orbitingLance.inferoLancePhase !== 'launched'; frame++) {
      boss.update(0.05, player)
    }
    assert.equal(orbitingLance.inferoLancePhase, 'launched')
    assert.ok(orbitingLance.speed >= 860)
  })

  it('reclaims Infero’s spear, throws it across the arena, and fans side spears from its shaft', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.specialCooldown = 100
    boss.shootCooldown = 100
    boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1300 })

    const attack = boss.spawnTelegraphedAttack('infero_spear_cascade')!
    assert.equal(attack.sideSpearCount, 6)
    assert.ok(attack.sideSpearInterval! > 0)
    assert.equal(attack.gridLines?.length, 1)
    assert.equal(checkBossTelegraphHit(attack, {
      x: (attack.gridLines![0].x1 + attack.gridLines![0].x2) / 2,
      y: attack.gridLines![0].y1,
      radius: 15
    }), false, 'the crossing spear path stays a safe warning until the projectile arrives')

    for (let frame = 0; frame < 180 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.ok(
      Math.abs(boss.getCenter().x - attack.inferoLaunchX!) < 50,
      'Infero quickly reaches the edge before throwing'
    )
    const mainSpear = boss.projectiles.find((projectile) => projectile.width === 84)!
    assert.ok(mainSpear)
    assert.equal(mainSpear.inferoSpearShardsRemaining, 6)

    for (let frame = 0; frame < 8 && boss.projectiles.filter((projectile) => projectile.width === 26).length < 2; frame++) {
      boss.update(0.05, player)
    }
    const firstSideSpears = boss.projectiles.filter((projectile) => projectile.width === 26)
    assert.equal(firstSideSpears.length, 2)
    assert.ok(firstSideSpears.every((projectile) =>
      projectile.inferoLancePhase === undefined &&
      projectile.speed === 570 &&
      Math.abs(projectile.direction.y) > 0.99
    ))
    for (let frame = 0; frame < 14; frame++) boss.update(0.05, player)
    assert.equal(
      boss.projectiles.filter((projectile) => projectile.width === 26).length,
      12,
      'six pairs of side spears fire directly without extra aim indicators'
    )
  })

  it('finishes the cross-lane spear when the player blocks its launch point or the viewport changes', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    for (const shiftedViewport of [false, true]) {
      const player = new Player({ x: 900, y: 900, hero })
      const boss = new Enemy({
        x: 1200, y: 900, enemyData: AREA_THREE_BOSSES[3],
        target: player, isBoss: true, isFinalBoss: true
      })
      boss.isSpawning = false
      boss.bossPhase = 2
      boss.specialCooldown = 100
      boss.shootCooldown = 100
      boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1300 })
      const attack = boss.spawnTelegraphedAttack('infero_spear_cascade')!
      player.x = attack.inferoLaunchX! - player.width / 2
      player.y = attack.inferoLaunchY! - player.height / 2
      if (shiftedViewport) {
        boss.setVisibleWorldBounds({ left: 1700, right: 2500, top: 1700, bottom: 2500 })
      }
      for (let frame = 0; frame < 160 && !attack.hasTriggered; frame++) {
        boss.update(0.05, player)
      }
      assert.equal(attack.hasTriggered, true, 'a blocked launch point must not stall the fight')
      if (shiftedViewport) assert.equal(attack.inferoPositionFallback, true)
      assert.ok(boss.projectiles.some((projectile) => projectile.width === 84))
      for (let frame = 0; frame < 160 && boss.telegraphs.includes(attack); frame++) {
        boss.update(0.05, player)
      }
      assert.equal(boss.telegraphs.includes(attack), false, 'the attack releases the boss for its next attack')
      assert.ok(boss.spawnTelegraphedAttack('infero_aimed_ram'))
    }
  })

  it('keeps Infero’s original spinning lances and curved fire grid in Phase 1', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1320, y: 900, enemyData: AREA_THREE_BOSSES[3],
      target: player, isBoss: true, isFinalBoss: true
    })
    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0
    boss.shootCooldown = 0
    boss.specialCooldown = 100
    const view = { left: 600, right: 1400, top: 500, bottom: 1300 }
    boss.setVisibleWorldBounds(view)
    boss.update(0.05, player)
    assert.equal(boss.projectiles.length, 0, 'generic projectile fans must be disabled')
    const attack = boss.spawnTelegraphedAttack('infero_spinning_lattice')!
    assert.equal(attack.spinMode, 'classic_spin')
    assert.equal(attack.beamCount, 2)
    assert.equal(attack.inferoLaunchX, GAME_ARENA_SIZE / 2)
    assert.equal(attack.inferoLaunchY, GAME_ARENA_SIZE / 2)
    assert.equal(attack.gridLines?.length, 2)
    assert.ok(attack.gridLines?.every((laser) => laser.x1 === attack.x && laser.y1 === attack.y))
    assert.ok(attack.length! > 900, 'the original lances span the arena')
    const predictedPaths = getInferoSpinningGridProjectilePaths(
      { x: attack.x, y: attack.y },
      attack.angle!,
      0,
      6,
      275
    )
    assert.equal(predictedPaths.length, 6, 'each curved fireball has an indicator')
    assert.ok(predictedPaths.every((path) => path.length > 10))
    assert.equal(checkBossTelegraphHit(attack, { x: attack.x, y: attack.y, radius: 12 }), false)
    for (let frame = 0; frame < 240 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    assert.ok(Math.abs(boss.getCenter().x - attack.inferoLaunchX!) < 50)
    assert.equal(attack.gridPulseFiring, true, 'the spinning lances become dangerous when the attack starts')
    const startAngle = attack.angle!
    boss.update(0.1, player)
    assert.ok(attack.angle! > startAngle, 'the two lances rotate around the boss')
    const line = attack.gridLines![0]
    assert.equal(checkBossTelegraphHit(attack, {
      x: (line.x1 + line.x2) / 2, y: (line.y1 + line.y2) / 2, radius: 12
    }), true)
    for (let frame = 0; frame < 14; frame++) boss.update(0.05, player)
    const fireballs = boss.projectiles.filter((projectile) => projectile.isInferoFireball)
    assert.ok(fireballs.length >= 6)
    assert.ok(fireballs.some((projectile) => projectile.curveTurnRate! > 0))
    assert.ok(fireballs.some((projectile) => projectile.curveTurnRate! < 0))
    for (const nextView of [view, { left: 400, right: 1200, top: 350, bottom: 1150 }]) {
      boss.setVisibleWorldBounds(nextView)
      for (let frame = 0; frame < 120; frame++) {
        boss.update(0.05, player)
        const center = boss.getCenter()
        assert.ok(center.x - boss.width / 2 >= nextView.left)
        assert.ok(center.x + boss.width / 2 <= nextView.right)
        assert.ok(center.y - boss.height / 2 >= nextView.top)
        assert.ok(center.y + boss.height / 2 <= nextView.bottom)
      }
    }
  })

  it('keeps Infero to two phases, softens its durability, and buffs the phase-two attacks', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.maxHealth = 1000
    boss.health = 510
    boss.damageReduction = 0
    boss.damageScale = 1
    boss.takeDamage(20)
    assert.equal(boss.bossPhase, 2)
    assert.equal(boss.isEnraged, true)
    assert.equal(boss.health, 500)
    boss.health = 300
    boss.takeDamage(1)
    assert.equal(boss.bossPhase, 2, 'Infero must not enter a third phase below one-third health')

    const spearVolley = boss.spawnTelegraphedAttack('inferno_spear_volley')!
    assert.ok(spearVolley.projectileCount! >= 21 && spearVolley.projectileCount! <= 25)
    const spinAttack = boss.spawnTelegraphedAttack('infero_spinning_lattice')!
    assert.equal(spinAttack.spinMode, 'furnace_volley')
    assert.ok(spinAttack.beamCount! >= 9 && spinAttack.beamCount! <= 10)
    assert.equal(spinAttack.gridPulseCount, 2)
    assert.equal(spinAttack.gridLines?.length, spinAttack.beamCount)
    assert.ok(spinAttack.damage > spearVolley.damage * 0.75)
    const lanceAttack = boss.spawnTelegraphedAttack('infero_rebound_lances')!
    assert.equal(lanceAttack.lanceRoundCount, 3)
    assert.equal(lanceAttack.projectileCount, 12)
    const underflameAttack = boss.spawnTelegraphedAttack('infero_underflame_swoops')!
    assert.ok(underflameAttack.swoopCount! >= 4 && underflameAttack.swoopCount! <= 5)

    const phaseOneBoss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    phaseOneBoss.isSpawning = false
    phaseOneBoss.damageScale = 1
    for (const kind of [
      'inferno_spear_volley',
      'infero_aimed_ram',
      'tracking_strikes',
      'infero_spinning_lattice',
      'infero_underflame_swoops',
      'infero_rebound_lances'
    ] as const) {
      const phaseOneDamage = phaseOneBoss.spawnTelegraphedAttack(kind)!.damage
      const phaseTwoDamage = boss.spawnTelegraphedAttack(kind)!.damage
      assert.ok(phaseTwoDamage > phaseOneDamage, `${kind} should hit harder in Phase 2`)
    }
  })

  it('starts Infero’s ten-second portal ram desperation after its final health is depleted', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.health = 1
    boss.setVisibleWorldBounds({ left: 500, right: 1500, top: 500, bottom: 1500 })

    assert.equal(boss.takeDamage(1), false, 'lethal damage begins the finale instead of ending the fight')
    assert.equal(boss.isAlive, true)
    assert.equal(boss.isInferoDesperationPhase, true)
    assert.equal(boss.health, 0)
    assert.ok(boss.inferoDesperationPortalPosition)
    assert.equal(boss.inferoDesperationWhiteOpacity, 0, 'the arena starts fully visible')
    assert.equal(boss.completeInferoDesperation(), false, 'victory cannot skip the survival timer')
    assert.equal(boss.isDying, false)

    const initialPosition = boss.getCenter()
    const firstPortal = { ...boss.inferoDesperationPortalPosition! }
    const lockedTarget = player.getCenter()
    const portalDistance = Math.hypot(firstPortal.x - lockedTarget.x, firstPortal.y - lockedTarget.y)
    assert.ok(portalDistance >= 240 && portalDistance <= 350, 'portals open near the player, not distant corners')
    assert.notDeepEqual(firstPortal, initialPosition, 'the portal opens at a remote arena location')
    boss.update(0.25, player)
    assert.deepEqual(boss.getCenter(), initialPosition, 'Infero waits briefly for the portal to open')
    player.x += 100
    player.y += 100
    assert.deepEqual(boss.inferoDesperationLockedTarget, lockedTarget, 'the warning locks aim when the portal opens')
    boss.update(0.05, player)
    assert.deepEqual(boss.getCenter(), firstPortal, 'teleportation occurs at the launch frame')
    assert.ok(Math.hypot(boss.velocity.x, boss.velocity.y) > 1000, 'the ram starts simultaneously')
    const launchVelocity = { ...boss.velocity }
    const launchSpeed = Math.hypot(launchVelocity.x, launchVelocity.y)
    assert.ok(Math.abs(launchSpeed - 1120) < 0.01, 'desperation rams use the slower speed')
    assert.ok(Math.abs(
      launchVelocity.x / launchSpeed - (lockedTarget.x - firstPortal.x) / portalDistance
    ) < 1e-6, 'the charge follows the original warning, not the player’s new position')
    assert.ok(Math.abs(
      launchVelocity.y / launchSpeed - (lockedTarget.y - firstPortal.y) / portalDistance
    ) < 1e-6)
    player.x += 170
    player.y += 120
    boss.update(0.05, player)
    assert.deepEqual(boss.velocity, launchVelocity, 'the launched ram does not follow the player')
    assert.notDeepEqual(boss.getCenter(), firstPortal)
    assert.ok(boss.inferoDesperationTrail.points.length > 0, 'rams leave a lingering fire trail')
    assert.ok(boss.inferoDesperationTrail.embers.length > 0, 'rams shed fiery particles')
    assert.equal(boss.takeDamage(500), false, 'the finale cannot be interrupted by more damage')
    let passedLockedTarget = false
    const direction = {
      x: launchVelocity.x / launchSpeed,
      y: launchVelocity.y / launchSpeed
    }
    for (let frame = 0; frame < 20 && Math.hypot(boss.velocity.x, boss.velocity.y) > 0; frame++) {
      boss.update(0.025, player)
      const center = boss.getCenter()
      const traveled = (center.x - firstPortal.x) * direction.x + (center.y - firstPortal.y) * direction.y
      if (traveled >= portalDistance) passedLockedTarget = true
    }
    assert.equal(passedLockedTarget, true, 'the boss reaches the locked player position before its ram ends')

    const portals = new Set([`${firstPortal.x},${firstPortal.y}`])
    while (boss.inferoDesperationTimer < 5 - 1e-7) {
      boss.update(Math.min(0.05, 5 - boss.inferoDesperationTimer), player)
      if (boss.inferoDesperationPortalPosition) {
        const portal = boss.inferoDesperationPortalPosition
        portals.add(`${portal.x},${portal.y}`)
      }
      assert.equal(boss.isAlive, true)
      assert.equal(boss.isDying, false)
    }
    assert.ok(Math.abs(boss.inferoDesperationWhiteOpacity - 0.5) < 1e-6)
    assert.ok(portals.size >= 3, 'repeated rams emerge from different portals')
    while (boss.inferoDesperationTimer < 9.95 - 1e-7) {
      boss.update(0.05, player)
    }
    assert.equal(boss.completeInferoDesperation(), false, 'Infero is still alive just before full white')
    assert.ok(boss.inferoDesperationWhiteOpacity < 1)
    boss.update(0.06, player)
    assert.equal(boss.inferoDesperationTimer, 10)
    assert.equal(boss.inferoDesperationWhiteOpacity, 1)
    assert.equal(boss.pendingInferoDesperationCompletion, true)
    assert.equal(boss.isAlive, true, 'the game waits for the white fade before showing victory')
    assert.equal(boss.completeInferoDesperation(), true)
    assert.equal(boss.isAlive, false)
    assert.equal(boss.health, 0, 'completion does not simulate another damaging hit')
    assert.equal(boss.isDying, true)
    assert.equal(boss.hasCompletedInferoDesperation, true)
    assert.equal(boss.completeInferoDesperation(), false, 'completion and rewards happen only once')
  })

  it('also preserves Infero’s finale when spawned without the final-wave flag', () => {
    const boss = new Enemy({ enemyData: AREA_THREE_BOSSES[3], isBoss: true })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.health = 1
    assert.equal(boss.isFinalBoss, false)
    assert.equal(boss.takeDamage(100), false)
    assert.equal(boss.isInferoDesperationPhase, true)
    assert.equal(boss.isAlive, true)
  })

  it('keeps desperation trail particles bounded and lets them fade without joining teleports', () => {
    const trail = new InfernoRamTrail()
    trail.beginDash()
    trail.emit({ x: 0, y: 0 }, { x: 100, y: 0 })
    const firstDash = trail.points[0].dash
    trail.beginDash()
    trail.emit({ x: 700, y: 700 }, { x: 800, y: 700 })
    assert.notEqual(trail.points.at(-1)!.dash, firstDash)
    for (let step = 0; step < 100; step++) {
      trail.emit({ x: step * 20, y: 0 }, { x: step * 20 + 20, y: 0 })
    }
    assert.ok(trail.points.length <= 64)
    assert.ok(trail.embers.length <= 96)
    trail.update(0.7)
    assert.equal(trail.points.length, 0)
    assert.equal(trail.embers.length, 0)
  })

  it('shows full-length rotating sun warnings and holds them still for 0.2 seconds before firing', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.shootCooldown = 100
    boss.specialCooldown = 100
    boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1300 })
    const attack = boss.spawnTelegraphedAttack('infero_spinning_lattice')!
    assert.equal(attack.gridPulseWarningDuration, 1.25)
    assert.equal(attack.gridPulseExtensionDuration, 0.2)
    assert.ok(attack.length! > 900)
    assert.ok(attack.gridLines!.every((line) =>
      Math.abs(Math.hypot(line.x2 - line.x1, line.y2 - line.y1) - attack.length!) < 0.001
    ))

    for (let frame = 0; frame < 240 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    const startingLine = attack.gridLines![0]
    const startAngle = Math.atan2(startingLine.y2 - startingLine.y1, startingLine.x2 - startingLine.x1)
    const startLength = Math.hypot(startingLine.x2 - startingLine.x1, startingLine.y2 - startingLine.y1)
    assert.equal(checkBossTelegraphHit(attack, { x: attack.x, y: attack.y, radius: 12 }), false)

    boss.update(0.25, player)
    const rotatedLine = attack.gridLines![0]
    const rotatedAngle = Math.atan2(rotatedLine.y2 - rotatedLine.y1, rotatedLine.x2 - rotatedLine.x1)
    let rotationDelta = rotatedAngle - startAngle
    while (rotationDelta > Math.PI) rotationDelta -= Math.PI * 2
    while (rotationDelta < -Math.PI) rotationDelta += Math.PI * 2
    assert.ok(Math.abs(rotationDelta - Math.sin(0.25 / 1.25 * Math.PI / 2) * Math.PI * 2) < 0.001)
    assert.ok(Math.abs(Math.hypot(rotatedLine.x2 - rotatedLine.x1, rotatedLine.y2 - rotatedLine.y1) - startLength) < 0.001)

    const angleAt = (line: typeof rotatedLine) => Math.atan2(line.y2 - line.y1, line.x2 - line.x1)
    boss.update(0.75, player)
    const lateLine = { ...attack.gridLines![0] }
    boss.update(0.25, player)
    const lockedLine = { ...attack.gridLines![0] }
    const finalRotation = Math.abs(Math.atan2(
      Math.sin(angleAt(lockedLine) - angleAt(lateLine)),
      Math.cos(angleAt(lockedLine) - angleAt(lateLine))
    ))
    assert.ok(finalRotation < Math.abs(rotationDelta) / 4, 'the last quarter-second eases smoothly to a stop')
    assert.equal(attack.gridPulseFiring, false, 'damage is disabled when the rotation ends')
    boss.update(0.19, player)
    assert.deepEqual(attack.gridLines![0], lockedLine, 'fully extended lines stay fixed during the reaction window')
    assert.equal(attack.gridPulseFiring, false, 'the full 0.2 second hold must elapse')
    assert.equal(checkBossTelegraphHit(attack, { x: attack.x, y: attack.y, radius: 12 }), false)

    boss.update(0.011, player)
    assert.equal(attack.gridPulseFiring, true, 'damage begins only after the stationary hold')
    const firedLine = attack.gridLines![0]
    assert.ok(Math.hypot(firedLine.x2 - firedLine.x1, firedLine.y2 - firedLine.y1) >= attack.length! * 0.99)
    assert.equal(checkBossTelegraphHit(attack, {
      x: (firedLine.x1 + firedLine.x2) / 2,
      y: (firedLine.y1 + firedLine.y2) / 2,
      radius: 12
    }), true)
  })

  it('emerges Infero after two furnace turns while the sun fires on its own', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1200,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.bossPhase = 2
    boss.specialCooldown = 100
    boss.shootCooldown = 100
    boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1300 })
    const furnaceAttack = boss.spawnTelegraphedAttack('infero_spinning_lattice')!
    assert.equal(furnaceAttack.gridPulseCount, 2)

    for (let frame = 0; frame < 360 && boss.telegraphs.includes(furnaceAttack); frame++) {
      boss.update(0.05, player)
    }
    assert.equal(boss.telegraphs.includes(furnaceAttack), false)
    const sun = boss.telegraphs.find((attack) => attack.kind === 'infero_solar_core')
    assert.ok(sun, 'the sun core should remain after the boss exits it')
    assert.ok(sun!.gridPulseCount === 2 || sun!.gridPulseCount === 3)
    assert.equal(sun!.spinMode, 'furnace_volley')
    assert.equal(sun!.gridPulseGapDuration, 0.2)
    assert.equal(sun!.gridPulseExtensionDuration, 0.2, 'the detached sun uses the same stationary reaction window')
    assert.ok(sun!.gridLines!.every((line) =>
      Math.abs(Math.hypot(line.x2 - line.x1, line.y2 - line.y1) - sun!.length!) < 0.001
    ), 'detached sun warnings are fully extended immediately')
    assert.equal(sun!.x, GAME_ARENA_SIZE / 2)
    assert.equal(sun!.y, GAME_ARENA_SIZE / 2)

    const bossCenterBefore = boss.getCenter()
    for (let frame = 0; frame < 31; frame++) boss.update(0.05, player)
    const bossCenterAfter = boss.getCenter()
    assert.ok(Math.hypot(bossCenterAfter.x - sun!.x, bossCenterAfter.y - sun!.y) >
      Math.hypot(bossCenterBefore.x - sun!.x, bossCenterBefore.y - sun!.y))
    assert.equal(sun!.x, GAME_ARENA_SIZE / 2, 'the sun stays anchored at arena center')
    assert.equal(sun!.y, GAME_ARENA_SIZE / 2)
    assert.equal(sun!.gridPulseFiring, true, 'the sun continues firing independently of the boss')

    for (let frame = 0; frame < 200 && boss.telegraphs.includes(sun!); frame++) {
      boss.update(0.05, player)
    }
    assert.equal(
      boss.telegraphs.includes(sun!),
      false,
      'the sun core disappears after its limited volleys'
    )

    assert.equal(boss.spawnTelegraphedAttack()!.kind, 'infero_aimed_ram')
    assert.equal(boss.spawnTelegraphedAttack()!.kind, 'infero_rebound_lances')
    assert.equal(boss.spawnTelegraphedAttack()!.kind, 'infero_aimed_ram')
    assert.equal(boss.spawnTelegraphedAttack()!.kind, 'infero_orbiting_lances')
    const scheduledFurnace = boss.spawnTelegraphedAttack()!
    assert.equal(scheduledFurnace.kind, 'infero_spinning_lattice')
    assert.equal(scheduledFurnace.spinMode, 'furnace_volley')
    assert.equal(boss.spawnTelegraphedAttack()!.kind, 'infero_spear_cascade')

    boss.telegraphs.length = 0
    const repeatFurnace = boss.spawnTelegraphedAttack('infero_spinning_lattice')!
    for (let frame = 0; frame < 360 && boss.telegraphs.includes(repeatFurnace); frame++) {
      boss.update(0.05, player)
    }
    assert.ok(
      boss.telegraphs.some((attack) => attack.kind === 'infero_solar_core'),
      'Infero creates a new sun attack after returning to the furnace'
    )
  })

  it('swoops Infero under the player three or four times with dodgeable fire columns', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 820, hero })
    const boss = new Enemy({
      x: 1080,
      y: 650,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0
    boss.shootCooldown = 100
    boss.specialCooldown = 100
    boss.setVisibleWorldBounds({ left: 600, right: 1400, top: 500, bottom: 1450 })

    const attack = boss.spawnTelegraphedAttack('infero_underflame_swoops')!
    assert.ok(attack.swoopCount === 3 || attack.swoopCount === 4)
    assert.equal(attack.fireColumns?.length, 1)
    const firstColumn = attack.fireColumns![0]
    assert.equal(firstColumn.y, 1450, 'the column launches from the visible bottom edge')
    assert.equal(firstColumn.topY, 500)
    assert.equal(firstColumn.active, 3, 'each column burns for about three seconds')
    assert.equal(firstColumn.hasIgnited, false)
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), false, 'the indicator remains safe during its warning')

    for (let frame = 0; frame < 180 && !attack.hasTriggered; frame++) boss.update(0.05, player)
    assert.equal(attack.hasTriggered, true)
    for (let frame = 0; frame < 12; frame++) boss.update(0.05, player)
    assert.ok(firstColumn.elapsed < firstColumn.holdDuration)
    assert.equal(firstColumn.hasIgnited, false, 'the boss waits under the player before warning')
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), false)
    for (let frame = 0; frame < 10; frame++) boss.update(0.05, player)
    assert.ok(firstColumn.elapsed >= firstColumn.holdDuration)
    assert.equal(firstColumn.hasIgnited, false, 'the full-arena indicator gets a separate warning')
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), false)
    for (let frame = 0; frame < 40 && !firstColumn.hasIgnited; frame++) boss.update(0.05, player)
    assert.equal(firstColumn.hasIgnited, true)
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), true, 'the fire column becomes damaging only after its warning')
    for (let frame = 0; frame < 4; frame++) boss.update(0.05, player)
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.topY + 10, radius: 5
    }), true, 'the blazing beam reaches the top of the arena')
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x + firstColumn.width, y: firstColumn.topY + 10, radius: 5
    }), false, 'players can dodge outside the indicated beam lane')
    for (let frame = 0; frame < 40 && attack.swoopIndex !== 1; frame++) {
      boss.update(0.05, player)
    }
    assert.equal(attack.swoopIndex, 1)
    assert.equal(attack.fireColumns?.length, 2, 'a second column is telegraphed before the first fades')
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), true, 'the first column remains active while the next is created')
    for (let frame = 0; frame < 24; frame++) boss.update(0.05, player)
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), true, 'the column remains active for its extended burn window')
    for (let frame = 0; frame < 14; frame++) boss.update(0.05, player)
    for (let frame = 0; frame < 6; frame++) boss.update(0.05, player)
    assert.equal(checkInferoFireColumnHit(firstColumn, {
      x: firstColumn.x, y: firstColumn.y, radius: 20
    }), false, 'the column clears after its active window')
    const separation = Math.hypot(
      boss.getCenter().x - player.getCenter().x,
      boss.getCenter().y - player.getCenter().y
    )
    assert.ok(separation >= 120, 'Infero should pass below rather than touch the player')

    const remainingPasses = (attack.swoopCount ?? 3) * (attack.swoopInterval ?? 2.4)
    for (let frame = 0; frame < Math.ceil(remainingPasses / 0.05); frame++) {
      if (!boss.telegraphs.includes(attack)) break
      boss.update(0.05, player)
    }
    assert.equal(attack.swoopIndex, (attack.swoopCount ?? 3) - 1)
  })

  it('keeps Inferno Champion motionless during its spawn even when enemies overlap it', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1000, y: 650, enemyData: AREA_THREE_BOSSES[3],
      target: player, isBoss: true, isFinalBoss: true
    })
    boss.spawnDelay = 2
    boss.cutsceneDelayTimer = 2
    boss.velocity = { x: 500, y: -300 }
    const spawnPosition = boss.getPosition()
    const add = new Enemy({ x: 1000, y: 650 })
    for (let frame = 0; frame < 39; frame++) {
      player.x += 2
      boss.update(0.05, player)
      resolveEnemyCollisions([boss, add])
      assert.deepEqual(boss.getPosition(), spawnPosition)
      assert.deepEqual(boss.velocity, { x: 0, y: 0 })
      assert.equal(boss.isSpawning, true)
      assert.equal(boss.projectiles.length, 0)
      assert.equal(boss.telegraphs.length, 0)
    }
    boss.update(0.06, player)
    assert.equal(boss.isSpawning, false)
    assert.deepEqual(boss.getPosition(), spawnPosition)
    for (let frame = 0; frame < 10; frame++) boss.update(0.05, player)
    assert.notDeepEqual(boss.getPosition(), spawnPosition, 'normal movement resumes after the entrance')
  })

  it('keeps Inferno Champion at a stable side distance without body contact', () => {
    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const boss = new Enemy({
      x: 1220,
      y: 900,
      enemyData: AREA_THREE_BOSSES[3],
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    boss.spawnDelay = 10
    boss.cutsceneDelayTimer = 10
    boss.isSpawning = true

    const initialPosition = boss.getCenter()
    const minimumDistance =
      Math.hypot(boss.width, boss.height) / 2 +
      Math.hypot(player.width, player.height) / 2 +
      44
    const assertSafeOrbit = () => {
      const bossCenter = boss.getCenter()
      const playerCenter = player.getCenter()
      assert.ok(
        Math.hypot(bossCenter.x - playerCenter.x, bossCenter.y - playerCenter.y) >=
          minimumDistance - 0.01
      )
    }

    for (let frame = 0; frame < 24; frame++) {
      boss.update(0.1, player)
      assertSafeOrbit()
    }
    assert.deepEqual(boss.getCenter(), initialPosition, 'the entrance remains stationary')

    boss.isSpawning = false
    boss.cutsceneDelayTimer = 0
    boss.shootCooldown = 100
    boss.specialCooldown = 100
    for (let frame = 0; frame < 100; frame++) {
      boss.update(0.05, player)
      assertSafeOrbit()
    }

    player.setPosition(boss.x, boss.y)
    boss.update(0.05, player)
    assertSafeOrbit()
  })

  it('spawns dedicated Area 2 bosses every 5 waves, disables Wave 15 adds, and enables Endless Mode in Area 2', () => {
    // 1. Area 2 defines 4 distinct bosses, including the Wave 20 final boss
    assert.equal(AREA_TWO_BOSSES.length, 4)
    assert.equal(getAreaBossTemplateForWave('astral_citadel', 5).id, 'boss_a2_05')
    assert.equal(getAreaBossTemplateForWave('astral_citadel', 10).id, 'boss_a2_10')
    assert.equal(getAreaBossTemplateForWave('astral_citadel', 15).id, 'boss_a2_15')
    assert.equal(getAreaBossTemplateForWave('astral_citadel', 20).id, 'boss_a2_20')
    assert.equal(getAreaBossTemplateForWave('astral_citadel', 25).id, 'boss_a2_05')
    assert.equal(getAreaBossTemplateForWave('carbon_sector', 15).id, 'ene_04')

    // 2. Wave 15 Final Boss HP is ~150k in Area 1 and scaled higher in harder Area 2 (+55% threat)
    const area2Meta = getAreaById('astral_citadel')
    assert.ok(area2Meta.enemyHpMultiplier >= 1.5)
    assert.ok(area2Meta.enemyDamageMultiplier >= 1.2)
    assert.ok(area2Meta.enemySpawnRateMultiplier >= 1.15)
    assert.equal(WAVE_15_FINAL_BOSS_BASE_HP, 150000)
    assert.equal(getWave15FinalBossHp('carbon_sector'), 150000)
    assert.equal(getWave15FinalBossHp('astral_citadel'), 232500)

    const a2W5Buff = getAreaTwoBossBuff(5)
    const a2W10Buff = getAreaTwoBossBuff(10)
    assert.ok(a2W5Buff.hpMultiplier >= 3.0 && a2W5Buff.damageReduction >= 0.2)
    assert.ok(a2W10Buff.hpMultiplier > a2W5Buff.hpMultiplier && a2W10Buff.enableEnrage)

    // 3. Wave 15 and active Devourer of Gods disable regular enemy spawns; normal waves & Endless Mode allow regular spawns
    assert.equal(shouldSpawnRegularEnemiesInWave(14, false), true)
    assert.equal(shouldSpawnRegularEnemiesInWave(15, false), false)
    assert.equal(shouldSpawnRegularEnemiesInWave(14, false, false, 'astral_citadel'), true)
    assert.equal(shouldSpawnRegularEnemiesInWave(15, false, false, 'astral_citadel'), false)
    assert.equal(shouldSpawnRegularEnemiesInWave(16, false, false, 'astral_citadel'), true)
    assert.equal(shouldSpawnRegularEnemiesInWave(16, true), true)
    assert.equal(shouldSpawnRegularEnemiesInWave(20, true), true)
    assert.equal(shouldSpawnRegularEnemiesInWave(5, false, true), false)
    assert.equal(shouldSpawnRegularEnemiesInWave(16, true, true), false)

    // 4. Verify Area 2 bosses instantiate with boss flags, balanced contact damage, and AoE/telegraph attacks
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 960, y: 980, hero })

    const w5Boss = new Enemy({
      x: 640,
      y: 640,
      enemyData: getAreaBossTemplateForWave('astral_citadel', 5),
      target: player,
      isBoss: true
    })
    assert.equal(w5Boss.isBoss, true)
    assert.equal(w5Boss.canShoot, true)

    const w10Boss = new Enemy({
      x: 640,
      y: 640,
      enemyData: getAreaBossTemplateForWave('astral_citadel', 10),
      target: player,
      isBoss: true
    })
    assert.equal(w10Boss.isBoss, true)
    assert.equal(w10Boss.launchesAoeProjectiles, true)

    const w15Seraph = new Enemy({
      x: 960,
      y: 360,
      enemyData: getAreaBossTemplateForWave('astral_citadel', 15),
      target: player,
      isBoss: true,
      isStationaryBoss: true,
      isWave15SpecialBoss: true,
      anchorPos: { x: 960, y: 360 },
      arenaBounds: { left: 320, top: 160, width: 1280, height: 720 }
    })
    w15Seraph.isSpawning = false
    assert.equal(w15Seraph.isBoss, true)
    assert.equal(w15Seraph.isFinalBoss, false)
    assert.equal(w15Seraph.isWave15SpecialBoss, true)
    assert.equal(w15Seraph.isStationaryBoss, true)
    assert.equal(w15Seraph.launchesAoeProjectiles, true)
    assert.equal(w15Seraph.maxHealth, 150000)
    assert.equal(w15Seraph.spawnDelay, 6.2)
    assert.ok(w15Seraph.damage < 100, 'W15 Seraph contact damage must remain balanced (not 20% of 150k HP)')

    w15Seraph.specialCooldown = 0.02
    w15Seraph.update(0.05, player)
    assert.equal(w15Seraph.telegraphs[0]?.kind, 'pursuit_beam')
  })

  it('restricts Dev Panel exclusively to 408443@guhsd.net and supports coins, damage multipliers, health, and wave skips', () => {
    assert.equal(DEV_AUTHORIZED_EMAIL, '408443@guhsd.net')
    assert.equal(isDevAuthorizedEmail('408443@guhsd.net'), true)
    assert.equal(isDevAuthorizedEmail(' 408443@GUHSD.NET '), true)
    assert.equal(isDevAuthorizedEmail(null), false)
    assert.equal(isDevAuthorizedEmail(undefined), false)
    assert.equal(isDevAuthorizedEmail('other@guhsd.net'), false)
    assert.equal(isDevAuthorizedEmail('admin@swarm.io'), false)

    const outsiderUser = `outsider_${Date.now()}`
    const devUser = `dev_${Date.now()}`

    // Outsider emails cannot grant coins, edit multipliers, or dispatch live actions
    const blockedCoins = grantDevCoins(outsiderUser, 'other@guhsd.net', 5000)
    assert.equal(blockedCoins.success, false)
    assert.equal(getShopAccountState(outsiderUser).balance, 0)

    const blockedSettings = updateDevSettings('other@guhsd.net', {
      damageMultiplier: 50,
      healthMultiplier: 10,
      godMode: true
    })
    assert.equal(blockedSettings.success, false)
    assert.equal(getDevSettings('other@guhsd.net').damageMultiplier, 1)

    const blockedWaveSkip = dispatchDevAction('other@guhsd.net', {
      type: 'skip_wave',
      mode: 'set',
      value: 15
    })
    assert.equal(blockedWaveSkip.success, false)

    // Authorized account 408443@guhsd.net can grant coins, scale damage & health, and dispatch wave skips
    const receivedActions: DevLiveAction[] = []
    const unsub = subscribeDevActions((action) => receivedActions.push(action))

    const coinGrant = grantDevCoins(devUser, '408443@guhsd.net', 25000)
    assert.equal(coinGrant.success, true)
    assert.equal(coinGrant.newBalance, 25000)
    assert.equal(getShopAccountState(devUser).balance, 25000)

    const updated = updateDevSettings('408443@guhsd.net', {
      damageMultiplier: 25,
      healthMultiplier: 5,
      godMode: true,
      startingWaveOverride: 10
    })
    assert.equal(updated.success, true)
    assert.equal(updated.settings.damageMultiplier, 25)
    assert.equal(updated.settings.healthMultiplier, 5)
    assert.equal(updated.settings.godMode, true)
    assert.equal(updated.settings.startingWaveOverride, 10)

    assert.equal(dispatchDevAction('408443@guhsd.net', { type: 'heal_full' }).success, true)
    assert.equal(
      dispatchDevAction('408443@guhsd.net', { type: 'skip_wave', mode: 'set', value: 15 }).success,
      true
    )

    unsub()
    assert.ok(receivedActions.some((a) => a.type === 'grant_coins' && a.amount === 25000))
    assert.ok(receivedActions.some((a) => a.type === 'heal_full'))
    assert.ok(receivedActions.some((a) => a.type === 'skip_wave' && a.value === 15))

    const reset = resetDevSettings('408443@guhsd.net')
    assert.equal(reset.success, true)
    assert.equal(reset.settings.damageMultiplier, 1)
    assert.equal(reset.settings.healthMultiplier, 1)
    assert.equal(reset.settings.godMode, false)
  })

  it('equips all 6 reworked heroes with distinct signature abilities', () => {
    assert.equal(heroes.length, 6)
    for (const h of heroes) {
      const spec = getHeroAbility(h.id)
      assert.equal(spec.heroId, h.id)
      assert.ok(spec.abilityName.length > 0 && spec.shortTag.length > 0)
    }

    // 1. Vanguard Blade (hero_01): Buffed Muramasa Arc Slash (larger radius, higher damage, faster cooldown)
    const vanguardArc = getArcSlashConfig(40, 1, 'hero_01')
    const standardArc = getArcSlashConfig(40, 1, 'hero_02')
    assert.equal(vanguardArc.isMuramasa, true)
    assert.equal(standardArc.isMuramasa, false)
    assert.ok(vanguardArc.radius > standardArc.radius)
    assert.ok(vanguardArc.damage > standardArc.damage)
    assert.ok(vanguardArc.cooldownScale < 1)

    // 2. Outpost Ranger (hero_02): Homing guidance applied to ALL projectiles
    assert.equal(shouldApplyHomingForHero('hero_02'), true)
    assert.equal(shouldApplyHomingForHero('hero_01'), false)
    const homingBullet = new Projectile({
      x: 100,
      y: 100,
      direction: { x: 1, y: 0 },
      speed: 400,
      damage: 25,
      type: 'Basic',
      homingTarget: { x: 100, y: 260 },
      homingStrength: HERO_ABILITY_CONSTANTS.RANGER_HOMING_STRENGTH
    })
    homingBullet.update(0.1)
    assert.ok(homingBullet.direction.y > 0.2, 'Outpost Ranger projectile must steer toward enemy target')

    // 3. Tech Engineer (hero_03): Extra minions (+2 drones, +1 echoes/turrets) & +15% minion fire rate
    assert.equal(getSummonCountForUpgrade('upg_01', 1, 'hero_03'), 3)
    assert.equal(getSummonCountForUpgrade('upg_01', 1, 'hero_01'), 1)
    assert.equal(getSummonCountForUpgrade('upg_01', 5, 'hero_03'), 5)
    assert.equal(getSummonCountForUpgrade('upg_14', 1, 'hero_03'), 2)
    assert.equal(getSummonCountForUpgrade('upg_20', 1, 'hero_03'), 2)
    assert.ok(HERO_ABILITY_CONSTANTS.ENGINEER_SUMMON_FIRE_RATE_BONUS > 1)

    // 4. Chrono Operative (hero_04): 3-second clones copying player attacks at 50% damage
    assert.equal(HERO_ABILITY_CONSTANTS.CHRONO_CLONE_DURATION, 3.0)
    assert.equal(HERO_ABILITY_CONSTANTS.CHRONO_CLONE_DAMAGE_RATIO, 0.5)

    // 5. Shield Paladin (hero_05): 25% damage reduction + 10s Spacebar dash
    assert.equal(getHeroDamageReduction('hero_05'), 0.25)
    assert.equal(getHeroDamageReduction('hero_01'), 0)
    assert.equal(HERO_ABILITY_CONSTANTS.PALADIN_DASH_COOLDOWN, 10.0)

    // 6. Pyrotechnic Specialist (hero_06): Burn DoT applied on every hit
    const paladinTargetPlayer = new Player({ x: 100, y: 100, hero: heroes[5] })
    const burnDummy = new Enemy({
      x: 200,
      y: 100,
      enemyData: enemies[0],
      target: paladinTargetPlayer
    })
    burnDummy.isSpawning = false
    const perTick = computeHeroBurnPerTick(50)
    assert.equal(perTick, 15) // 30% of 50 = 15
    burnDummy.applyBurn(perTick, HERO_ABILITY_CONSTANTS.PYRO_BURN_DURATION)
    assert.equal(burnDummy.burnTimer, 3.0)
    assert.equal(burnDummy.tickBurn(0.25), 0)
    assert.equal(burnDummy.tickBurn(0.3), 15)

    // 7. Heroes keep their starting weapon even when a Shop weapon and/or Loadout weapon is equipped
    const vanguardWithShopWeapon = resolveStartingUpgradeIds({
      heroStartingUpgradeId: 'upg_12',
      equippedWeaponId: 'wpn_plasma_lance'
    })
    assert.deepEqual(vanguardWithShopWeapon, ['upg_12', 'wpn_plasma_lance'])

    const vanguardWithLoadoutAndShopWeapon = resolveStartingUpgradeIds({
      heroStartingUpgradeId: 'upg_12',
      loadoutUpgradeId: 'wpn_chrono_gatling',
      equippedWeaponId: 'wpn_plasma_lance'
    })
    assert.deepEqual(vanguardWithLoadoutAndShopWeapon, [
      'upg_12',
      'wpn_chrono_gatling',
      'wpn_plasma_lance'
    ])

    // Deduplicates if loadout/equipped already matches hero's starter or each other
    const dedupedStarter = resolveStartingUpgradeIds({
      heroStartingUpgradeId: 'upg_12',
      loadoutUpgradeId: 'upg_12',
      equippedWeaponId: 'wpn_plasma_lance'
    })
    assert.deepEqual(dedupedStarter, ['upg_12', 'wpn_plasma_lance'])
  })

  it('provides 3200-coin Mythic crate (4% mythic, 0.35% exotic, 10% legendary, no common/scrap), 1% mythic in 3rd crate, new weapons/gears, and Mythic Muramasa Vanguard pairing', () => {
    const apexCrate = getSupplyCrateById('crate_apex')!
    assert.ok(apexCrate)
    assert.equal(apexCrate.rarityWeights.mythic, 0.01)
    assert.equal(pickRarityFromCrate(apexCrate, 0.995), 'mythic')

    const mythicCrate = getSupplyCrateById('crate_mythic')!
    assert.ok(mythicCrate)
    assert.equal(mythicCrate.price, 3200)
    assert.equal(RARITY_META.celestial.label, 'Exotic')
    assert.equal(mythicCrate.rarityWeights.mythic, 0.04)
    assert.equal(mythicCrate.rarityWeights.celestial, 0.0035)
    assert.equal(mythicCrate.rarityWeights.legendary, 0.1)
    assert.equal(mythicCrate.rarityWeights.common || 0, 0)
    assert.equal(mythicCrate.rarityWeights.scrap || 0, 0)
    assert.equal(mythicCrate.rarityWeights.faulty || 0, 0)

    const celestialCrate = getSupplyCrateById('crate_celestial')!
    assert.ok(celestialCrate)
    assert.equal(celestialCrate.price, 11500)
    assert.equal(celestialCrate.rarityWeights.celestial, 0.025)
    assert.ok(celestialCrate.rarityWeights.celestial! > mythicCrate.rarityWeights.celestial!)

    // Sweeping deterministic roll range across [0, 1) never returns scrap, faulty, or common
    for (let i = 0; i < 200; i++) {
      const r = i / 200
      const rarity = pickRarityFromCrate(mythicCrate, r)
      assert.notEqual(rarity, 'scrap')
      assert.notEqual(rarity, 'faulty')
      assert.notEqual(rarity, 'common')
    }
    assert.equal(pickRarityFromCrate(mythicCrate, 0.998), 'celestial')
    assert.equal(pickRarityFromCrate(mythicCrate, 0.965), 'mythic')
    assert.equal(pickRarityFromCrate(mythicCrate, 0.92), 'legendary')

    // Verify new weapons & accessories exist with proper rarities and Overdrive hints
    const newWeaponIds = ['wpn_cryo_railgun', 'wpn_solar_flail', 'wpn_void_reaper', 'wpn_muramasa']
    for (const id of newWeaponIds) {
      const wpn = getShopWeaponById(id)
      assert.ok(wpn, `Expected weapon ${id} to exist`)
      assert.ok(getUpgradeOverdriveHint(id).includes('LV 5 OVERDRIVE'))
    }
    const solarFlail = getShopWeaponById('wpn_solar_flail')!
    assert.equal(solarFlail.rarity, 'legendary')
    assert.equal(solarFlail.tierLabel, 'Legendary')
    assert.equal(solarFlail.accentColor, '#FFD700')
    assert.ok(solarFlail.special.toLowerCase().includes('fire area'))
    assert.ok(getUpgradeOverdriveHint('wpn_solar_flail').toLowerCase().includes('solar mace'))

    const newAccIds = [
      'acc_aegis_plating',
      'acc_chrono_accelerator',
      'acc_berserker_crest',
      'acc_calamity_heart'
    ]
    for (const id of newAccIds) {
      assert.ok(getShopAccessoryById(id), `Expected accessory ${id} to exist`)
    }

    // Verify Muramasa is Mythic tier, crate-only, high base damage, and drops from the 3200-coin crate
    const muramasa = getShopWeaponById('wpn_muramasa')!
    assert.equal(muramasa.rarity, 'mythic')
    assert.equal(muramasa.crateOnly, true)
    assert.equal(muramasa.pairedHeroId, 'hero_01')
    assert.ok(muramasa.damage >= 120)

    const calamityHeart = getShopAccessoryById('acc_calamity_heart')!
    assert.equal(calamityHeart.rarity, 'mythic')
    assert.equal(calamityHeart.crateOnly, true)

    const mythicUser = `mythic_user_${Date.now()}`
    creditShopCoins(mythicUser, 6400)
    // First mythic item in SHOP_CATALOG is wpn_muramasa (index 0 -> second rng roll 0.01)
    const rolls = [0.965, 0.01]
    let rIdx = 0
    const openRes = openSupplyCrate(mythicUser, 'crate_mythic', () => rolls[rIdx++] ?? 0)
    assert.equal(openRes.success, true)
    assert.equal(openRes.rarity, 'mythic')
    assert.equal(openRes.item?.id, 'wpn_muramasa')
    assert.equal(openRes.state.balance, 3200)

    const exoticRolls = [0.998, 0.01]
    let eIdx = 0
    const exoticRes = openSupplyCrate(mythicUser, 'crate_mythic', () => exoticRolls[eIdx++] ?? 0)
    assert.equal(exoticRes.success, true)
    assert.equal(exoticRes.rarity, 'celestial')
    assert.equal(RARITY_META[exoticRes.rarity!].label, 'Exotic')
    assert.equal(exoticRes.state.balance, 0)

    // Direct purchase of Mythic Muramasa / Calamity Heart remains blocked outside rotation
    const nonMythicRotationNowMs = 1_700_000_000_000
    assert.equal(purchaseShopItem(mythicUser, 'wpn_muramasa', nonMythicRotationNowMs).success, false)
    assert.equal(purchaseShopItem(mythicUser, 'acc_calamity_heart', nonMythicRotationNowMs).success, false)

    // Equipping Mythic Muramasa pairs with Vanguard Blade (hero_01) for huge damage, wider cleave, faster cooldown, extra wave
    const otherHeroMuramasa = getMuramasaWeaponConfig(138, 1, 'hero_02')
    const vanguardMuramasa = getMuramasaWeaponConfig(138, 1, 'hero_01')
    assert.equal(otherHeroMuramasa.isPairedHero, false)
    assert.equal(vanguardMuramasa.isPairedHero, true)
    assert.ok(vanguardMuramasa.damage > otherHeroMuramasa.damage * 1.4)
    assert.ok(vanguardMuramasa.radius > otherHeroMuramasa.radius)
    assert.ok(vanguardMuramasa.cooldownScale < 1)
    assert.ok(vanguardMuramasa.waveCount > otherHeroMuramasa.waveCount)

    // Vanguard Blade keeping starter Arc Slash + equipped Muramasa triggers Arc Slash resonance bonus too
    const pairedStarters = resolveStartingUpgradeIds({
      heroStartingUpgradeId: 'upg_12',
      equippedWeaponId: 'wpn_muramasa'
    })
    assert.deepEqual(pairedStarters, ['upg_12', 'wpn_muramasa'])
    assert.equal(getPairedHeroArcSlashBonus('hero_01', pairedStarters), 1.35)
    assert.equal(getPairedHeroArcSlashBonus('hero_02', pairedStarters), 1)
  })

  it('tracks Hero Mastery rounds per hero and unlocks passive stat bonuses across all 6 heroes', () => {
    const masteryUser = `mastery_user_${Date.now()}`
    const otherUser = `mastery_other_${Date.now()}`

    // Every hero defines 5 ordered Mastery tiers with positive passive bonuses
    for (const hero of heroes) {
      const tiers = getHeroMasteryTiers(hero.id)
      assert.equal(tiers.length, 5)
      assert.ok(HERO_MASTERY_TIERS[hero.id])
      for (let i = 1; i < tiers.length; i++) {
        assert.ok(tiers[i].requiredRounds > tiers[i - 1].requiredRounds)
      }
    }

    // Initially 0 rounds -> Rank 0, zero bonuses
    const initProgress = getHeroMasteryProgress(masteryUser, 'hero_01')
    assert.equal(initProgress.roundsCompleted, 0)
    assert.equal(initProgress.currentTier, 0)
    assert.equal(initProgress.nextTier?.tier, 1)
    assert.equal(initProgress.roundsToNextTier, 3)
    assert.equal(initProgress.totalBonuses.damageMultiplier, 0)

    // Clearing 2 rounds keeps Tier 1 locked
    const twoRounds = recordHeroRoundsCompleted(masteryUser, 'hero_01', 2)
    assert.equal(twoRounds.unlockedNewTier, null)
    assert.equal(twoRounds.progress.currentTier, 0)
    assert.equal(twoRounds.progress.roundsToNextTier, 1)

    // Clearing 1 more round reaches 3 -> unlocks Tier 1 (+12% damage for Vanguard Blade)
    const threeRounds = recordHeroRoundsCompleted(masteryUser, 'hero_01', 1)
    assert.ok(threeRounds.unlockedNewTier)
    assert.equal(threeRounds.unlockedNewTier?.tier, 1)
    assert.equal(threeRounds.progress.currentTier, 1)
    assert.equal(threeRounds.progress.totalBonuses.damageMultiplier, 0.12)
    assert.ok(formatMasteryBonusSummary(threeRounds.progress.totalBonuses).includes('+12% Dmg'))

    // Other heroes for same user and same hero for different user remain unaffected
    assert.equal(getHeroMasteryProgress(masteryUser, 'hero_05').roundsCompleted, 0)
    assert.equal(getHeroMasteryProgress(otherUser, 'hero_01').roundsCompleted, 0)

    // Shield Paladin (hero_05) full mastery at 40 rounds grants HP, DR, regen & damage passives
    const paladinFull = evaluateHeroMasteryProgress('hero_05', 40)
    assert.equal(paladinFull.currentTier, 5)
    assert.equal(paladinFull.nextTier, null)
    assert.equal(paladinFull.progressPercent, 100)
    assert.equal(paladinFull.totalBonuses.bonusHp, 100) // 35 + 65
    assert.equal(paladinFull.totalBonuses.damageReduction, 0.18) // 0.08 + 0.10
    assert.equal(paladinFull.totalBonuses.hpRegenPerSec, 3.0) // 1.5 + 1.5
    assert.equal(paladinFull.totalBonuses.damageMultiplier, 0.18)

    // Zero rounds yields zero bonuses
    const emptyBonuses = computeHeroMasteryBonuses('hero_05', 0)
    assert.equal(emptyBonuses.bonusHp, 0)
    assert.equal(emptyBonuses.damageReduction, 0)
  })

  it('opens 10 Supply Crates at once with stacked drops, Mythic detection, and atomic balance checks', () => {
    const batchUser = `batch_crate_user_${Date.now()}`

    // Insufficient coins fails atomically without altering balance or inventory
    creditShopCoins(batchUser, 3500) // enough for 1 Mythic crate (3200), not 10 (32000)
    const failBatch = openMultipleSupplyCrates(batchUser, 'crate_mythic', 10)
    assert.equal(failBatch.success, false)
    assert.equal(failBatch.drops.length, 0)
    assert.equal(getShopAccountState(batchUser).balance, 3500)

    // Top up for 10x Mythic crate open (32,000 coins total -> 3,500 remaining)
    creditShopCoins(batchUser, 32000)

    // Deterministic roll sequence: 1st crate drops Mythic Muramasa (0.995, 0.01), next 9 drop Legendary/Epic/Rare
    const seq = [0.995, 0.01, 0.92, 0.2]
    let seqIdx = 0
    const batchRes = openMultipleSupplyCrates(
      batchUser,
      'crate_mythic',
      10,
      () => seq[seqIdx++ % seq.length]
    )

    assert.equal(batchRes.success, true)
    assert.equal(batchRes.countRequested, 10)
    assert.equal(batchRes.totalCost, 32000)
    assert.equal(batchRes.drops.length, 10)
    assert.equal(batchRes.hasMythic, true)
    assert.equal(batchRes.hasLegendary, true)
    assert.equal(batchRes.highestRarity, 'mythic')
    assert.equal(batchRes.drops[0].rarity, 'mythic')
    assert.equal(batchRes.drops[0].item.id, 'wpn_muramasa')
    assert.equal(batchRes.state.balance, 3500)
    assert.ok(getTotalStackCount(batchRes.state, 'wpn_muramasa') >= 1)
  })

  it('promotes Abyssal Prism Beam to Legendary and unlocks Area 2 upgrades upon reaching Area 2', async () => {
    const prismBeam = getShopWeaponById('wpn_abyss_beam')!
    assert.ok(prismBeam)
    assert.equal(prismBeam.rarity, 'legendary')
    assert.equal(prismBeam.tierLabel, 'Legendary')
    assert.equal(prismBeam.accentColor, '#FFD700')

    // Area 2 exclusive upgrades stay locked in Area 1 before Wave 15 is cleared
    assert.equal(
      isAreaTwoUpgradesUnlocked({ areaId: 'carbon_sector', wave15Cleared: false }),
      false
    )
    const beforeUnlock = getAvailableRunUpgrades({
      areaId: 'carbon_sector',
      wave15Cleared: false
    })
    assert.equal(beforeUnlock.length, upgrades.length + UNIVERSAL_CRIT_UPGRADES.length)
    assert.equal(beforeUnlock.some((u) => u.id === 'upg_a2_01'), false)

    // Unlocking Area 2 (entering Astral Citadel OR beating Wave 15) unlocks all Area 2 upgrades
    assert.equal(
      isAreaTwoUpgradesUnlocked({ areaId: 'astral_citadel', wave15Cleared: false }),
      true
    )
    assert.equal(
      isAreaTwoUpgradesUnlocked({ areaId: 'carbon_sector', wave15Cleared: true }),
      true
    )
    const afterUnlock = getAvailableRunUpgrades({
      areaId: 'astral_citadel',
      wave15Cleared: true
    })
    assert.equal(
      afterUnlock.length,
      upgrades.length + AREA_TWO_UPGRADES.length + UNIVERSAL_CRIT_UPGRADES.length
    )
    for (const a2Upg of AREA_TWO_UPGRADES) {
      assert.ok(afterUnlock.some((u) => u.id === a2Upg.id))
      assert.ok(getUpgradeLevelPerkHint(a2Upg.id, 1).length > 0)
      assert.ok(getUpgradeOverdriveHint(a2Upg.id).includes('LV 5 OVERDRIVE'))
    }

    // Codex getUpgrades includes Area 2 & universal crit upgrades cleanly
    const codexUpgrades = await getUpgrades()
    assert.equal(
      codexUpgrades.length,
      upgrades.length +
        AREA_TWO_UPGRADES.length +
        AREA_THREE_UPGRADES.length +
        UNIVERSAL_CRIT_UPGRADES.length
    )

    // Vanguard Laser Strider (upg_a2_02): walks near player and fires piercing laser bolts (+ Engineer bonus)
    assert.equal(getSummonCountForUpgrade('upg_a2_02', 1, 'hero_01'), 1)
    assert.equal(getSummonCountForUpgrade('upg_a2_02', 3, 'hero_01'), 2)
    assert.equal(getSummonCountForUpgrade('upg_a2_02', 1, 'hero_03'), 2)
    assert.equal(getSummonCountForUpgrade('upg_a2_02', 3, 'hero_03'), 3)

    const hero = heroes[0]
    const player = new Player({ x: 500, y: 500, hero })
    const dummyEnemy = new Enemy({
      x: 680,
      y: 500,
      enemyData: enemies[0],
      target: player
    })
    dummyEnemy.isSpawning = false

    const strider = new Summon({
      kind: 'laser_strider',
      upgradeId: 'upg_a2_02',
      x: 500,
      y: 500,
      damage: 34,
      cooldown: 0.25,
      level: 5
    })
    strider.cooldownTimer = 0.01
    const striderShot = strider.update(0.05, player, [dummyEnemy], [])
    assert.ok(striderShot?.beams && striderShot.beams.length === 3)
    assert.equal(striderShot?.beams?.[0]?.angularSpeed, 0)
    assert.ok((striderShot?.beams?.[0]?.length ?? 0) >= 350)

    const striderLv1 = new Summon({
      kind: 'laser_strider',
      upgradeId: 'upg_a2_02',
      x: 500,
      y: 500,
      damage: 34,
      cooldown: 0.25,
      level: 1
    })
    striderLv1.cooldownTimer = 0.01
    const striderLv1Shot = striderLv1.update(0.05, player, [dummyEnemy], [])
    assert.equal(striderLv1Shot?.beams?.length, 1)
    assert.equal(striderLv1Shot?.beams?.[0]?.angularSpeed, 0)

    // Astral Javelin (upg_a2_03): Spear pierces enemies cleanly and explodes only at the end
    const spear = new Projectile({
      x: 100,
      y: 100,
      direction: { x: 1, y: 0 },
      speed: 620,
      damage: 58,
      type: 'Spear',
      maxPierces: 3,
      explosionRadius: 110,
      explodeAtEnd: true
    })
    assert.equal(spear.hitEntity(), false) // pierce 1
    assert.equal(spear.isAlive, true)
    assert.equal(spear.isExploding, false)
    assert.equal(spear.hitEntity(), false) // pierce 2
    assert.equal(spear.hitEntity(), false) // pierce 3
    assert.equal(spear.hitEntity(), true) // final hit -> end burst explosion!
    assert.equal(spear.isAlive, false)
    assert.equal(spear.isExploding, true)
    assert.equal(spear.explosionRadius, 110)
  })

  it('adds Mythic Grim Reaper Tech Engineer weapon (scythes + life steal) and Frost Freeze attacks', () => {
    // 1. Mythic Grim Reaper weapon catalog & Tech Engineer (hero_03) pairing
    const reaperWpn = getShopWeaponById('wpn_grim_reaper')!
    assert.ok(reaperWpn)
    assert.equal(reaperWpn.rarity, 'mythic')
    assert.equal(reaperWpn.crateOnly, true)
    assert.equal(reaperWpn.pairedHeroId, 'hero_03')
    assert.ok(getUpgradeLevelPerkHint('wpn_grim_reaper', 2).length > 0)
    assert.ok(getUpgradeOverdriveHint('wpn_grim_reaper').includes('LV 5 OVERDRIVE'))

    const nonEngReaper = getGrimReaperWeaponConfig(88, 1, 'hero_01')
    const engReaper = getGrimReaperWeaponConfig(88, 1, 'hero_03')
    const engReaperLv5 = getGrimReaperWeaponConfig(88, 5, 'hero_03')
    assert.equal(nonEngReaper.isPairedHero, false)
    assert.equal(engReaper.isPairedHero, true)
    assert.equal(nonEngReaper.reaperCount, 1)
    assert.equal(engReaper.reaperCount, 1) // Always strictly 1 towering Reaper; upgrades buff attacks!
    assert.equal(engReaperLv5.reaperCount, 1)
    assert.equal(getSummonCountForUpgrade('wpn_grim_reaper', 5, 'hero_03'), 1)
    assert.ok(engReaper.damage > nonEngReaper.damage * 1.4)
    assert.ok(engReaperLv5.damage > engReaper.damage * 1.4)
    assert.ok(engReaper.cooldownScale < 1)
    assert.ok(engReaperLv5.cooldownScale < engReaper.cooldownScale)
    assert.ok(engReaper.scytheCount > nonEngReaper.scytheCount)
    assert.ok(engReaperLv5.scytheCount >= 5)
    assert.ok(engReaper.siphonTargets > nonEngReaper.siphonTargets)
    assert.ok(engReaperLv5.siphonTargets >= 6)
    assert.ok(engReaper.healPerTarget > nonEngReaper.healPerTarget)

    // Grim Reaper summon throws Scythe projectiles and siphons nearby enemies
    const engHero = heroes.find((h) => h.id === 'hero_03') || heroes[0]
    const engPlayer = new Player({ x: 400, y: 400, hero: engHero })
    const victim = new Enemy({
      x: 520,
      y: 400,
      enemyData: enemies[0],
      target: engPlayer
    })
    victim.isSpawning = false
    const grimSummon = new Summon({
      kind: 'grim_reaper',
      upgradeId: 'wpn_grim_reaper',
      x: 440,
      y: 400,
      damage: engReaper.damage,
      cooldown: 0.4,
      level: 3,
      isPairedHero: true,
      scytheCount: 2,
      siphonTargetCount: 2,
      healPerTarget: engReaper.healPerTarget
    })
    grimSummon.cooldownTimer = 0.01
    const grimAction = grimSummon.update(0.05, engPlayer, [victim], [])
    assert.equal(grimAction?.projectile?.type, 'Scythe')
    assert.equal(grimAction?.extraProjectiles?.length, 1)
    assert.ok(grimAction?.siphon && grimAction.siphon.targets.length === 1)
    assert.ok((grimAction?.siphon?.healAmount ?? 0) >= 4)

    // 2. Frost Freeze status + Glacier Permafrost Spire (wpn_permafrost_spire) + Permafrost Cryo-Nova (upg_a2_06)
    const frostWeapon = getShopWeaponById('wpn_permafrost_spire')!
    assert.ok(frostWeapon)
    assert.equal(frostWeapon.rarity, 'epic')
    assert.ok(getUpgradeLevelPerkHint('wpn_permafrost_spire', 1).toLowerCase().includes('freeze'))
    assert.ok(getUpgradeOverdriveHint('wpn_permafrost_spire').includes('LV 5 OVERDRIVE'))
    assert.ok(AREA_TWO_UPGRADES.some((u) => u.id === 'upg_a2_06'))
    assert.ok(getUpgradeLevelPerkHint('upg_a2_06', 1).toLowerCase().includes('freez'))

    const frozenTarget = new Enemy({
      x: 600,
      y: 400,
      enemyData: enemies[0],
      target: engPlayer
    })
    frozenTarget.isSpawning = false
    const startX = frozenTarget.x
    const startY = frozenTarget.y
    frozenTarget.applyFreeze(1.5)
    assert.ok(frozenTarget.freezeTimer >= 1.45)
    frozenTarget.update(0.25, engPlayer)
    // Movement is halted while frozen!
    assert.equal(frozenTarget.x, startX)
    assert.equal(frozenTarget.y, startY)
    // Advance past freeze timer -> enemy unfreezes cleanly and resumes chasing
    frozenTarget.update(1.4, engPlayer)
    assert.equal(frozenTarget.freezeTimer, 0)
    frozenTarget.update(0.1, engPlayer)
    assert.ok(frozenTarget.x !== startX || frozenTarget.y !== startY)
  })

  it('indexes all shop weapons & accessories in Codex and applies Easy/Normal/Hard/Expert difficulty coin & enemy modifiers', () => {
    // 1. Codex Gear Index completeness (every weapon + every accessory appears cleanly in SHOP_CATALOG)
    assert.equal(SHOP_CATALOG.length, SHOP_WEAPONS.length + SHOP_ACCESSORIES.length)
    for (const wpn of SHOP_WEAPONS) {
      assert.ok(SHOP_CATALOG.some((item) => item.id === wpn.id && item.kind === 'weapon'))
    }
    for (const acc of SHOP_ACCESSORIES) {
      assert.ok(SHOP_CATALOG.some((item) => item.id === acc.id && item.kind === 'accessory'))
    }

    // 2. Difficulties exist in exact Easy -> Normal -> Hard -> Expert order
    assert.deepEqual(
      GAME_DIFFICULTIES.map((d) => d.id),
      ['easy', 'normal', 'hard', 'expert']
    )

    const easy = getDifficultyById('easy')
    const normal = getDifficultyById('normal')
    const hard = getDifficultyById('hard')
    const expert = getDifficultyById('expert')

    assert.equal(easy.coinBonusPercent, -25)
    assert.equal(normal.coinBonusPercent, 0)
    assert.equal(hard.coinBonusPercent, 25)
    assert.equal(expert.coinBonusPercent, 150)

    assert.equal(formatDifficultyCoinLabel(easy), '-25% Coins')
    assert.equal(formatDifficultyCoinLabel(normal), 'Standard Coins')
    assert.equal(formatDifficultyCoinLabel(hard), '+25% Coins')
    assert.equal(formatDifficultyCoinLabel(expert), '+150% Coins')

    // Enemy threat scales strictly upwards across Easy < Normal < Hard < Expert
    assert.ok(
      easy.enemyHpMultiplier < normal.enemyHpMultiplier &&
        normal.enemyHpMultiplier < hard.enemyHpMultiplier &&
        hard.enemyHpMultiplier < expert.enemyHpMultiplier
    )
    assert.ok(
      easy.enemyDamageMultiplier < normal.enemyDamageMultiplier &&
        normal.enemyDamageMultiplier < hard.enemyDamageMultiplier &&
        hard.enemyDamageMultiplier < expert.enemyDamageMultiplier
    )
    assert.ok(
      easy.enemySpeedMultiplier < normal.enemySpeedMultiplier &&
        normal.enemySpeedMultiplier < hard.enemySpeedMultiplier &&
        hard.enemySpeedMultiplier < expert.enemySpeedMultiplier
    )
    assert.ok(
      easy.spawnRateMultiplier < normal.spawnRateMultiplier &&
        normal.spawnRateMultiplier < hard.spawnRateMultiplier &&
        hard.spawnRateMultiplier < expert.spawnRateMultiplier
    )

    // 3. Exact coin payouts over 100 1-coin pickups using fractional carry (0 bonusCoinChance)
    const simulate100Coins = (diffId: 'easy' | 'normal' | 'hard' | 'expert') => {
      let total = 0
      let carry = 0
      for (let i = 0; i < 100; i++) {
        const res = computeDifficultyCoinPayout({
          baseCoinValue: 1,
          difficultyId: diffId,
          bonusCoinChance: 0,
          carry
        })
        total += res.coinsAwarded
        carry = res.nextCarry
      }
      return total
    }

    assert.equal(simulate100Coins('easy'), 75) // -25%
    assert.equal(simulate100Coins('normal'), 100) // Standard
    assert.equal(simulate100Coins('hard'), 125) // +25%
    assert.equal(simulate100Coins('expert'), 250) // +150%
  })

  it('supports single towering Grim Reaper attack scaling, Solar Flail apex fire AoE metadata, and full Crit system + red swaying "!" text', () => {
    // 1. Towering Grim Reaper throws enlarged scythes & upgrades scale attack volume instead of count
    const reaperLv1Cfg = getGrimReaperWeaponConfig(88, 1, 'hero_01')
    const reaperLv5Cfg = getGrimReaperWeaponConfig(88, 5, 'hero_01')
    assert.equal(reaperLv1Cfg.reaperCount, 1)
    assert.equal(reaperLv5Cfg.reaperCount, 1)
    assert.ok(reaperLv5Cfg.scytheCount > reaperLv1Cfg.scytheCount)
    assert.ok(reaperLv5Cfg.siphonTargets > reaperLv1Cfg.siphonTargets)
    assert.ok(reaperLv5Cfg.cooldownScale < reaperLv1Cfg.cooldownScale)
    assert.ok(reaperLv5Cfg.damage > reaperLv1Cfg.damage * 1.5)

    const engHero = heroes.find((h) => h.id === 'hero_03') || heroes[0]
    const engPlayer = new Player({ x: 300, y: 300, hero: engHero })
    const reaperTarget = new Enemy({
      x: 420,
      y: 300,
      enemyData: enemies[0],
      target: engPlayer
    })
    reaperTarget.isSpawning = false
    const bigReaper = new Summon({
      kind: 'grim_reaper',
      upgradeId: 'wpn_grim_reaper',
      x: 340,
      y: 300,
      damage: reaperLv5Cfg.damage,
      cooldown: 0.4,
      level: 5,
      isPairedHero: true,
      scytheCount: reaperLv5Cfg.scytheCount,
      siphonTargetCount: reaperLv5Cfg.siphonTargets,
      healPerTarget: reaperLv5Cfg.healPerTarget
    })
    bigReaper.cooldownTimer = 0.01
    const bigShot = bigReaper.update(0.05, engPlayer, [reaperTarget], [])
    assert.ok((bigShot?.projectile?.width ?? 0) >= 42)
    assert.ok(
      typeof bigShot?.projectile?.maxLifetime === 'number' &&
        bigShot.projectile.maxLifetime > 0 &&
        bigShot.projectile.maxLifetime <= 1.0,
      `Scythe lifespan must stay under 1s (got ${bigShot?.projectile?.maxLifetime})`
    )
    const gcSrc = readFileSync('src/components/views/PlayView/GameContainer.tsx', 'utf8')
    assert.match(gcSrc, /maxLifetime:\s*pData\.maxLifetime/)
    assert.match(gcSrc, /proj\.type === 'Scythe'.*proj\.hitEntities\.has\(enemy\)/)

    // 2. Solar Flare Flail notes full-extension apex fire AoE behavior
    const solarFlail = getShopWeaponById('wpn_solar_flail')!
    assert.ok(solarFlail.function_desc.toLowerCase().includes('full extension'))

    // 3. Crit Weapons, Crit Accessories & Passive Crit Upgrades
    const crimsonEdge = getShopWeaponById('wpn_crimson_railblade')!
    const phantomSniper = getShopWeaponById('wpn_phantom_sniper')!
    assert.equal(crimsonEdge.rarity, 'rare')
    assert.equal(phantomSniper.rarity, 'epic')
    assert.ok(getWeaponCritProfile('wpn_crimson_railblade').critChanceBonus >= 0.2)
    assert.ok(getWeaponCritProfile('wpn_phantom_sniper').critChanceBonus >= 0.3)
    assert.ok(getWeaponCritProfile('wpn_muramasa').critChanceBonus >= 0.15)
    assert.ok(getWeaponCritProfile('wpn_grim_reaper').critChanceBonus >= 0.15)

    const visor = getShopAccessoryById('acc_targeting_visor')!
    const core = getShopAccessoryById('acc_assassin_core')!
    const heart = getShopAccessoryById('acc_calamity_heart')!
    assert.ok((visor.bonuses.critChance ?? 0) > 0)
    assert.ok((core.bonuses.critChance ?? 0) > 0 && (core.bonuses.critDamageMultiplier ?? 0) > 0)
    assert.ok((heart.bonuses.critChance ?? 0) > 0)

    const accCritBonuses = computeEquippedAccessoryBonuses(
      ['acc_targeting_visor', 'acc_assassin_core', 'acc_calamity_heart'],
      { acc_assassin_core: 2 }
    )
    assert.ok(accCritBonuses.critChance > 0.5)
    assert.ok(accCritBonuses.critDamageBonus >= 0.5)

    // Passive crit upgrades are available in all areas + Codex + Lv 1-5 hints
    const carbonUpgs = getAvailableRunUpgrades({ areaId: 'carbon_sector', wave15Cleared: false })
    for (const critUpg of UNIVERSAL_CRIT_UPGRADES) {
      assert.ok(carbonUpgs.some((u) => u.id === critUpg.id))
      assert.ok(getUpgradeLevelPerkHint(critUpg.id, 1).length > 0)
      assert.ok(getUpgradeOverdriveHint(critUpg.id).includes('LV 5 OVERDRIVE'))
    }
    const passiveBonuses = getPassiveCritUpgradeBonuses({ upg_crit_01: 5, upg_crit_02: 5 })
    assert.ok(passiveBonuses.critChanceBonus >= 0.45)
    assert.ok(passiveBonuses.critDamageBonus >= 0.8)
    assert.ok(passiveBonuses.weaponDamageMultiplierBonus >= 0.3)

    // 4. Critical Hit rolling, Projectile crit propagation, and burn non-crit enforcement
    const critHit = rollCriticalHit({
      baseDamage: 100,
      accessoryCritChance: accCritBonuses.critChance,
      upgradeCritChance: passiveBonuses.critChanceBonus,
      weaponCritChance: getWeaponCritProfile('wpn_phantom_sniper').critChanceBonus,
      accessoryCritDamageBonus: accCritBonuses.critDamageBonus,
      upgradeCritDamageBonus: passiveBonuses.critDamageBonus,
      weaponCritDamageBonus: getWeaponCritProfile('wpn_phantom_sniper').critDamageBonus,
      rng: () => 0.1
    })
    assert.equal(critHit.isCrit, true)
    assert.equal(critHit.critChance, CRIT_CONFIG.MAX_CRIT_CHANCE)
    assert.ok(critHit.damage >= 300)

    const nonCritBurn = rollCriticalHit({
      baseDamage: 100,
      accessoryCritChance: 0.7,
      canCrit: false,
      rng: () => 0.0
    })
    assert.equal(nonCritBurn.isCrit, false)
    assert.equal(nonCritBurn.damage, 100)

    const critProj = new Projectile({
      x: 0,
      y: 0,
      damage: 70,
      critChanceBonus: 0.34,
      critDamageBonus: 0.5
    })
    assert.equal(critProj.critChanceBonus, 0.34)
    assert.equal(critProj.critDamageBonus, 0.5)

    // 5. Crit floating text: ends with "!", red (#FF2E43), lingers longer, rotates side to side symmetrically
    assert.equal(formatDamageFloatingText(critHit.damage, true), `${critHit.damage}!`)
    assert.equal(formatDamageFloatingText(100, false), '100')
    assert.equal(CRIT_CONFIG.CRIT_TEXT_COLOR, '#FF2E43')
    assert.ok(CRIT_CONFIG.CRIT_TEXT_DURATION > CRIT_CONFIG.NORMAL_TEXT_DURATION * 2)

    const swayLeft = computeCritTextSwayAngle(Math.PI / (2 * CRIT_CONFIG.CRIT_TEXT_SWAY_SPEED), 0)
    const swayRight = computeCritTextSwayAngle((3 * Math.PI) / (2 * CRIT_CONFIG.CRIT_TEXT_SWAY_SPEED), 0)
    assert.ok(swayLeft > 0.2 && swayRight < -0.2)
    assert.ok(Math.abs(swayLeft + swayRight) < 1e-6)

    // 6. Floating damage numbers grow larger and last longer as damage increases
    const normLow = getDamageFloatingTextProfile(15, false)
    const normMid = getDamageFloatingTextProfile(1500, false)
    const normHigh = getDamageFloatingTextProfile(250000, false)
    assert.ok(normMid.fontSize > normLow.fontSize && normHigh.fontSize > normMid.fontSize)
    assert.ok(normMid.duration > normLow.duration && normHigh.duration > normMid.duration)

    const critLow = getDamageFloatingTextProfile(40, true)
    const critMid = getDamageFloatingTextProfile(5000, true)
    const critHigh = getDamageFloatingTextProfile(500000, true)
    assert.ok(critMid.fontSize > critLow.fontSize && critHigh.fontSize > critMid.fontSize)
    assert.ok(critMid.duration > critLow.duration && critHigh.duration > critMid.duration)
    assert.ok(critMid.fontSize > normMid.fontSize && critMid.duration > normMid.duration)
    assert.ok(normLow.fontSize <= 12 && normHigh.fontSize <= 20)
    assert.ok(critLow.fontSize <= 16 && critHigh.fontSize <= 26)
  })

  it('weakens Outpost Ranger base homing and supports coin-purchasable 5-tier signature upgrades for all 6 heroes', () => {
    // 1. Outpost Ranger starts with weak subtle homing that scales dramatically with coin upgrades
    assert.ok(HERO_ABILITY_CONSTANTS.RANGER_HOMING_STRENGTH <= 3.0)
    const lv0Homing = getRangerHomingConfig(0)
    const lv5Homing = getRangerHomingConfig(5)
    assert.equal(lv0Homing.homingStrength, HERO_ABILITY_CONSTANTS.RANGER_HOMING_STRENGTH)
    assert.ok(lv5Homing.homingStrength >= lv0Homing.homingStrength * 4)
    assert.ok(lv5Homing.lockRange > lv0Homing.lockRange)

    const baseBullet = new Projectile({
      x: 100,
      y: 100,
      direction: { x: 1, y: 0 },
      speed: 400,
      damage: 25,
      type: 'Basic',
      homingTarget: { x: 100, y: 260 },
      homingStrength: lv0Homing.homingStrength
    })
    const upgradedBullet = new Projectile({
      x: 100,
      y: 100,
      direction: { x: 1, y: 0 },
      speed: 400,
      damage: 25,
      type: 'Basic',
      homingTarget: { x: 100, y: 260 },
      homingStrength: lv5Homing.homingStrength
    })
    baseBullet.update(0.1)
    upgradedBullet.update(0.1)
    assert.ok(
      upgradedBullet.direction.y > baseBullet.direction.y * 2.5,
      'Upgraded Lv.5 Outpost Ranger homing must curve sharply stronger than Lv.0 base homing'
    )

    // 2. Coin purchase transactions: insufficient balance rejection, incremental deduction, Lv.5 cap
    const upgradeTestUser = `hero_upg_tester_${Date.now()}`
    assert.equal(getHeroUpgradeLevel(upgradeTestUser, 'hero_02'), 0)

    const failInsufficient = purchaseHeroSignatureUpgrade(upgradeTestUser, 'hero_02')
    assert.equal(failInsufficient.success, false)
    assert.equal(failInsufficient.newLevel, 0)

    const totalAllFiveCost = HERO_UPGRADE_COSTS.reduce((sum, c) => sum + c, 0)
    creditShopCoins(upgradeTestUser, totalAllFiveCost + 500)

    for (let expectedLv = 1; expectedLv <= MAX_HERO_UPGRADE_LEVEL; expectedLv++) {
      const expectedCost = getHeroUpgradeCost(expectedLv - 1)
      const res = purchaseHeroSignatureUpgrade(upgradeTestUser, 'hero_02')
      assert.equal(res.success, true)
      assert.equal(res.previousLevel, expectedLv - 1)
      assert.equal(res.newLevel, expectedLv)
      assert.equal(res.costPaid, expectedCost)
    }

    assert.equal(getHeroUpgradeLevel(upgradeTestUser, 'hero_02'), 5)
    assert.equal(getShopAccountState(upgradeTestUser).balance, 500)
    assert.equal(getShopAccountState(upgradeTestUser).totalSpent, totalAllFiveCost)

    const capReject = purchaseHeroSignatureUpgrade(upgradeTestUser, 'hero_02')
    assert.equal(capReject.success, false)
    assert.equal(capReject.newLevel, 5)
    assert.equal(getShopAccountState(upgradeTestUser).balance, 500)

    const allLevels = getAllHeroUpgradeLevels(upgradeTestUser)
    assert.equal(allLevels.hero_02, 5)
    assert.equal(allLevels.hero_01, 0)

    // 3. Verify signature upgrade scaling across all other 5 heroes
    const vanLv0 = getArcSlashConfig(50, 1, 'hero_01', 0)
    const vanLv5 = getArcSlashConfig(50, 1, 'hero_01', 5)
    assert.ok(vanLv5.radius > vanLv0.radius)
    assert.ok(vanLv5.damage > vanLv0.damage)
    assert.ok(vanLv5.cooldownScale < vanLv0.cooldownScale)

    const engLv0 = getEngineerSummonBonuses(0)
    const engLv5 = getEngineerSummonBonuses(5)
    assert.ok(engLv5.fireRateMultiplier > engLv0.fireRateMultiplier)
    assert.ok(engLv5.damageMultiplier > engLv0.damageMultiplier)
    assert.ok(getSummonCountForUpgrade('upg_01', 1, 'hero_03', 5) > getSummonCountForUpgrade('upg_01', 1, 'hero_03', 0))
    assert.ok(getSummonCountForUpgrade('upg_20', 1, 'hero_03', 5) > getSummonCountForUpgrade('upg_20', 1, 'hero_03', 0))

    const chronoLv0 = getChronoCloneConfig(0)
    const chronoLv5 = getChronoCloneConfig(5)
    assert.ok(chronoLv5.duration > chronoLv0.duration)
    assert.ok(chronoLv5.damageRatio > chronoLv0.damageRatio)
    assert.ok(chronoLv5.spawnInterval < chronoLv0.spawnInterval)

    const palLv0 = getPaladinConfig(0)
    const palLv5 = getPaladinConfig(5)
    assert.ok(getHeroDamageReduction('hero_05', 5) > getHeroDamageReduction('hero_05', 0))
    assert.ok(palLv5.dashCooldown < palLv0.dashCooldown)
    assert.ok(palLv5.bashDamageRatio > palLv0.bashDamageRatio)

    const pyroLv0 = getPyroBurnConfig(0)
    const pyroLv5 = getPyroBurnConfig(5)
    assert.ok(pyroLv5.duration > pyroLv0.duration)
    assert.ok(computeHeroBurnPerTick(100, 5) > computeHeroBurnPerTick(100, 0))
  })

  it('buffs Area 1 bosses with massive HP multipliers, armored damage reduction, Phase 2 Enrage, and freeze immunity', () => {
    const w5Buff = getAreaOneBossBuff(5, false)
    const w10Buff = getAreaOneBossBuff(10, false)
    const w15Buff = getAreaOneBossBuff(15, true)

    assert.ok(w5Buff.hpMultiplier >= 4.0)
    assert.ok(w10Buff.hpMultiplier > w5Buff.hpMultiplier)
    assert.ok(w5Buff.damageReduction > 0.15)
    assert.ok(w10Buff.damageReduction > w5Buff.damageReduction)
    assert.ok(w15Buff.damageReduction >= 0.35)
    assert.equal(w5Buff.enableEnrage, true)
    assert.equal(w15Buff.enableEnrage, true)

    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 500, y: 500, hero })
    const bossTemplate = enemies.find((e) => e.id === 'ene_04')!
    const buffedW10Boss = new Enemy({
      x: 780,
      y: 500,
      enemyData: bossTemplate,
      target: player,
      isBoss: true
    })
    buffedW10Boss.isSpawning = false
    buffedW10Boss.bossTier = 2
    buffedW10Boss.maxHealth = 10000
    buffedW10Boss.health = 10000
    buffedW10Boss.damageReduction = w10Buff.damageReduction
    buffedW10Boss.enableEnrage = true
    const preEnrageSpeed = buffedW10Boss.baseSpeed
    const preEnrageShootCd = buffedW10Boss.shootCooldownMax

    // 1. Armored plating reduces raw incoming damage (32% DR -> 1000 raw deals 680)
    buffedW10Boss.takeDamage(1000)
    assert.equal(buffedW10Boss.health, 9320)
    assert.equal(buffedW10Boss.isEnraged, false)

    // 2. Dropping <= 50% HP triggers Phase 2 Enrage (faster movement & faster attack cooldowns)
    buffedW10Boss.takeDamage(7000) // 7000 * 0.68 = 4760 -> 4560 HP (<= 5000)
    assert.equal(buffedW10Boss.isEnraged, true)
    assert.ok(buffedW10Boss.speed > preEnrageSpeed)
    assert.ok(buffedW10Boss.shootCooldownMax < preEnrageShootCd)

    // 3. Tier 2 / Enraged bosses fire 12-bullet radial bursts and 5-bolt aimed laser spreads
    buffedW10Boss.shootCooldown = 0
    buffedW10Boss.update(0.05, player)
    assert.equal(buffedW10Boss.projectiles.length, 12)
    buffedW10Boss.projectiles = []
    buffedW10Boss.shootCooldown = 0
    buffedW10Boss.update(0.05, player)
    assert.equal(buffedW10Boss.projectiles.length, 5)

    // 4. Bosses cannot be frozen or stunlocked
    buffedW10Boss.applyFreeze(2.2)
    assert.equal(buffedW10Boss.freezeTimer, 0)
    assert.equal(buffedW10Boss.freezeImmuneTimer, 0)
    buffedW10Boss.freezeTimer = 1
    buffedW10Boss.update(0.05, player)
    assert.equal(buffedW10Boss.freezeTimer, 0)
  })

  it('gives Wave 15 Final Boss massively boosted HP and 2 new combat phases with new attacks', () => {
    const a1Combat = getWave15BossCombatProfile('carbon_sector')
    const a2Combat = getWave15BossCombatProfile('astral_citadel')
    assert.ok(a1Combat.hpMultiplier >= 3.0)
    assert.ok(a2Combat.hpMultiplier >= 2.5)
    assert.ok(getWave15FinalBossHp('carbon_sector') * a1Combat.hpMultiplier >= 450000)
    assert.equal(a1Combat.totalPhases, 3)

    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 960, y: 820, hero })
    const w15Boss = new Enemy({
      x: 960,
      y: 360,
      enemyData: getAreaBossTemplateForWave('carbon_sector', 15),
      target: player,
      isBoss: true,
      isStationaryBoss: true,
      isFinalBoss: true,
      anchorPos: { x: 960, y: 360 },
      arenaBounds: { left: 320, top: 140, width: 1280, height: 720 }
    })
    w15Boss.isSpawning = false
    w15Boss.maxHealth = 480000
    w15Boss.health = 480000
    w15Boss.damageReduction = a1Combat.damageReduction
    w15Boss.enableEnrage = true
    assert.equal(w15Boss.bossPhase, 1)

    // Phase 2 triggers cleanly at <= 66% HP (even against massive spike damage, clamps to phase threshold)
    w15Boss.takeDamage(500000)
    assert.equal(w15Boss.bossPhase, 2)
    assert.equal(w15Boss.health, Math.floor(480000 * 0.66))
    assert.equal(w15Boss.pendingPhaseAnnouncement, 2)
    assert.ok(w15Boss.phaseTransitionTimer > 0)
    assert.equal(w15Boss.telegraphs[0]?.kind, 'rotating_cross_lasers')

    // Rotating cross lasers advance rotation smoothly, have radial dodge gaps >= 150px, and avoid hits inside gaps
    const crossAtk = w15Boss.telegraphs[0]!
    const preSpinAngle = crossAtk.angle!
    crossAtk.hasTriggered = true
    w15Boss.phaseTransitionTimer = 0
    w15Boss.update(0.4, player)
    assert.notEqual(crossAtk.angle, preSpinAngle)

    const crossSegments = getRotatingCrossLaserSegments(crossAtk)
    assert.ok(crossSegments.length >= 3, 'Spinning cross lasers should be broken into multiple segments')
    for (let i = 0; i < crossSegments.length - 1; i++) {
      const gapWidth = crossSegments[i + 1][0] - crossSegments[i][1]
      assert.ok(gapWidth >= 150, `Expected dodge gap >= 150px, got ${gapWidth}`)
    }
    const activeAngle = crossAtk.angle!
    const segMidDist = (crossSegments[1][0] + crossSegments[1][1]) / 2
    assert.equal(
      checkBossTelegraphHit(crossAtk, {
        x: crossAtk.x + Math.cos(activeAngle) * segMidDist,
        y: crossAtk.y + Math.sin(activeAngle) * segMidDist,
        radius: 18
      }),
      true
    )
    const gapMidDist = (crossSegments[0][1] + crossSegments[1][0]) / 2
    assert.equal(
      checkBossTelegraphHit(crossAtk, {
        x: crossAtk.x + Math.cos(activeAngle) * gapMidDist,
        y: crossAtk.y + Math.sin(activeAngle) * gapMidDist,
        radius: 18
      }),
      false
    )

    // Void Meteor Salvo creates 7 blast zones in Phase 2+
    const salvoAtk = w15Boss.spawnTelegraphedAttack('void_meteor_salvo')!
    assert.equal(salvoAtk.kind, 'void_meteor_salvo')
    assert.equal(salvoAtk.subTargets?.length, 7)
    const firstZone = salvoAtk.subTargets![0]
    assert.equal(
      checkBossTelegraphHit(salvoAtk, { x: firstZone.x, y: firstZone.y, radius: 16 }),
      true
    )

    // Phase 3 triggers cleanly at <= 33% HP and spawns Singularity Grid + Enraged Overdrive
    w15Boss.telegraphs = []
    w15Boss.takeDamage(500000)
    assert.equal(w15Boss.bossPhase, 3)
    assert.equal(w15Boss.isEnraged, true)
    assert.equal(w15Boss.health, Math.floor(480000 * 0.33))
    assert.equal(w15Boss.pendingPhaseAnnouncement, 3)
    const gridAtk = w15Boss.telegraphs[0]!
    assert.equal(gridAtk.kind, 'singularity_grid')
    assert.equal(gridAtk.gridRects?.length, 4)

    // Singularity Grid hits inside beam corridor and leaves safe cells between lanes
    const vLane = gridAtk.gridRects![0]
    assert.equal(
      checkBossTelegraphHit(gridAtk, {
        x: vLane.x + vLane.width / 2,
        y: vLane.y + vLane.height / 2,
        radius: 16
      }),
      true
    )
    assert.equal(
      checkBossTelegraphHit(gridAtk, {
        x: gridAtk.bounds!.left + 40,
        y: gridAtk.bounds!.top + 40,
        radius: 16
      }),
      false
    )

    // Phase 3 escalates shooter volleys to 6 homing seekers
    w15Boss.projectiles = []
    w15Boss.attackPatternIndex = 0
    w15Boss.shootCooldown = 0
    w15Boss.phaseTransitionTimer = 0
    w15Boss.update(0.05, player)
    const p3Seekers = w15Boss.projectiles.filter((p) => (p.homingTurnRate ?? 0) > 0)
    assert.equal(p3Seekers.length, 6)
  })

  it('separates Omega Overlord and Solar Archon Seraph attack phases', () => {
    assert.equal(getWave15BossAttackKind('omega_overlord', 1, 0), 'closing_side_lasers')
    assert.equal(getWave15BossAttackKind('solar_archon_seraph', 1, 0), 'pursuit_beam')
    assert.equal(getWave15BossAttackKind('omega_overlord', 2, 0), 'rotating_cross_lasers')
    assert.equal(getWave15BossAttackKind('solar_archon_seraph', 2, 0), 'pursuit_beam')
    assert.equal(getWave15BossAttackKind('omega_overlord', 3, 0), 'singularity_grid')
    assert.equal(getWave15BossAttackKind('solar_archon_seraph', 3, 0), 'cosmic_laser_walls')

    const player = new Player({ x: 900, y: 860, hero: heroes[0] })
    const seraph = new Enemy({
      x: 900,
      y: 360,
      enemyData: getAreaBossTemplateForWave('astral_citadel', 15),
      target: player,
      isBoss: true,
      isStationaryBoss: true,
      isWave15SpecialBoss: true,
      anchorPos: { x: 900, y: 360 },
      arenaBounds: { left: 260, top: 140, width: 1280, height: 720 }
    })
    seraph.isSpawning = false
    seraph.specialCooldown = 100
    const opening = seraph.spawnTelegraphedAttack()
    assert.equal(opening?.kind, 'pursuit_beam')
    assert.equal(opening?.accentPrimary, '#FACC15')
    assert.equal(opening?.warningLabel, 'SERAPH SUNLANCE — BREAK THE LOCK!')

    seraph.telegraphs = []
    seraph.takeDamage(55_000)
    assert.equal(seraph.bossPhase, 2)
    assert.equal(seraph.telegraphs[0]?.kind, 'pursuit_beam')

    seraph.telegraphs = []
    for (let hit = 0; hit < 8 && seraph.bossPhase < 3; hit++) {
      seraph.takeDamage(50_000)
    }
    assert.equal(seraph.bossPhase, 3)
    const crownLattice = seraph.telegraphs[0]
    assert.equal(crownLattice?.kind, 'cosmic_laser_walls')
    assert.equal(crownLattice?.warningLabel, '⚠ SERAPH CROWN LATTICE — WEAVE GAPS!')
    assert.ok(crownLattice?.gridLines?.some((line) => line.color === '#FACC15'))
    assert.ok(crownLattice?.gridLines?.some((line) => line.color === '#34D399'))
  })

  it('gives Astral Scourge a damaging tail and a delayed two-phase arena rush', () => {
    const scourge = new Enemy({
      x: 500,
      y: 500,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    scourge.isSpawning = false

    assert.equal(scourge.isAstralScourge, true)
    assert.equal(scourge.maxHealth, ASTRAL_SCOURGE_PHASE_ONE_HP)

    const tail = scourge.dogSegments[scourge.dogSegments.length - 1]
    assert.equal(
      checkAstralScourgeTailHit(scourge, { x: tail.x, y: tail.y, radius: 12 }),
      true
    )
    assert.equal(checkAstralScourgeTailHit(scourge, { x: 0, y: 0, radius: 12 }), false)

    scourge.damageReduction = 0
    assert.equal(scourge.takeDamage(ASTRAL_SCOURGE_PHASE_ONE_HP), false)
    assert.equal(scourge.bossPhase, 1)
    assert.equal(scourge.health, 0)
    assert.equal(scourge.isAstralScourgeIntermission, true)
    assert.equal(
      scourge.astralPhaseTwoActivationTimer,
      ASTRAL_SCOURGE_PHASE_TWO_DELAY_SECONDS
    )
    assert.equal(scourge.pendingAstralScourgePhaseOneDeath, true)
    assert.equal(scourge.pendingAstralPhaseTwoCutscene, false)
    assert.equal(scourge.maxHealth, ASTRAL_SCOURGE_PHASE_ONE_HP)

    scourge.update(ASTRAL_SCOURGE_PHASE_TWO_DELAY_SECONDS - 0.1)
    assert.equal(scourge.isAstralScourgeIntermission, true)
    assert.equal(scourge.bossPhase, 1)
    assert.equal(scourge.maxHealth, ASTRAL_SCOURGE_PHASE_ONE_HP)

    scourge.update(0.11)
    assert.equal(scourge.isAstralScourgeIntermission, false)
    assert.equal(scourge.bossPhase, 2)
    assert.equal(scourge.maxHealth, ASTRAL_SCOURGE_PHASE_TWO_HP)
    assert.equal(scourge.health, ASTRAL_SCOURGE_PHASE_TWO_HP)
    assert.equal(scourge.isAlive, true)
    assert.equal(scourge.pendingAstralPhaseTwoCutscene, true)

    scourge.beginAstralScourgePhaseTwoRush({ x: 300, y: -160 }, { x: 1200, y: 1500 })
    assert.equal(scourge.dogSegments.length, ASTRAL_SCOURGE_PHASE_TWO_SEGMENT_COUNT)
    assert.ok(
      scourge.dogSegments.length * 24 >= 2 * Math.PI * ASTRAL_SCOURGE_PHASE_TWO_ORBIT_RADIUS
    )
    assert.equal(scourge.isAstralPhaseTwoRushing, true)
    scourge.update(ASTRAL_SCOURGE_PHASE_TWO_CUTSCENE_SECONDS)
    assert.equal(scourge.isAstralPhaseTwoRushing, false)
    assert.ok(Math.abs(scourge.getCenter().x - 1200) < 1)
    assert.ok(Math.abs(scourge.getCenter().y - 1500) < 1)

    scourge.isSpawning = false
    scourge.phaseTransitionTimer = 0
    assert.equal(scourge.takeDamage(ASTRAL_SCOURGE_PHASE_TWO_HP), true)
    assert.equal(scourge.isAlive, false)

    const phaseTwoTheme = getAstralScourgePhaseTwoCutsceneTheme()
    assert.equal(phaseTwoTheme.presentation, 'dialogue')
    assert.equal(phaseTwoTheme.line1, "IT'S NOT OVER YET")
  })

  it('keeps Astral Scourge moving through the player after a phase-two ram', () => {
    const scourge = new Enemy({
      x: 100,
      y: 470,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    const player = new Player({ x: 420, y: 470, hero: heroes[0] })
    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.specialCooldown = 100
    scourge.shootCooldown = 100
    const movementState = scourge as unknown as {
      dogDashCooldown: number
      astralRamSpeed: number
    }
    movementState.dogDashCooldown = 100

    const playerCenter = player.getCenter()
    let maximumOvershoot = 0
    for (let step = 0; step < 26; step++) {
      scourge.update(0.05, player)
      maximumOvershoot = Math.max(
        maximumOvershoot,
        scourge.getCenter().x - playerCenter.x
      )
    }

    assert.ok(
      maximumOvershoot > 0 && maximumOvershoot < 300,
      `The ram should overshoot briefly, but stay controlled (observed ${Math.round(maximumOvershoot)} units)`
    )
    assert.ok(
      scourge.getCenter().x > playerCenter.x || scourge.velocity.x > 0,
      'The boss should retain forward momentum as it passes the player'
    )
    assert.ok(movementState.astralRamSpeed > 0, 'Normal pursuit should accelerate into the ram')
    assert.equal(
      movementState.dogDashCooldown,
      100,
      'Phase-two ramming must not depend on the separate periodic dash cooldown'
    )
  })

  it('enforces a 20-second cooldown after a completed Astral orbital grid', () => {
    const scourge = new Enemy({
      x: 500,
      y: 500,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    const player = new Player({ x: 700, y: 680, hero: heroes[0] })
    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.specialCooldown = 100
    scourge.shootCooldown = 100
    scourge.update(0.01, player)

    const grid = scourge.spawnTelegraphedAttack('astral_orbital_grid')!
    grid.chargeTimer = grid.chargeDuration - 0.01
    scourge.update(0.02, player)
    assert.equal(grid.hasTriggered, true)

    grid.activeTimer = grid.activeDuration - 0.001
    scourge.update(0.002, player)
    assert.equal(scourge.telegraphs.includes(grid), false)
    const cooldownState = scourge as unknown as { astralGridCooldownRemaining: number }
    assert.equal(
      cooldownState.astralGridCooldownRemaining,
      ASTRAL_SCOURGE_PHASE_TWO_GRID_COOLDOWN_SECONDS
    )

    const originalRandom = Math.random
    try {
      Math.random = () => 0
      const blockedGrid = scourge.spawnTelegraphedAttack('astral_orbital_grid')
      assert.equal(
        blockedGrid?.kind,
        'astral_targeted_lasers',
        'A forced grid selection should resolve to another Phase 2 pattern during cooldown'
      )
      scourge.telegraphs = []

      for (let step = 0; step < 199; step++) scourge.update(0.1, player)
      scourge.update(0.09, player)
      assert.ok(cooldownState.astralGridCooldownRemaining > 0)
      const beforeBoundary = scourge.spawnTelegraphedAttack('astral_orbital_grid')
      assert.notEqual(beforeBoundary?.kind, 'astral_orbital_grid')
      scourge.telegraphs = []

      scourge.update(0.01, player)
      assert.equal(cooldownState.astralGridCooldownRemaining, 0)
      const atBoundary = scourge.spawnTelegraphedAttack('astral_orbital_grid')
      assert.equal(atBoundary?.kind, 'astral_orbital_grid')
    } finally {
      Math.random = originalRandom
    }
  })

  it('locks Astral Scourge into a formed circle and keeps weighted grids stationary', () => {
    const scourge = new Enemy({
      x: 500,
      y: 500,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    const player = new Player({ x: 700, y: 680, hero: heroes[0] })
    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.specialCooldown = 100
    scourge.update(0.01, player)
    const startingHead = scourge.getCenter()
    scourge.dogSegments = Array.from({ length: ASTRAL_SCOURGE_PHASE_TWO_SEGMENT_COUNT }, (_, index) => ({
      x: startingHead.x,
      y: startingHead.y - (index + 1) * 2,
      angle: Math.PI / 2
    }))

    const grid = scourge.spawnTelegraphedAttack('astral_orbital_grid')
    assert.ok(grid)
    assert.equal(grid?.kind, 'astral_orbital_grid')
    assert.ok([6, 8, 10].includes(grid?.gridLines?.length ?? 0))
    assert.ok((grid?.gridLines?.filter((line) => line.aimMode === 'random').length ?? 0) >= 3)
    assert.ok(grid?.gridLines?.every((line) => line.aimMode === 'random'))
    assert.ok(grid?.gridLines?.every((line) => line.width <= 6))
    assert.ok([3, 4, 5].includes(grid?.gridOffsets?.length ?? 0))
    assert.equal(grid?.orbitRadius, ASTRAL_SCOURGE_PHASE_TWO_ORBIT_RADIUS)
    assert.equal(grid?.chargeDuration, 5)
    assert.equal(grid?.laserDuration, 1.8, 'The firing window expands to multiple volleys after ring lock')
    assert.equal(grid?.escapeDuration, 1.35)
    assert.ok(Math.abs((grid?.activeDuration ?? 0) - 3.15) < 0.001)
    const firstGridLine = grid!.gridLines![0]
    assert.equal(
      checkBossTelegraphHit(grid!, {
        x: (firstGridLine.x1 + firstGridLine.x2) / 2,
        y: (firstGridLine.y1 + firstGridLine.y2) / 2,
        radius: 10
      }),
      false
    )

    const fixedOrbitCenter = { x: grid!.orbitCenterX!, y: grid!.orbitCenterY! }
    const fixedGridLines = grid!.gridLines!.map((line) => ({ ...line }))
    player.x += 45
    scourge.projectiles = []
    scourge.shootCooldown = 0
    scourge.slowMultiplier = 0.55
    scourge.update(0.1, player)
    assert.equal(scourge.projectiles.length, 0)
    assert.ok(
      Math.abs(
        Math.hypot(
          scourge.getCenter().x - fixedOrbitCenter.x,
          scourge.getCenter().y - fixedOrbitCenter.y
        ) - grid!.orbitRadius!
      ) < 2
    )
    assert.equal(grid!.orbitCenterX, fixedOrbitCenter.x)
    assert.equal(grid!.orbitCenterY, fixedOrbitCenter.y)
    assert.deepEqual(grid!.gridLines, fixedGridLines, 'The grid must not track player movement')

    for (let step = 0; step < 50; step++) {
      scourge.update(0.1, player)
    }
    assert.equal(grid!.hasTriggered, true)
    assert.equal(grid!.ringLocked, true)
    assert.equal(grid!.ringLockedSegments?.length, ASTRAL_SCOURGE_PHASE_TWO_SEGMENT_COUNT)
    assert.ok(grid!.gridPulseCount === 3 || grid!.gridPulseCount === 4)
    assert.equal(grid!.gridPulseIndex, 0)
    assert.equal(grid!.gridPulseFiring, false)
    assert.equal(grid!.gridPulseWarningDuration, 0.74)
    assert.equal(grid!.gridPulseFirstWarningDuration, 0.74)
    assert.equal(grid!.gridPulseFollowupWarningDuration, 0.64)
    assert.equal(grid!.gridPulseFireDuration, 0.34)
    assert.equal(grid!.gridPulseGapDuration, 0.22)
    const expectedLaserDuration =
      grid!.gridPulseFirstWarningDuration! +
      grid!.gridPulseFireDuration! +
      (grid!.gridPulseCount! - 1) *
        (grid!.gridPulseFollowupWarningDuration! +
          grid!.gridPulseFireDuration! +
          grid!.gridPulseGapDuration!)
    assert.ok(Math.abs(grid!.laserDuration! - expectedLaserDuration) < 0.001)
    assert.ok(Math.abs(grid!.activeDuration - (expectedLaserDuration + 1.35)) < 0.001)
    const lockedSegments = grid!.ringLockedSegments!.map((segment) => ({ ...segment }))
    const lockedLines = grid!.gridLines!.map((line) => ({ ...line }))
    const lockedHead = { x: grid!.ringLockedHeadX!, y: grid!.ringLockedHeadY! }
    const lockedRadii = lockedSegments.map((segment) =>
      Math.hypot(segment.x - fixedOrbitCenter.x, segment.y - fixedOrbitCenter.y)
    )
    assert.ok(
      lockedRadii.every((radius) => Math.abs(radius - grid!.orbitRadius!) < 5),
      'All segments should be on the completed circle when the grid begins'
    )

    player.x += 110
    scourge.slowMultiplier = 0.55
    scourge.update(0.25, player)
    assert.deepEqual(scourge.dogSegments, lockedSegments, 'Tail segments should remain frozen after the circle forms')
    assert.deepEqual(scourge.getCenter(), lockedHead, 'The head should remain fixed during the grid firing window')
    assert.deepEqual(grid!.gridLines, lockedLines, 'The grid should stay at its original world position')

    scourge.update(0.25, player)
    scourge.update(0.25, player)
    assert.equal(grid!.gridPulseFiring, true, 'Each grid pulse warns before its damage window')
    const firstPulseLines = grid!.gridLines!.map((line) => ({ ...line }))
    const pulsePoint = firstPulseLines[0]
    assert.equal(
      checkBossTelegraphHit(grid!, {
        x: (pulsePoint.x1 + pulsePoint.x2) / 2,
        y: (pulsePoint.y1 + pulsePoint.y2) / 2,
        radius: 10
      }),
      true
    )
    while (grid!.gridPulseIndex === 0) scourge.update(0.1, player)
    assert.equal(grid!.gridPulseIndex, 1)
    assert.equal(grid!.gridPulseWarningDuration, 0.64)
    assert.equal(grid!.gridPulseFiring, false)
    assert.notDeepEqual(grid!.gridLines, firstPulseLines, 'Each volley should roll a fresh grid orientation')
    assert.deepEqual(scourge.dogSegments, lockedSegments)
    assert.deepEqual(scourge.getCenter(), lockedHead)

    grid!.activeTimer = grid!.laserDuration!
    const distanceBeforeEscape = Math.hypot(
      scourge.getCenter().x - player.getCenter().x,
      scourge.getCenter().y - player.getCenter().y
    )
    assert.equal(checkBossTelegraphHit(grid!, { x: grid!.x, y: grid!.y, radius: 10 }), false)
    scourge.update(0.1, player)
    assert.equal(grid!.isEscaping, true)
    const distanceAfterEscape = Math.hypot(
      scourge.getCenter().x - player.getCenter().x,
      scourge.getCenter().y - player.getCenter().y
    )
    assert.ok(distanceAfterEscape > distanceBeforeEscape + 40)

    assert.equal(scourge.spawnTelegraphedAttack('rotating_cross_lasers')?.kind, 'astral_orbital_grid')
    const nextAttacks = Array.from({ length: 5 }, () => scourge.spawnTelegraphedAttack())
    assert.ok(nextAttacks.every((attack) => attack?.kind !== 'rotating_cross_lasers'))
    assert.ok(nextAttacks.every((attack) => attack?.kind !== 'cosmic_orb_barrage'))
    assert.ok(
      nextAttacks.every((attack) =>
        [
          'astral_orbital_grid',
          'astral_targeted_lasers',
          'cosmic_laser_walls',
          'cosmic_portal_lunge',
          'astral_constellation_collapse',
          'astral_tail_comet_sweep',
          'astral_gravity_well_crossfire',
          'astral_eclipse_portal_barrage',
          'astral_falling_star_lanes'
        ].includes(
          attack?.kind ?? ''
        )
      )
    )

    const targeted = scourge.spawnTelegraphedAttack('astral_targeted_lasers')
    assert.equal(targeted?.gridLines?.length, 3)
    assert.ok(targeted?.gridLines?.every((line) => line.aimMode === 'targeted' && line.width <= 6))
    assert.equal(targeted?.targetLockTime, 0.28)
    assert.equal(
      checkBossTelegraphHit(targeted!, {
        x: player.getCenter().x,
        y: player.getCenter().y,
        radius: 10
      }),
      true
    )

    scourge.telegraphs = []
    scourge.projectiles = []
    scourge.shootCooldown = 0
    scourge.specialCooldown = 100
    scourge.update(0.01, player)
    assert.equal(scourge.projectiles.length, 3)
    assert.ok(
      Math.hypot(scourge.velocity.x, scourge.velocity.y) > 0,
      'Normal Phase 2 pursuit should keep the Scourge moving after retreat'
    )

    const lines = getAstralOrbitalGridLines({ x: 0, y: 0 }, Math.PI / 4, [-120, 0, 120])
    assert.equal(lines.length, 6)
    assert.ok(lines.every((line) => line.width < 10))
    const perpendicularFamily = lines[3]
    assert.ok(Math.abs(Math.abs(Math.atan2(
      perpendicularFamily.y2 - perpendicularFamily.y1,
      perpendicularFamily.x2 - perpendicularFamily.x1
    ) - Math.atan2(lines[0].y2 - lines[0].y1, lines[0].x2 - lines[0].x1)) - Math.PI / 2) < 0.001)

    assert.equal(getAstralScourgePhaseTwoAttackKind(0), 'astral_orbital_grid')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.39), 'astral_orbital_grid')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.4), 'astral_targeted_lasers')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.5), 'cosmic_laser_walls')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.6), 'cosmic_portal_lunge')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.7), 'astral_constellation_collapse')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.76), 'astral_tail_comet_sweep')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.82), 'astral_gravity_well_crossfire')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.88), 'astral_eclipse_portal_barrage')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.94), 'astral_falling_star_lanes')
    assert.equal(getAstralScourgePhaseTwoAttackKind(0.99, false), 'astral_falling_star_lanes')
    assert.equal(getAstralTargetedLaserLines({ x: 0, y: 0 }, { x: 100, y: 0 }).length, 3)
  })

  it('adds five telegraphed Astral phase-two attacks with safe firing windows', () => {
    const kinds = [
      'astral_constellation_collapse',
      'astral_tail_comet_sweep',
      'astral_gravity_well_crossfire',
      'astral_eclipse_portal_barrage',
      'astral_falling_star_lanes'
    ] as const
    const player = new Player({ x: 700, y: 680, hero: heroes[0] })
    const camera = new Camera({ width: 1280, height: 720 })
    let drawCalls = 0
    const ctx = new Proxy({}, {
      get: (_target, key) => key === 'measureText'
        ? () => ({ width: 90 })
        : (...args: unknown[]) => {
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg))
          drawCalls++
        },
      set: () => true
    }) as CanvasRenderingContext2D

    for (const kind of kinds) {
      const scourge = new Enemy({
        x: 500,
        y: 500,
        enemyData: AREA_TWO_BOSSES[3],
        isBoss: true,
        isFinalBoss: true
      })
      scourge.arenaBounds = { left: 0, top: 0, width: 1280, height: 720 }
      scourge.isSpawning = false
      scourge.bossPhase = 2
      scourge.specialCooldown = 100
      scourge.shootCooldown = 100
      scourge.update(0.01, player)

      const attack = scourge.spawnTelegraphedAttack(kind)!
      assert.equal(attack.kind, kind)
      assert.equal(attack.chargeDuration > 1, true)
      assert.equal(attack.gridPulseCount, kind === 'astral_gravity_well_crossfire' ? 8 : 3)
      if (kind === 'astral_gravity_well_crossfire') {
        assert.equal(attack.chargeDuration, 2.2)
        assert.equal(attack.activeDuration, 6.8)
        assert.equal(attack.x, 640, 'the black hole should use the arena’s horizontal center')
        assert.equal(attack.y, 360, 'the black hole should use the arena’s vertical center')
      }
      if (kind === 'astral_falling_star_lanes') {
        assert.ok(attack.gridLines!.every((line) => line.y1 === 0 && line.y2 === 720))
      }
      assert.ok((attack.gridLines?.length ?? 0) >= 3, `${kind} should have a visible warning pattern`)
      assert.ok((attack.subTargets?.length ?? 0) > 0, `${kind} should show its star/portal markers`)
      const callsBeforeWarning = drawCalls
      scourge.drawTelegraphs(ctx, camera)
      assert.ok(drawCalls > callsBeforeWarning, `${kind} warning should render`)
      const firstLine = attack.gridLines![0]
      const target = {
        x: (firstLine.x1 + firstLine.x2) / 2,
        y: (firstLine.y1 + firstLine.y2) / 2,
        radius: 8
      }
      const launchesProjectiles =
        kind === 'astral_gravity_well_crossfire' ||
        kind === 'astral_eclipse_portal_barrage' ||
        kind === 'astral_falling_star_lanes'
      assert.equal(checkBossTelegraphHit(attack, target), false, `${kind} warning must be safe`)
      attack.hasTriggered = true
      assert.equal(checkBossTelegraphHit(attack, target), false, `${kind} should pause between volleys`)
      attack.gridPulseFiring = true
      assert.equal(
        checkBossTelegraphHit(attack, target),
        !launchesProjectiles,
        `${kind} should use the intended beam or projectile collision`
      )

      attack.gridPulseFiring = false
      attack.activeTimer = 0
      attack.gridPulseIndex = 0
      const firstVolleyLines = attack.gridLines!.map((line) => ({ ...line }))
      const firstWarning = attack.gridPulseFirstWarningDuration ?? 0.72
      const followupWarning = attack.gridPulseFollowupWarningDuration ?? firstWarning
      const fireDuration = attack.gridPulseFireDuration ?? 0.36
      const gapDuration = attack.gridPulseGapDuration ?? 0.25
      const firstFireElapsed = firstWarning + 0.02
      scourge.update(firstFireElapsed, player)
      assert.equal(attack.gridPulseFiring, true, `${kind} first volley should start after its warning`)
      const callsBeforeVolley = drawCalls
      scourge.drawTelegraphs(ctx, camera)
      assert.ok(drawCalls > callsBeforeVolley, `${kind} volley should render`)
      if (launchesProjectiles) {
        assert.equal(scourge.projectiles.length, attack.gridLines!.length)
        assert.ok(scourge.projectiles.every((projectile) => projectile.isCosmicStar))
        if (kind === 'astral_gravity_well_crossfire') {
          assert.ok(
            scourge.projectiles.every((projectile) => {
              const targetX = projectile.astralCurveTargetX ?? attack.x
              const targetY = projectile.astralCurveTargetY ?? attack.y
              const targetRadius = Math.hypot(targetX - attack.x, targetY - attack.y)
              return targetRadius >= 120 && targetRadius <= 140 && projectile.astralCurveRate !== undefined
            }),
            'Gravity stars should curve toward the edge of the marked safe core'
          )
        }
      }
      const firstPeriod = firstWarning + fireDuration + gapDuration
      const followupFireElapsed = firstPeriod + followupWarning + 0.02
      scourge.update(followupFireElapsed - firstFireElapsed, player)
      assert.equal(attack.gridPulseIndex, 1, `${kind} should advance to its next volley`)
      assert.notDeepEqual(attack.gridLines, firstVolleyLines, `${kind} should change its locked pattern between volleys`)
      assert.equal(attack.gridPulseFiring, true, `${kind} follow-up volley should fire after its warning`)
      if (launchesProjectiles) {
        assert.equal(scourge.projectiles.length, attack.gridLines!.length * 2)
        assert.ok(scourge.projectiles.every((projectile) => projectile.isCosmicStar))
        if (kind === 'astral_falling_star_lanes') {
          assert.ok(scourge.projectiles.some((projectile) => projectile.y > 0))
        }
      }
    }
  })

  it('forms a centered black hole, keeps the Scourge moving, pulls in star volleys, and blocks the ring', () => {
    const player = new Player({ x: 1080, y: 620, hero: heroes[0] })
    const scourge = new Enemy({
      x: 470,
      y: 430,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    scourge.arenaBounds = { left: 0, top: 0, width: 1280, height: 720 }
    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.specialCooldown = 100
    scourge.shootCooldown = 100
    scourge.update(0.01, player)

    const attack = scourge.spawnTelegraphedAttack('astral_gravity_well_crossfire')!
    assert.equal(attack.x, 640)
    assert.equal(attack.y, 360)
    assert.equal(attack.chargeDuration, 2.2)
    assert.equal(attack.activeDuration, 6.8)
    const beforeCharge = scourge.getCenter()
    scourge.update(attack.chargeDuration, player)
    assert.equal(attack.hasTriggered, true, 'the event horizon should open after the two-second formation')
    const afterFormation = scourge.getCenter()
    assert.ok(
      Math.hypot(afterFormation.x - beforeCharge.x, afterFormation.y - beforeCharge.y) > 1,
      'the Scourge should keep flying while the black hole forms'
    )

    const originalRandom = Math.random
    let attemptedRing: BossTelegraphAttack | null = null
    try {
      Math.random = () => 0
      attemptedRing = scourge.spawnTelegraphedAttack()
    } finally {
      Math.random = originalRandom
    }
    assert.notEqual(attemptedRing?.kind, 'astral_orbital_grid')
    if (attemptedRing) {
      const index = scourge.telegraphs.indexOf(attemptedRing)
      if (index >= 0) scourge.telegraphs.splice(index, 1)
    }

    const centerBeforeVolley = scourge.getCenter()
    scourge.update(0.4, player)
    assert.equal(attack.gridPulseIndex, 0)
    assert.equal(attack.gridPulseFiring, true)
    assert.equal(scourge.projectiles.length, 6)
    const firstStar = scourge.projectiles[0]
    const distanceBeforeTravel = Math.hypot(firstStar.x - attack.x, firstStar.y - attack.y)
    scourge.update(0.1, player)
    const distanceAfterTravel = Math.hypot(firstStar.x - attack.x, firstStar.y - attack.y)
    assert.ok(distanceAfterTravel < distanceBeforeTravel, 'the stars should bend inward toward the black hole')
    const centerDuringAttack = scourge.getCenter()
    assert.ok(
      Math.hypot(centerDuringAttack.x - centerBeforeVolley.x, centerDuringAttack.y - centerBeforeVolley.y) > 1,
      'the Scourge should continue moving during the active black-hole phase'
    )

    let maxLiveStars = scourge.projectiles.length
    for (let step = 0; step < 60; step++) {
      scourge.update(0.1, player)
      maxLiveStars = Math.max(maxLiveStars, scourge.projectiles.length)
    }
    assert.ok(scourge.telegraphs.includes(attack), 'the black-hole phase should last for its full duration')
    assert.ok(maxLiveStars > 6, 'repeated inward star volleys should overlap during the attack')
    for (let step = 0; step < 4; step++) scourge.update(0.1, player)
    assert.equal(scourge.telegraphs.includes(attack), false, 'the black-hole phase should end after 6–8 seconds')
  })

  it('sets base crit chance to 0% and introduces unlockable Storm Assassin hero (hero_07)', async () => {
    // 1. Base critical chance calibrated to 0%
    assert.equal(CRIT_CONFIG.BASE_CRIT_CHANCE, 0)
    const noBonusCrit = rollCriticalHit({ baseDamage: 100, rng: () => 0 })
    assert.equal(noBonusCrit.isCrit, false)
    assert.equal(noBonusCrit.damage, 100)
    const landCrit = rollCriticalHit({ baseDamage: 100, heroCritChance: 0.01, rng: () => 0.005 })
    assert.equal(landCrit.isCrit, true)
    assert.equal(landCrit.damage, 200)

    // 2. Canonical seed remains 6 heroes while full roster & database include Storm Assassin + Endgame Heroes (11 total)
    assert.equal(validateSeedData().valid, true)
    assert.equal(heroes.length, 6)
    assert.equal(ALL_HEROES.length, 11)
    const dbHeroes = await getHeroes()
    assert.equal(dbHeroes.length, 11)

    const stormSpec = getUnlockableHeroSpec('hero_07')!
    assert.ok(stormSpec)
    assert.equal(stormSpec.name, 'Storm Assassin')
    assert.equal(stormSpec.archetype, 'Crit Striker')
    assert.equal(stormSpec.hp, 115)
    assert.equal(stormSpec.speed, 1.42)
    assert.equal(stormSpec.starting_upgrade_id, 'upg_06')
    assert.equal(stormSpec.unlockWave, 8)
    assert.equal(stormSpec.unlockCoinCost, 1500)
    assert.equal(isUnlockableHero('hero_07'), true)
    assert.equal(isUnlockableHero('hero_01'), false)

    // 3. Storm Assassin entity, buffed passive scaling & 5-tier Hero Mastery
    const stormPlayer = new Player({ hero: stormSpec })
    assert.equal(stormPlayer.maxHealth, 115)
    assert.equal(stormPlayer.speed, 1.42 * GAME_CONFIG.BASE_PLAYER_SPEED)
    assert.equal(getHeroAbility('hero_07').abilityName, 'Overcharge Execution')
    assert.equal(HERO_MASTERY_TIERS.hero_07.length, 5)

    const lv0Storm = getStormAssassinConfig(0)
    const lv5Storm = getStormAssassinConfig(5)
    assert.ok(lv0Storm.critChanceBonus >= 0.22)
    assert.ok(lv5Storm.critChanceBonus >= 0.55)
    assert.ok(lv0Storm.critDamageBonus >= 0.5)
    assert.ok(lv5Storm.critDamageBonus >= 1.5)
    assert.ok(lv0Storm.fireRateBonus >= 0.15)
    assert.ok(lv5Storm.fireRateBonus > lv0Storm.fireRateBonus)
    assert.ok(lv0Storm.bossStrikeRatio >= 0.55)
    assert.ok(lv5Storm.stormArcTargets > lv0Storm.stormArcTargets)
    assert.ok(lv5Storm.stormArcDamageRatio > lv0Storm.stormArcDamageRatio)
    assert.equal(getHeroCritBonuses('hero_07', 0).critChanceBonus, lv0Storm.critChanceBonus)
    assert.equal(getHeroCritBonuses('hero_01', 5).critChanceBonus, 0)
    assert.equal(getHeroFireRateBonus('hero_07', 0), lv0Storm.fireRateBonus)
    assert.equal(getHeroFireRateBonus('hero_01', 5), 0)
    assert.ok(getWeaponCritProfile('upg_06').critChanceBonus >= 0.08)

    // 4. Starter heroes unlocked by default; Storm Assassin starts locked & blocks upgrades until unlocked
    const uidCoins = `test_storm_coins_${Date.now()}`
    assert.equal(isHeroUnlocked(uidCoins, 'hero_01'), true)
    assert.equal(isHeroUnlocked(uidCoins, 'hero_07'), false)

    const lockedUpgradeAttempt = purchaseHeroSignatureUpgrade(uidCoins, 'hero_07')
    assert.equal(lockedUpgradeAttempt.success, false)

    const poorUnlock = unlockHeroWithCoins(uidCoins, 'hero_07')
    assert.equal(poorUnlock.success, false)

    creditShopCoins(uidCoins, 2000)
    const coinUnlock = unlockHeroWithCoins(uidCoins, 'hero_07')
    assert.equal(coinUnlock.success, true)
    assert.equal(coinUnlock.costPaid, 1500)
    assert.equal(isHeroUnlocked(uidCoins, 'hero_07'), true)
    assert.equal(getShopAccountState(uidCoins).balance, 500)

    creditShopCoins(uidCoins, 5000)
    const sigUpgrade = purchaseHeroSignatureUpgrade(uidCoins, 'hero_07')
    assert.equal(sigUpgrade.success, true)
    assert.equal(getHeroUpgradeLevel(uidCoins, 'hero_07'), 1)

    // 5. Wave 8 milestone auto-unlock flow (and dev lock/unlock toggle)
    const uidWave = `test_storm_wave_${Date.now()}`
    assert.deepEqual(checkAndSyncMilestoneHeroUnlocks(uidWave, 7), [])
    assert.equal(isHeroUnlocked(uidWave, 'hero_07'), false)
    const unlockedByWave = checkAndSyncMilestoneHeroUnlocks(uidWave, 8)
    assert.equal(unlockedByWave.length, 1)
    assert.equal(unlockedByWave[0].id, 'hero_07')
    assert.equal(isHeroUnlocked(uidWave, 'hero_07'), true)

    setHeroUnlockedForDev(uidWave, 'hero_07', false)
    assert.equal(isHeroUnlocked(uidWave, 'hero_07'), false)
    setHeroUnlockedForDev(uidWave, 'hero_07', true)
    assert.equal(isHeroUnlocked(uidWave, 'hero_07'), true)

    // 6. Paired Mythic weapon: Tempest Sphere: Skyfall (pairs with Storm Assassin hero_07)
    const tempestWpn = getShopWeaponById('wpn_tempest_sphere')!
    assert.ok(tempestWpn)
    assert.equal(tempestWpn.rarity, 'mythic')
    assert.equal(tempestWpn.crateOnly, true)
    assert.equal(tempestWpn.pairedHeroId, 'hero_07')
    assert.ok(getWeaponCritProfile('wpn_tempest_sphere').critChanceBonus >= 0.25)
    assert.ok(getUpgradeLevelPerkHint('wpn_tempest_sphere', 1).length > 0)
    assert.ok(getUpgradeOverdriveHint('wpn_tempest_sphere').includes('LV 5 OVERDRIVE'))

    const genericSphere = getTempestSphereWeaponConfig(118, 1, 'hero_02')
    const pairedSphere = getTempestSphereWeaponConfig(118, 1, 'hero_07')
    const pairedSphereLv5 = getTempestSphereWeaponConfig(118, 5, 'hero_07')
    assert.equal(genericSphere.isPairedHero, false)
    assert.equal(pairedSphere.isPairedHero, true)
    assert.ok(pairedSphere.impactDamage > genericSphere.impactDamage * 1.4)
    assert.ok(pairedSphere.pulseDamage > genericSphere.pulseDamage * 1.5)
    assert.ok(pairedSphere.pulseRadius > pairedSphere.impactRadius * 1.4)
    assert.ok(pairedSphere.pulseRadius > genericSphere.pulseRadius)
    assert.ok(pairedSphere.sphereCount > genericSphere.sphereCount)
    assert.ok(pairedSphere.cooldownScale < 1)
    assert.equal(pairedSphereLv5.sphereCount, 4)

    const tempestLoadout = resolveStartingUpgradeIds({
      heroStartingUpgradeId: 'upg_06',
      equippedWeaponId: 'wpn_tempest_sphere'
    })
    assert.deepEqual(tempestLoadout, ['upg_06', 'wpn_tempest_sphere'])
  })

  it('mounts and animates all visible weapons on Player and sorts Armory gear stacks across all sort modes', () => {
    // 1. Every Shop weapon, canonical active weapon upgrade, and Area 2 weapon resolves a visual behavior
    for (const w of SHOP_WEAPONS) {
      const behavior = getWeaponVisualBehavior(w.id)
      assert.ok(behavior.label.length > 0, `Missing visual label for ${w.id}`)
      assert.ok(behavior.duration > 0)
    }
    for (const u of [...upgrades, ...AREA_TWO_UPGRADES]) {
      if (['upg_08', 'upg_09', 'upg_11', 'upg_15'].includes(u.id)) continue
      const behavior = getWeaponVisualBehavior(u.id)
      assert.ok(behavior.label.length > 0, `Missing visual label for ${u.id}`)
      assert.ok(behavior.duration > 0)
    }

    assert.equal(getWeaponVisualBehavior('wpn_muramasa').kind, 'melee_swing')
    assert.equal(getWeaponVisualBehavior('wpn_solar_flail').kind, 'flail_whip')
    assert.equal(getWeaponVisualBehavior('wpn_phantom_sniper').kind, 'ranged_recoil')
    assert.equal(getWeaponVisualBehavior('wpn_chrono_gatling').kind, 'gatling_spin')
    assert.equal(getWeaponVisualBehavior('wpn_crafted_solar_void_reaper').kind, 'melee_swing')
    assert.equal(getWeaponVisualBehavior('upg_a2_03').kind, 'spear_thrust')
    assert.equal(getWeaponVisualBehavior('wpn_storm_glaive').kind, 'glaive_spin')

    // 2. Player mounts ONLY actual weapons (wpn_* + handheld starters), filtering out upgrades/passives/summons
    assert.equal(isVisiblePlayerWeaponId('wpn_muramasa'), true)
    assert.equal(isVisiblePlayerWeaponId('wpn_tempest_sphere'), true)
    assert.equal(isVisiblePlayerWeaponId('upg_12'), true)
    assert.equal(isVisiblePlayerWeaponId('upg_13'), true)
    assert.equal(isVisiblePlayerWeaponId('upg_01'), false)
    assert.equal(isVisiblePlayerWeaponId('upg_04'), false)
    assert.equal(isVisiblePlayerWeaponId('upg_14'), false)
    assert.equal(isVisiblePlayerWeaponId('upg_17'), false)
    assert.equal(isVisiblePlayerWeaponId('upg_crit_01'), false)
    assert.equal(isVisiblePlayerWeaponId('upg_a2_04'), false)

    const vanguard = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 500, y: 500, hero: vanguard })
    assert.equal(player.getActiveWeapons().length, 1)
    assert.equal(player.getActiveWeapons()[0].id, 'upg_12')

    const engineer = heroes.find((h) => h.id === 'hero_03')!
    const engineerPlayer = new Player({ x: 500, y: 500, hero: engineer })
    assert.equal(engineerPlayer.getActiveWeapons().length, 0)

    player.setActiveWeapons([
      { id: 'wpn_muramasa', level: 3 },
      { id: 'upg_12', level: 5 },
      { id: 'upg_crit_01', level: 2 },
      { id: 'upg_04', level: 3 },
      { id: 'upg_01', level: 2 },
      { id: 'upg_17', level: 4 },
      { id: 'wpn_phantom_sniper', level: 2 },
      { id: 'wpn_muramasa', level: 4 }
    ])
    assert.deepEqual(
      player.getActiveWeapons().map((w) => w.id),
      ['wpn_muramasa', 'upg_12', 'wpn_phantom_sniper']
    )

    player.triggerWeaponAction('wpn_muramasa', Math.PI / 4)
    const firstSwing = player.getWeaponActionState('wpn_muramasa')!
    assert.ok(firstSwing)
    assert.equal(firstSwing.aimAngle, Math.PI / 4)
    assert.equal(firstSwing.swingParity, 1)
    assert.ok(firstSwing.timer > 0)

    player.update({ x: 0, y: 0 }, 0.1)
    const decayedSwing = player.getWeaponActionState('wpn_muramasa')!
    assert.ok(decayedSwing.timer < firstSwing.timer)

    // Re-triggering alternates swingParity for melee sweep arcs
    player.triggerWeaponAction('wpn_muramasa', 0)
    const secondSwing = player.getWeaponActionState('wpn_muramasa')!
    assert.equal(secondSwing.swingParity, -1)

    // 3. Armory sortGearStacks supports equipped, rarity_desc/asc, stars_desc, count_desc, power_desc, and name_asc
    const sortUser = `sort_armory_${Date.now()}`
    creditShopCoins(sortUser, 50000)
    const openDeterministic = (crateId: Parameters<typeof openSupplyCrate>[1], seq: number[]) => {
      let i = 0
      return openSupplyCrate(sortUser, crateId, () => seq[i++] ?? 0)
    }
    // Tactical: 0.65 (uncommon), 0.01 (wpn_plasma_lance) x3 -> fuse 2 to 1★, keep 1x 0★
    openDeterministic('crate_tactical', [0.65, 0.01])
    openDeterministic('crate_tactical', [0.65, 0.01])
    openDeterministic('crate_tactical', [0.65, 0.01])
    fuseGearStacks(sortUser, 'wpn_plasma_lance', 0)
    // Salvage: 0.05 (scrap), 0.01 (first scrap item) x2 so count=2
    openDeterministic('crate_salvage', [0.05, 0.01])
    openDeterministic('crate_salvage', [0.05, 0.01])
    // Mythic crate: 0.995 (mythic), 0.01 (wpn_muramasa)
    openDeterministic('crate_mythic', [0.995, 0.01])

    // Equip 0★ Plasma Lance so it tests equipped-first vs 1★ / mythic
    assert.equal(equipShopWeapon(sortUser, 'wpn_plasma_lance', 0).success, true)
    const state = getShopAccountState(sortUser)
    const stacks = getInventoryStacks(state)
    assert.ok(stacks.length >= 4)

    const byEquipped = sortGearStacks(stacks, 'equipped', state)
    assert.equal(byEquipped[0].itemId, 'wpn_plasma_lance')
    assert.equal(byEquipped[0].stars, 0)

    const byRarityDesc = sortGearStacks(stacks, 'rarity_desc', state)
    assert.equal(byRarityDesc[0].item.rarity, 'mythic')
    assert.equal(byRarityDesc[byRarityDesc.length - 1].item.rarity, 'scrap')

    const byRarityAsc = sortGearStacks(stacks, 'rarity_asc', state)
    assert.equal(byRarityAsc[0].item.rarity, 'scrap')
    assert.equal(byRarityAsc[byRarityAsc.length - 1].item.rarity, 'mythic')

    const byStarsDesc = sortGearStacks(stacks, 'stars_desc', state)
    assert.equal(byStarsDesc[0].stars, 1)

    const byCountDesc = sortGearStacks(stacks, 'count_desc', state)
    assert.equal(byCountDesc[0].count, 2)

    const byNameAsc = sortGearStacks(stacks, 'name_asc', state)
    for (let i = 1; i < byNameAsc.length; i++) {
      assert.ok(byNameAsc[i - 1].item.name.localeCompare(byNameAsc[i].item.name) <= 0)
    }

    const byPowerDesc = sortGearStacks(stacks, 'power_desc', state)
    assert.equal(byPowerDesc[0].itemId, 'wpn_muramasa')
  })

  it('computes detailed post-game summary metrics including DPS, crit rate, survival clock, and upgrade ordering', () => {
    assert.equal(formatSurvivalClock(0), '00:00')
    assert.equal(formatSurvivalClock(125), '02:05')
    assert.equal(formatSurvivalClock(3665), '1:01:05')

    const metrics = computePostGameMetrics({
      survivalSeconds: 300,
      coinsCollected: 120,
      enemiesDefeated: 450,
      totalDamageDealt: 180000,
      totalDamageTaken: 420,
      damageBlocked: 195,
      bossesDefeated: 3,
      totalHits: 1000,
      criticalHits: 125,
      highestHit: 2450,
      levelReached: 14,
      damageFreeWaveStreak: 6,
      heroName: 'Storm Assassin',
      areaName: 'Carbon Sector',
      upgrades: [
        { id: 'upg_12', name: 'Arc Slash', category: 'Melee Weapon', level: 5, isMaxLevel: true },
        { id: 'upg_04', name: 'Orbiting Pulse', category: 'AoE Weapon', level: 3, isMaxLevel: false },
        {
          id: 'wpn_tempest_sphere',
          name: 'Tempest Sphere',
          category: 'Shop Weapon',
          level: 4,
          isMaxLevel: false,
          isEquippedWeapon: true
        }
      ]
    })

    assert.equal(metrics.formattedTime, '05:00')
    assert.equal(metrics.averageDps, 600)
    assert.equal(metrics.killsPerMinute, 90)
    assert.equal(metrics.critRatePercent, 12.5)
    assert.equal(metrics.calculatedScore, 10 * 300 + 25 * 120)
    assert.equal(metrics.bossesDefeated, 3)
    assert.equal(metrics.totalDamageTaken, 420)
    assert.equal(metrics.damageBlocked, 195)
    assert.equal(metrics.highestHit, 2450)
    assert.equal(metrics.levelReached, 14)
    assert.equal(metrics.damageFreeWaveStreak, 6)
    assert.deepEqual(
      metrics.sortedUpgrades.map((u) => u.id),
      ['wpn_tempest_sphere', 'upg_12', 'upg_04']
    )

    // Zero-duration and empty optional telemetry safe defaults
    const zeroMetrics = computePostGameMetrics({
      survivalSeconds: 0,
      coinsCollected: 0,
      enemiesDefeated: 0
    })
    assert.equal(zeroMetrics.formattedTime, '00:00')
    assert.equal(zeroMetrics.averageDps, 0)
    assert.equal(zeroMetrics.killsPerMinute, 0)
    assert.equal(zeroMetrics.critRatePercent, 0)
    assert.equal(zeroMetrics.levelReached, 1)
    assert.equal(zeroMetrics.sortedUpgrades.length, 0)
  })

  it('keeps Avatar of Emptiness dev-only and gates its four wiki-inspired phases', () => {
    assert.equal(enemies.some((entry) => entry.id === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(AREA_TWO_ENEMIES.some((entry) => entry.id === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(AREA_TWO_BOSSES.some((entry) => entry.id === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(AREA_THREE_ENEMIES.some((entry) => entry.id === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(AREA_THREE_BOSSES.some((entry) => entry.id === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(PLAYABLE_BOSS_DROP_SETS.some((entry) => entry.bossId === AVATAR_OF_EMPTINESS_ID), false)
    assert.equal(BOSS_CRAFTING_RECIPES.some((entry) => entry.bossId === AVATAR_OF_EMPTINESS_ID), false)
    for (const area of GAME_AREAS) {
      for (let wave = 1; wave <= getAreaMaxWave(area.id); wave++) {
        assert.notEqual(getAreaBossTemplateForWave(area.id, wave).id, AVATAR_OF_EMPTINESS_ID)
      }
    }
    assert.equal(isSecretDevOnlyBossId(AVATAR_OF_EMPTINESS_ID), true)
    assert.equal(AVATAR_OF_EMPTINESS_CUTSCENE_THEME.speaker, 'AVATAR OF EMPTINESS')

    const devEntry = getDevSpawnableEnemyById(AVATAR_OF_EMPTINESS_ID)
    assert.ok(devEntry)
    assert.equal(devEntry.isBoss, true)
    assert.equal(devEntry.isSecretDevOnly, true)
    assert.equal(devEntry.group, 'Secret Boss')

    const blockedSpawn = dispatchDevAction('player@swarm.test', {
      type: 'spawn_enemy',
      enemyId: AVATAR_OF_EMPTINESS_ID,
      count: 1
    })
    assert.equal(blockedSpawn.success, false)
    const receivedActions: DevLiveAction[] = []
    const unsubscribe = subscribeDevActions((action) => receivedActions.push(action))
    const allowedSpawn = dispatchDevAction(DEV_AUTHORIZED_EMAIL, {
      type: 'spawn_enemy',
      enemyId: AVATAR_OF_EMPTINESS_ID,
      count: 1
    })
    unsubscribe()
    assert.equal(allowedSpawn.success, true)
    assert.equal(receivedActions[0]?.type, 'spawn_enemy')

    const hero = heroes.find((entry) => entry.id === 'hero_01')!
    const player = new Player({ x: 680, y: 500, hero })
    const avatar = new Enemy({
      x: 500,
      y: 420,
      enemyData: AVATAR_OF_EMPTINESS_TEMPLATE,
      target: player,
      isBoss: true
    })
    avatar.isSpawning = false
    avatar.cutsceneDelayTimer = 0
    assert.equal(avatar.isAvatarOfEmptiness, true)
    assert.equal(avatar.maxHealth, 10_000_000)
    assert.equal(avatar.coinValue, 0)
    assert.equal(avatar.isKnockbackImmune, true)
    assert.deepEqual(AVATAR_PHASE_ONE_GROUPS, [
      ['dimensional_slashes', 'starburst_ring'],
      ['collapsing_star'],
      ['starburst', 'camellia_bursts'],
      ['rift_shadow_hands'],
      ['rift_hand_volley'],
      ['rift_suction']
    ])
    assert.ok(AVATAR_PHASE_ATTACKS[1].includes('collapsing_star'))
    assert.equal(AVATAR_PHASE_ATTACKS[2][0], 'orion_sword', 'Dying Star’s Wind opens phase two')
    assert.deepEqual(AVATAR_DIMENSION_ATTACKS.visceral, ['camellia_bursts', 'starburst'])
    assert.deepEqual(AVATAR_DIMENSION_ATTACKS.dark, ['reality_shatter', 'arm_portal_frenzy'])
    assert.deepEqual(AVATAR_PHASE_FOUR_ATTACKS.dark, [
      'reality_shatter', 'arm_portal_frenzy', 'nebula_gigabeam'
    ])

    avatar.projectiles = []
    const thornAttack = createNamelessAttack(avatar, 'dimensional_slashes')
    thornAttack.hasTriggered = true
    updateNamelessAttack(avatar, thornAttack, 0.01)
    assert.equal(avatar.projectiles.length, 3, 'the opening thorn marker launches a small upward volley')

    const shadowHands = createNamelessAttack(avatar, 'rift_shadow_hands')
    assert.equal(shadowHands.chargeDuration, 0, 'the rising hands keep their immediate appearance')
    assert.equal(shadowHands.warningLabel, '', 'the attack has no text indicator')
    assert.ok(
      shadowHands.subTargets!.length >= 5 && shadowHands.subTargets!.length <= 6,
      'each rising attack has five or six hands'
    )
    assert.ok(shadowHands.endY! > player.getCenter().y, 'the rising hands start just below the player')
    assert.ok(
      shadowHands.endY! - shadowHands.y < GAME_ARENA_SIZE * 0.43,
      'the columns rise less than halfway up the arena'
    )
    assert.ok(shadowHands.subTargets!.every((hand) => hand.radius === 44))
    const handLane = shadowHands.subTargets![0]
    const handCircle = { x: handLane.x, y: handLane.y - 100, radius: 16 }
    shadowHands.hasTriggered = true
    shadowHands.activeTimer = 0.62
    assert.equal(checkBossTelegraphHit(shadowHands, handCircle), false, 'the hands stay low while extending')
    shadowHands.activeTimer = 1.2
    assert.equal(checkBossTelegraphHit(shadowHands, handCircle), true, 'the fully raised columns damage during their active window')
    shadowHands.activeTimer = 1.6
    assert.equal(checkBossTelegraphHit(shadowHands, handCircle), false, 'the columns retract before the next attack')

    const riftHands = createNamelessAttack(avatar, 'rift_hand_volley')
    assert.ok(riftHands.chargeDuration >= 1, 'the rift-born hands have time to emerge')
    assert.ok(riftHands.subTargets!.length >= 5 && riftHands.subTargets!.length <= 6)
    assert.ok(riftHands.subTargets!.every((hand) => Math.hypot(hand.x, hand.y) <= 32.01))
    assert.deepEqual(avatar.getCenter(), { x: riftHands.x, y: riftHands.y })
    avatar.projectiles = []
    riftHands.hasTriggered = true
    riftHands.activeTimer = 0.2
    updateNamelessAttack(avatar, riftHands, 0.01)
    assert.ok(avatar.projectiles.length >= 40, 'each rift hand throws a larger volley of shadow shots')
    assert.ok(avatar.projectiles.every((projectile) => projectile.avatarVisual === 'shadow'))
    assert.ok(avatar.projectiles.every((projectile) =>
      projectile.speed >= 320 && projectile.speed < 380 && projectile.maxLifetime === 7.5
    ), 'rift shots travel faster and remain active long enough to cross the arena')
    const fallingShadows = avatar.projectiles.filter((projectile) => projectile.shadowFallDelay !== undefined)
    assert.ok(fallingShadows.length >= 5, 'many upward-thrown shots are set to fall vertically')
    const fallingShot = fallingShadows[0]
    fallingShot.shadowFallTimer = fallingShot.shadowFallDelay! - 0.01
    avatar.telegraphs = [riftHands]
    avatar.update(0.02, player)
    assert.equal(fallingShot.shadowFalling, true, 'an upward shadow shot switches into its falling phase')
    assert.deepEqual(fallingShot.direction, { x: 0, y: 1 }, 'the falling phase is straight down')
    avatar.telegraphs = []

    avatar.projectiles = []
    const riftSuction = createNamelessAttack(avatar, 'rift_suction')
    const bossRiftCenter = avatar.getCenter()
    assert.deepEqual(
      { x: riftSuction.x, y: riftSuction.y },
      bossRiftCenter,
      'the rift opens on the Avatar itself'
    )
    riftSuction.hasTriggered = true
    riftSuction.activeTimer = 0.6
    riftSuction.pulseTimer = 0.27
    const playerDistanceBeforePull = Math.hypot(
      player.getCenter().x - riftSuction.x,
      player.getCenter().y - riftSuction.y
    )
    updateNamelessAttack(avatar, riftSuction, 0.9)
    const playerDistanceAfterPull = Math.hypot(
      player.getCenter().x - riftSuction.x,
      player.getCenter().y - riftSuction.y
    )
    assert.ok(playerDistanceAfterPull < playerDistanceBeforePull, 'the rift pulls the player inward')
    assert.ok(avatar.projectiles.length >= 6, 'a denser stream of energy projectiles comes inward from the arena edges')
    assert.ok(avatar.projectiles.every((projectile) =>
      projectile.riftSuctionTargetX === riftSuction.x &&
      projectile.riftSuctionTargetY === riftSuction.y
    ), 'each incoming projectile is drawn toward the rift center')
    avatar.telegraphs = [riftSuction]
    avatar.velocity = { x: 360, y: -240 }
    avatar.update(0.2, player)
    assert.deepEqual(avatar.getCenter(), bossRiftCenter, 'the Avatar stays fixed while the rift pulls')
    avatar.telegraphs = []

    avatar.projectiles = []
    avatar.bossPhase = 4
    const annihilation = createNamelessAttack(avatar, 'nebula_gigabeam')
    annihilation.hasTriggered = true
    annihilation.activeTimer = 1
    updateNamelessAttack(avatar, annihilation, 1)
    assert.ok(annihilation.radius! > 48, 'the universal annihilation sphere expands')
    assert.ok(avatar.projectiles.length > 0, 'stellar remnants pull the player toward the sphere')
    assert.equal(
      checkBossTelegraphHit(annihilation, { ...player.getCenter(), radius: player.width / 2 }),
      true,
      'the expanding sphere itself is dangerous after it forms'
    )

    avatar.bossPhase = 1
    avatar.namelessAttackIndex = 0
    avatar.avatarLastPattern = null
    const firstRiftAttack = avatar.spawnTelegraphedAttack()
    assert.ok(AVATAR_PHASE_ONE_GROUPS[0].includes(firstRiftAttack!.namelessPattern!))
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'collapsing_star')
    avatar.telegraphs = []
    assert.ok(AVATAR_PHASE_ONE_GROUPS[2].includes(avatar.spawnTelegraphedAttack()!.namelessPattern!))
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'rift_shadow_hands')
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'rift_hand_volley')
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'rift_suction')
    avatar.telegraphs = []
    avatar.namelessAttackIndex = 0
    avatar.telegraphs = []
    assert.equal(avatar.takeDamage(20_000_000), false)
    assert.equal(avatar.bossPhase, 2)
    assert.equal(avatar.health, Math.ceil(avatar.maxHealth * 0.7274))
    assert.equal(avatar.avatarEmergenceElapsed, 0)
    const emergenceHealth = avatar.health
    assert.equal(avatar.takeDamage(20_000_000), false)
    assert.equal(avatar.health, emergenceHealth, 'the emergence cannot be skipped by damage')
    avatar.update(AVATAR_CUTSCENE_DURATION_SECONDS, player)
    assert.equal(avatar.avatarEmergenceElapsed, null)
    assert.deepEqual(avatar.getCenter(), { x: GAME_ARENA_SIZE / 2, y: GAME_ARENA_SIZE / 2 })
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'orion_sword')
    avatar.telegraphs = []
    assert.equal(avatar.takeDamage(20_000_000), false)
    assert.equal(avatar.bossPhase, 3)
    assert.equal(avatar.health, Math.ceil(avatar.maxHealth * 0.6))
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'dimensional_lily_stars')
    avatar.telegraphs = []
    assert.equal(avatar.takeDamage(20_000_000), false)
    assert.equal(avatar.bossPhase, 4)
    assert.equal(avatar.health, Math.ceil(avatar.maxHealth * 0.375))
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'arm_portal_frenzy')
    avatar.telegraphs = []
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'nebula_gigabeam')

    avatar.telegraphs = []
    avatar.namelessCreationSeen = false
    avatar.namelessForceCreation = false
    assert.equal(avatar.takeDamage(50_000_000), false)
    assert.equal(avatar.health, 1)
    assert.equal(avatar.namelessForceCreation, true)
    assert.equal(avatar.spawnTelegraphedAttack()?.namelessPattern, 'nebula_gigabeam')
    assert.equal(checkBossTelegraphHit(avatar.telegraphs.at(-1)!, { ...player.getCenter(), radius: player.width / 2 }), false)
    avatar.telegraphs = []
    avatar.namelessCreationSeen = true
    avatar.health = 1
    assert.equal(avatar.takeDamage(100), false)
    assert.equal(avatar.avatarParadiseStarted, true)
    avatar.update(8, player)
    assert.equal(avatar.isAlive, false)
    assert.equal(avatar.pendingAvatarVictory, true)

    const finishingAvatar = new Enemy({
      x: 500,
      y: 420,
      enemyData: AVATAR_OF_EMPTINESS_TEMPLATE,
      target: player,
      isBoss: true
    })
    finishingAvatar.isSpawning = false
    finishingAvatar.cutsceneDelayTimer = 0
    finishingAvatar.bossPhase = 4
    finishingAvatar.health = 1
    finishingAvatar.namelessCreationSeen = true
    const finalPattern = createNamelessAttack(finishingAvatar, 'arm_portal_frenzy')
    finalPattern.hasTriggered = true
    finalPattern.activeDuration = 0.5
    finishingAvatar.telegraphs = [finalPattern]
    assert.equal(finishingAvatar.takeDamage(100), false)
    assert.equal(finishingAvatar.avatarParadisePending, true)
    assert.equal(finishingAvatar.avatarParadiseStarted, false)
    finishingAvatar.update(0.6, player)
    assert.equal(finishingAvatar.avatarParadiseStarted, true, 'Paradise Reclaimed waits for the last pattern to finish')
  })

  it('paces Avatar sound cues by attack beat rather than projectile count', () => {
    for (const pattern of Object.keys(AVATAR_ATTACK_AUDIO) as NamelessAttackPattern[]) {
      const heard = new Set<string>()
      for (let frame = 0; frame < 900; frame++) {
        const time = frame / 60
        for (const event of getAvatarAttackAudioEvents(pattern, time >= 1, Math.max(0, time - 1))) {
          heard.add(event.event)
        }
      }
      assert.ok(heard.size <= 3, `${pattern} must not replay cues for every projectile or pulse`)
    }
    assert.deepEqual(getAvatarAttackAudioEvents('chronos_hand', true, 4.2), [])
    assert.deepEqual(getAvatarAttackAudioEvents('chronos_hand', true, 4.3), [
      { event: 'fire', cue: 'avatar_zero_fire' }
    ])
    assert.equal(getAvatarAttackAudioEvents('collapsing_star', true, 6.2).length, 2)
    assert.equal(getAvatarAttackAudioEvents('vulnerable_state', false, 0).length, 0)
  })

  it('centers the rift before the protected crawl and zooms until the scream', () => {
    const player = new Player({ x: 700, y: 600, hero: heroes[0] })
    const avatar = new Enemy({ x: 100, y: 150, enemyData: AVATAR_OF_EMPTINESS_TEMPLATE, target: player, isBoss: true })
    avatar.arenaBounds = { left: 120, top: 80, width: 1280, height: 800 }
    avatar.isSpawning = false
    avatar.cutsceneDelayTimer = 0
    avatar.takeDamage(20_000_000)
    assert.equal(avatar.avatarEmergenceElapsed, 0)
    assert.deepEqual(avatar.avatarEmergenceArmRipPlayed, [false, false])
    assert.equal(getAvatarRiftCenteringProgress(0), 0)
    assert.equal(getAvatarCrawlProgress(AVATAR_CUTSCENE_CRAWL_START_SECONDS), 0)
    assert.deepEqual(
      getAvatarArmRipEvents(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 0.8, [false, false]),
      [],
      'the blood cue waits until the claws reach the portal edge'
    )
    assert.deepEqual(
      getAvatarArmRipEvents(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 1.1, [false, false]),
      [0],
      'the first arm produces its own rip cue'
    )
    assert.deepEqual(
      getAvatarArmRipEvents(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 2.55, [true, false]),
      [1],
      'the second arm produces a separate rip cue later'
    )
    assert.deepEqual(
      getAvatarArmRipEvents(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 2.55, [true, true]),
      [],
      'each arm cue fires only once'
    )
    const firstArmBeat = getAvatarEmergenceStage(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 0.8)
    assert.ok(firstArmBeat.firstArm > 0, 'the first arm starts bursting out')
    assert.equal(firstArmBeat.secondArm, 0, 'the second arm waits for its own beat')
    assert.equal(firstArmBeat.headDrop, 0, 'the head stays hidden while the arms emerge')
    const limbBeat = getAvatarEmergenceStage(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 3.1)
    assert.ok(limbBeat.wings[0] > 0, 'the first wing unfurls as its own sprite part')
    assert.equal(limbBeat.wings[1], 0, 'the second wing has its own later timing')
    assert.ok(limbBeat.lowerLimbs[0] > limbBeat.lowerLimbs[5], 'lower tendrils extend independently')
    const secondArmBeat = getAvatarEmergenceStage(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 2.2)
    assert.equal(secondArmBeat.firstArm, 1)
    assert.ok(secondArmBeat.secondArm > 0, 'the other arm bursts out afterward')
    assert.equal(secondArmBeat.headDrop, 0)
    const headBeat = getAvatarEmergenceStage(AVATAR_CUTSCENE_CRAWL_START_SECONDS + 4.8)
    assert.ok(headBeat.headDrop > 0, 'the separate head sprite drops after the limbs')
    assert.ok(headBeat.lowerLimbs.every((progress) => progress === 1))
    const screamBeat = getAvatarEmergenceStage(AVATAR_CUTSCENE_SCREAM_SECONDS)
    assert.equal(screamBeat.faceFormation, 1, 'the face is fully formed before the scream')
    assert.equal(screamBeat.fullForm, 1, 'the complete Avatar is revealed before the scream')
    avatar.update(AVATAR_CUTSCENE_CRAWL_START_SECONDS, player)
    assert.deepEqual(avatar.getCenter(), { x: 760, y: 480 })
    assert.equal(avatar.projectiles.length, 0)
    assert.equal(avatar.telegraphs.length, 0)
    const cameraParams = {
      duration: AVATAR_CUTSCENE_DURATION_SECONDS,
      playerCenter: player.getCenter(), portalCenter: avatar.getCenter()
    }
    const before = computeAvatarIntroCameraFrame({ ...cameraParams, elapsed: 0 })
    const scream = computeAvatarIntroCameraFrame({ ...cameraParams, elapsed: AVATAR_CUTSCENE_SCREAM_SECONDS })
    const after = computeAvatarIntroCameraFrame({ ...cameraParams, elapsed: AVATAR_CUTSCENE_DURATION_SECONDS })
    assert.equal(before.zoom, 1)
    assert.ok(scream.zoom > 1.8)
    assert.equal(after.zoom, 1)
    assert.equal(getAvatarCrawlProgress(AVATAR_CUTSCENE_SCREAM_SECONDS), 1)
    avatar.update(AVATAR_CUTSCENE_DURATION_SECONDS - AVATAR_CUTSCENE_CRAWL_START_SECONDS, player)
    assert.equal(avatar.avatarEmergenceElapsed, null)
    assert.equal(avatar.bossPhase, 2)
    assert.ok(avatar.isAlive)
  })

  it('renders the Avatar forms and keeps stellar beam warnings locked while Absolute Zero finishes harmlessly', () => {
    const player = new Player({ x: 700, y: 600, hero: heroes[0] })
    const avatar = new Enemy({ x: 400, y: 300, enemyData: AVATAR_OF_EMPTINESS_TEMPLATE, target: player, isBoss: true })
    avatar.arenaBounds = { left: 0, top: 0, width: 1280, height: 800 }
    avatar.bossPhase = 2
    const star = createNamelessAttack(avatar, 'orion_sword')
    star.hasTriggered = true
    star.activeTimer = 0.1
    updateNamelessAttack(avatar, star, 0.1)
    const warned = { ...star.namelessWarningLines![0] }
    player.x += 200
    star.activeTimer = 0.6
    updateNamelessAttack(avatar, star, 0.5)
    assert.deepEqual(
      { ...star.gridLines![0], width: warned.width },
      warned,
      'the beam fires along the warned path rather than following the dodging player'
    )

    avatar.projectiles = []
    const frost = createNamelessAttack(avatar, 'chronos_hand')
    frost.hasTriggered = true
    frost.activeTimer = 1
    updateNamelessAttack(avatar, frost, 0.6)
    assert.ok(avatar.projectiles.every((p) => p.avatarVisual === 'ice'))
    assert.ok(avatar.projectiles.length > 0)
    const count = avatar.projectiles.length
    frost.activeTimer = 5
    updateNamelessAttack(avatar, frost, 0.6)
    assert.equal(avatar.projectiles.length, count, 'the harmless final flash creates no new damaging spiral')
    assert.equal(checkBossTelegraphHit(frost, { ...avatar.getCenter(), radius: 20 }), false)
    assert.deepEqual({ x: frost.x, y: frost.y }, avatar.getCenter())

    let draws = 0
    let depth = 0
    const rotations: number[] = []
    const lineCalls: number[][] = []
    const gradient = { addColorStop: () => {} }
    const ctx = new Proxy({}, {
      get: (_target, key) => {
        if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => gradient
        if (key === 'globalAlpha') return 1
        return (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value))
          if (key === 'lineTo' && typeof args[0] === 'number' && typeof args[1] === 'number') {
            lineCalls.push([args[0], args[1]])
          }
          if (key === 'rotate' && typeof args[0] === 'number') rotations.push(args[0])
          if (key === 'save') depth++
          if (key === 'restore') depth--
          assert.ok(depth >= 0)
          draws++
        }
      },
      set: () => true
    }) as CanvasRenderingContext2D
    const camera = new Camera({ width: 1280, height: 800 })
    for (const elapsed of [0, 6.4, 7.5, 8.6, 9.4, 10.8, 12.8, 14.8, 15.2, 16, AVATAR_CUTSCENE_DURATION_SECONDS]) {
      drawAvatarEmergence(ctx, 600, 360, 375, elapsed)
    }
    for (const phase of [1, 2, 3, 4]) {
      drawAvatarOfEmptiness(ctx, 600, 360, 375, 3.5, phase, false, phase === 2)
      for (const dimension of ['cryonic', 'visceral', 'dark'] as const) {
        drawAvatarOfEmptinessBackdrop(ctx, 1280, 800, phase, 4, dimension)
      }
    }
    const spriteRotationStart = rotations.length
    drawAvatarOfEmptiness(ctx, 600, 360, 375, 3.5, 1, false)
    const firstSpriteRotations = rotations.slice(spriteRotationStart)
    const laterSpriteRotationStart = rotations.length
    drawAvatarOfEmptiness(ctx, 600, 360, 375, 9.5, 1, false)
    assert.deepEqual(rotations.slice(laterSpriteRotationStart), firstSpriteRotations)

    const riftRotationStart = rotations.length
    drawAvatarOfEmptinessBackdrop(ctx, 1280, 800, 2, 3.5)
    const firstRiftRotations = rotations.slice(riftRotationStart)
    const laterRiftRotationStart = rotations.length
    drawAvatarOfEmptinessBackdrop(ctx, 1280, 800, 2, 9.5)
    assert.deepEqual(rotations.slice(laterRiftRotationStart), firstRiftRotations)

    drawNamelessAttackTelegraph(ctx, camera, star)
    drawNamelessAttackTelegraph(ctx, camera, frost)
    const suction = createNamelessAttack(avatar, 'rift_suction')
    suction.hasTriggered = true
    suction.activeTimer = 2.4
    const firstSuctionFrame = lineCalls.length
    drawNamelessAttackTelegraph(ctx, camera, suction)
    const firstSuctionLines = lineCalls.slice(firstSuctionFrame)
    suction.activeTimer = 3.2
    const secondSuctionFrame = lineCalls.length
    drawNamelessAttackTelegraph(ctx, camera, suction)
    assert.notDeepEqual(
      lineCalls.slice(secondSuctionFrame),
      firstSuctionLines,
      'the debris moves inward around the fixed rift between frames'
    )
    for (const avatarVisual of ['star', 'ice', 'blood', 'planet', 'hand', 'comet', 'shadow'] as const) {
      drawAvatarProjectile(ctx, { ...avatar.projectiles[0], avatarVisual }, 600, 400)
    }
    assert.equal(depth, 0, 'all Avatar rendering restores the canvas state')
    assert.ok(draws > 500)
  })

  it('restricts Secret Devourer of Gods strictly to Dev Panel spawn_enemy, verifies exact cutscene lines, and simulates 22-segment Calamity boss', () => {
    // 1. Strictly excluded from canonical seedData & all normal wave/boss spawners
    assert.equal(enemies.length, 4)
    assert.equal(enemies.some((e) => e.id === SECRET_DEVOURER_OF_GODS_ID), false)
    assert.equal(AREA_TWO_ENEMIES.some((e) => e.id === SECRET_DEVOURER_OF_GODS_ID), false)
    assert.equal(AREA_TWO_BOSSES.some((e) => e.id === SECRET_DEVOURER_OF_GODS_ID), false)
    assert.equal(getAreaEnemies('carbon_sector').some((e) => e.id === SECRET_DEVOURER_OF_GODS_ID), false)
    assert.equal(getAreaEnemies('astral_citadel').some((e) => e.id === SECRET_DEVOURER_OF_GODS_ID), false)

    for (const w of [1, 5, 10, 15, 20, 25]) {
      assert.notEqual(getAreaBossTemplateForWave('carbon_sector', w).id, SECRET_DEVOURER_OF_GODS_ID)
      assert.notEqual(getAreaBossTemplateForWave('astral_citadel', w).id, SECRET_DEVOURER_OF_GODS_ID)
      for (const roll of [0.05, 0.5, 0.85, 0.95]) {
        assert.notEqual(
          selectAreaEnemyTemplateForWave('carbon_sector', w, { roll }).template.id,
          SECRET_DEVOURER_OF_GODS_ID
        )
        assert.notEqual(
          selectAreaEnemyTemplateForWave('astral_citadel', w, {
            roll,
            canSpawnRanged: true,
            canSpawnMiniBoss: true
          }).template.id,
          SECRET_DEVOURER_OF_GODS_ID
        )
      }
    }

    assert.equal(isSecretDevOnlyBossId(SECRET_DEVOURER_OF_GODS_ID), true)
    assert.equal(isSecretDevOnlyBossId('ene_04'), false)

    const dogEntry = getDevSpawnableEnemyById(SECRET_DEVOURER_OF_GODS_ID)
    assert.ok(dogEntry)
    assert.equal(dogEntry.isBoss, true)
    assert.equal(dogEntry.isSecretDevOnly, true)
    assert.equal(dogEntry.group, 'Secret Boss')
    assert.ok(DEV_SPAWNABLE_ENEMIES.length >= 12)

    // 2. Exact Calamity cutscene lines
    assert.equal(SECRET_DEVOURER_OF_GODS_CUTSCENE_LINES.line1, 'YOU ARE NO GOD')
    assert.equal(
      SECRET_DEVOURER_OF_GODS_CUTSCENE_LINES.line2,
      'BUT I SHALL FEAST UPON YOUR ESSENCE REGARDLESS'
    )

    // 3. Dev-only authorization gate for spawn_enemy
    const blockedSpawn = dispatchDevAction('player@swarm.test', {
      type: 'spawn_enemy',
      enemyId: SECRET_DEVOURER_OF_GODS_ID,
      count: 1
    })
    assert.equal(blockedSpawn.success, false)

    const receivedActions: DevLiveAction[] = []
    const unsubscribe = subscribeDevActions((act) => receivedActions.push(act))
    const allowedSpawn = dispatchDevAction(DEV_AUTHORIZED_EMAIL, {
      type: 'spawn_enemy',
      enemyId: SECRET_DEVOURER_OF_GODS_ID,
      count: 1
    })
    unsubscribe()
    assert.equal(allowedSpawn.success, true)
    assert.equal(receivedActions.length, 1)
    assert.deepEqual(receivedActions[0], {
      type: 'spawn_enemy',
      enemyId: SECRET_DEVOURER_OF_GODS_ID,
      count: 1
    })

    // 4. Devourer of Gods Enemy initialization, beat-drop synced emergence, 22 articulated segments & segment contact check
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 800, y: 800, hero })
    const dog = new Enemy({
      x: 762,
      y: 520,
      enemyData: SECRET_DEVOURER_OF_GODS_TEMPLATE,
      target: player,
      isBoss: true
    })

    assert.equal(dog.isBoss, true)
    assert.equal(dog.isDevourerOfGods, true)
    assert.equal(dog.bossTitle, 'DEVOURER OF GODS')
    assert.equal(dog.dogSegments.length, 22)
    assert.equal(dog.cutsceneDelayTimer, DEVOURER_CUTSCENE_DURATION_SECONDS)
    assert.equal(dog.isSpawning, true)

    // Still spawning midway through buildup cutscene before beat drop (6.0s < 11.6s)
    for (let i = 0; i < 120; i++) {
      dog.update(0.05, player)
    }
    assert.equal(dog.isSpawning, true)

    // Finishes full 11.6s emergence cutscene cleanly right on beat drop
    for (let i = 0; i < 120; i++) {
      dog.update(0.05, player)
    }
    assert.equal(dog.isSpawning, false)
    assert.equal(dog.cutsceneDelayTimer, 0)

    // Advance combat frames so head and segments slither toward player
    const segBefore = { ...dog.dogSegments[4] }
    for (let i = 0; i < 15; i++) {
      dog.update(0.05, player)
    }
    const segAfter = dog.dogSegments[4]
    assert.ok(
      Math.hypot(segAfter.x - segBefore.x, segAfter.y - segBefore.y) > 1,
      'Devourer of Gods body segments should follow articulated kinematics'
    )

    // Verify segment hit detection intersects on segment and misses far away
    const targetSeg = dog.dogSegments[6]
    assert.equal(
      checkDevourerSegmentHit(dog, { x: targetSeg.x, y: targetSeg.y, radius: 18 }),
      true
    )
    assert.equal(
      checkDevourerSegmentHit(dog, { x: targetSeg.x + 900, y: targetSeg.y + 900, radius: 18 }),
      false
    )

    // Regular & endless wave enemy spawning halts whenever Devourer of Gods is active
    assert.equal(shouldSpawnRegularEnemiesInWave(6, false, true), false)
    assert.equal(shouldSpawnRegularEnemiesInWave(20, true, true), false)
  })

  it('executes Calamity Devourer of Gods cosmic laser walls, portal lunge, splitting nebula stars, Phase 2 Universal Collapse, and cutscene camera zoom', () => {
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 900, y: 900, hero })
    const playerCenter = player.getCenter()
    const dog = new Enemy({
      x: 862,
      y: 520,
      enemyData: SECRET_DEVOURER_OF_GODS_TEMPLATE,
      target: player,
      isBoss: true
    })

    // 1. Cutscene zoom-in curve starts at player (zoom 1.0), zooms onto boss (>1.65x), and eases back out at beat drop
    const startCam = computeDevourerCutsceneCameraFrame({
      elapsed: 0,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS,
      playerCenter,
      bossFocus: dog.getCenter()
    })
    assert.equal(startCam.zoom, 1)
    assert.equal(startCam.focusX, playerCenter.x)
    assert.equal(startCam.focusY, playerCenter.y)

    const midCam = computeDevourerCutsceneCameraFrame({
      elapsed: DEVOURER_CUTSCENE_DURATION_SECONDS * 0.5,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS,
      playerCenter,
      bossFocus: dog.getCenter()
    })
    assert.ok(midCam.zoom >= 1.75, `Expected cutscene peak zoom >= 1.75, got ${midCam.zoom}`)
    assert.ok(
      Math.hypot(midCam.focusX - dog.getCenter().x, midCam.focusY - dog.getCenter().y) < 1,
      'Mid-cutscene camera should focus directly on the Devourer of Gods'
    )

    const endCam = computeDevourerCutsceneCameraFrame({
      elapsed: DEVOURER_CUTSCENE_DURATION_SECONDS,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS,
      playerCenter,
      bossFocus: dog.getCenter()
    })
    assert.equal(endCam.zoom, 1)
    assert.ok(Math.hypot(endCam.focusX - playerCenter.x, endCam.focusY - playerCenter.y) < 0.01)

    // Cutscene screen-shake & impact flash curve peaks across rift tear, emergence, crescendo & beat-drop aftershock
    const tearShake = computeDevourerCutsceneShake({
      elapsed: 0.05,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS
    })
    assert.ok(tearShake.intensity >= 7, 'Initial rift tear should shake screen noticeably')
    const line2Shake = computeDevourerCutsceneShake({
      elapsed: 3.45,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS
    })
    assert.ok(line2Shake.intensity >= 9 && line2Shake.flashAlpha > 0.15)
    const preDropShake = computeDevourerCutsceneShake({
      elapsed: DEVOURER_CUTSCENE_DURATION_SECONDS - 0.1,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS
    })
    assert.ok(preDropShake.intensity >= 14, 'Pre-drop buildup should ramp high shake intensity')
    const postDropShake = computeDevourerCutsceneShake({
      elapsed: DEVOURER_CUTSCENE_DURATION_SECONDS + 0.05,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS
    })
    assert.ok(postDropShake.intensity >= 17 && postDropShake.flashAlpha >= 0.45)
    const settledShake = computeDevourerCutsceneShake({
      elapsed: DEVOURER_CUTSCENE_DURATION_SECONDS + 1.1,
      duration: DEVOURER_CUTSCENE_DURATION_SECONDS
    })
    assert.equal(settledShake.intensity, 0)
    assert.equal(settledShake.flashAlpha, 0)

    // Finish emergence cutscene
    dog.cutsceneDelayTimer = 0
    dog.isSpawning = false

    // 2. Cosmic Laser Walls (P1 orthogonal web): intersects beam line, leaves grid cell center safe
    dog.spawnTelegraphedAttack('cosmic_laser_walls')
    const wallTel = dog.telegraphs[dog.telegraphs.length - 1]
    assert.equal(wallTel.kind, 'cosmic_laser_walls')
    assert.ok(wallTel.gridLines && wallTel.gridLines.length === 8)
    wallTel.hasTriggered = true

    const firstLaser = wallTel.gridLines[0]
    assert.equal(
      checkBossTelegraphHit(wallTel, { x: firstLaser.x1, y: wallTel.y, radius: 14 }),
      true
    )
    assert.equal(
      checkBossTelegraphHit(wallTel, { x: wallTel.x, y: wallTel.y, radius: 14 }),
      false
    )

    // 3. Cosmic Portal Rift Ambush & Jaw Lunge teleports boss head to portal and triggers dash lunge
    dog.telegraphs = []
    dog.spawnTelegraphedAttack('cosmic_portal_lunge')
    const portalTel = dog.telegraphs[dog.telegraphs.length - 1]
    assert.equal(portalTel.kind, 'cosmic_portal_lunge')
    assert.ok(portalTel.portalX !== undefined && portalTel.portalY !== undefined)

    for (let s = 0; s < 30; s++) {
      dog.update(0.05, player)
      if (portalTel.hasTriggered) break
    }
    assert.equal(portalTel.hasTriggered, true)
    assert.ok(dog.dogDashTimer > 0, 'Portal ambush should initiate a high-speed jaw lunge dash')
    assert.equal(
      checkBossTelegraphHit(portalTel, {
        x: (portalTel.x + (portalTel.endX ?? portalTel.x)) / 2,
        y: (portalTel.y + (portalTel.endY ?? portalTel.y)) / 2,
        radius: 16
      }),
      true
    )

    // 4. Splitting Nebula Stars & Cosmic Orb Barrage spawn splitting stars mid-flight
    dog.telegraphs = []
    dog.projectiles = []
    dog.spawnTelegraphedAttack('cosmic_orb_barrage')
    const orbTel = dog.telegraphs[dog.telegraphs.length - 1]
    assert.equal(orbTel.kind, 'cosmic_orb_barrage')
    for (let s = 0; s < 40; s++) {
      dog.update(0.05, player)
      if (dog.projectiles.some((p) => p.isCosmicStar)) break
    }
    const splitStar = dog.projectiles.find((p) => p.isCosmicStar && !p.splitDone)
    assert.ok(splitStar, 'Cosmic orb barrage should fire splitting Nebula Stars')
    const countBeforeSplit = dog.projectiles.length
    for (let s = 0; s < 20; s++) {
      dog.update(0.05, player)
    }
    assert.ok(
      dog.projectiles.length > countBeforeSplit,
      'Splitting Nebula Star should fragment radially after its splitAfter delay'
    )

    // 5. Phase 2 "Universal Collapse" triggers at <= 60% HP with diagonal diamond laser web + enrage
    dog.telegraphs = []
    const dropToPhase2 = Math.floor(dog.maxHealth * 0.85)
    dog.takeDamage(dropToPhase2)
    assert.equal(dog.isEnraged, true)
    assert.equal(dog.pendingPhaseAnnouncement, 2)
    assert.ok(
      dog.telegraphs.some((t) => t.kind === 'cosmic_laser_walls'),
      'Phase 2 awakening should unleash an immediate Cosmic Laser Wall pattern'
    )

    // 6. Universal Collapse YouTube-exclusive music & beat-drop sync verification
    assert.equal(DEVOURER_BEAT_DROP_SECONDS, 11.6)
    assert.equal(DEVOURER_CUTSCENE_DURATION_SECONDS, DEVOURER_BEAT_DROP_SECONDS)
    assert.equal(
      DEVOURER_YOUTUBE_URL,
      'https://www.youtube.com/watch?v=EaB1utQkmT8&list=RDEaB1utQkmT8&start_radio=1'
    )
    assert.equal(DEVOURER_YOUTUBE_VIDEO_ID, 'EaB1utQkmT8')
    assert.equal(parseYouTubeVideoId(DEVOURER_YOUTUBE_URL), 'EaB1utQkmT8')
    assert.equal(parseYouTubeVideoId('https://youtu.be/EaB1utQkmT8'), 'EaB1utQkmT8')
    assert.equal(parseYouTubeVideoId('not-a-valid-video'), null)
    const embedUrl = buildYouTubeEmbedUrl(DEVOURER_YOUTUBE_VIDEO_ID, {
      autoplay: true,
      loop: true,
      enableJsApi: true
    })
    assert.ok(embedUrl.startsWith('https://www.youtube.com/embed/EaB1utQkmT8?'))
    assert.ok(embedUrl.includes('autoplay=1'))
    assert.ok(embedUrl.includes('loop=1'))
    assert.ok(embedUrl.includes('playlist=EaB1utQkmT8'))
    assert.ok(embedUrl.includes('enablejsapi=1'))
    const avatarEmbedUrl = buildYouTubeEmbedUrl(AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID, {
      startSeconds: AVATAR_OF_EMPTINESS_YOUTUBE_START_SECONDS
    })
    assert.ok(avatarEmbedUrl.includes('start=16'))
    assert.equal(AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID, '_sVVwv6UKUQ')
    assert.equal(
      AVATAR_OF_EMPTINESS_YOUTUBE_URL,
      'https://www.youtube.com/watch?v=_sVVwv6UKUQ&list=RD_sVVwv6UKUQ&start_radio=1'
    )
    assert.equal(parseYouTubeVideoId(AVATAR_OF_EMPTINESS_YOUTUBE_URL), AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID)

    const audio = new AudioService({
      defaultSettings: { masterVolume: 80, musicVolume: 65, sfxVolume: 75, isMuted: false }
    })
    assert.equal(audio.getMusicTypes().includes('universal_collapse'), true)
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.title, 'Universal Collapse')
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.bpm, 148)
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.stepCount, 128)
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.youtubeVideoId, 'EaB1utQkmT8')
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.youtubeUrl, DEVOURER_YOUTUBE_URL)
    assert.equal(MUSIC_TRACK_METADATA.universal_collapse.beatDropSeconds, DEVOURER_BEAT_DROP_SECONDS)
    assert.equal(audio.getEffectiveMusicVolumePercent(), 52)

    audio.playMusic('universal_collapse')
    assert.equal(audio.getCurrentMusicTrack(), 'universal_collapse')
    assert.equal(audio.isMusicPlaying(), true)
    assert.equal(audio.isExternalYouTubeActive(), true)

    audio.pauseMusic()
    assert.equal(audio.isMusicPlaying(), false)
    assert.equal(audio.getCurrentMusicTrack(), 'universal_collapse')

    audio.resumeMusic()
    assert.equal(audio.isMusicPlaying(), true)

    audio.toggleMute()
    assert.equal(audio.isMusicPlaying(), false)
    assert.equal(audio.getEffectiveMusicVolumePercent(), 0)
    audio.toggleMute()
    assert.equal(audio.isMusicPlaying(), true)
    assert.equal(audio.getEffectiveMusicVolumePercent(), 52)

    audio.stopMusic()
    assert.equal(audio.getCurrentMusicTrack(), null)
    assert.equal(audio.isMusicPlaying(), false)
    assert.equal(audio.isExternalYouTubeActive(), false)
    assert.ok(audio.getMusicTypes().includes('astral_scourge'))
    assert.equal(MUSIC_TRACK_METADATA.astral_scourge.title, 'Astral Scourge')
    assert.equal(MUSIC_TRACK_METADATA.astral_scourge.youtubeVideoId, ASTRAL_SCOURGE_YOUTUBE_VIDEO_ID)
    assert.equal(MUSIC_TRACK_METADATA.astral_scourge.youtubeUrl, ASTRAL_SCOURGE_YOUTUBE_URL)
    assert.equal(parseYouTubeVideoId(ASTRAL_SCOURGE_YOUTUBE_URL), ASTRAL_SCOURGE_YOUTUBE_VIDEO_ID)
    audio.playMusic('astral_scourge')
    assert.equal(audio.getCurrentMusicTrack(), 'astral_scourge')
    assert.equal(audio.isExternalYouTubeActive(), true)
    audio.stopMusic()
    assert.ok(audio.getMusicTypes().includes('infero_champion'))
    assert.equal(MUSIC_TRACK_METADATA.infero_champion.title, 'Inferno Champion')
    assert.equal(MUSIC_TRACK_METADATA.infero_champion.youtubeVideoId, INFERO_CHAMPION_YOUTUBE_VIDEO_ID)
    assert.equal(MUSIC_TRACK_METADATA.infero_champion.youtubeUrl, INFERO_CHAMPION_YOUTUBE_URL)
    assert.equal(parseYouTubeVideoId(INFERO_CHAMPION_YOUTUBE_URL), INFERO_CHAMPION_YOUTUBE_VIDEO_ID)
    audio.playMusic('infero_champion')
    assert.equal(audio.getCurrentMusicTrack(), 'infero_champion')
    assert.equal(audio.isExternalYouTubeActive(), true)
    audio.stopMusic()
    assert.ok(audio.getMusicTypes().includes('avatar_of_emptiness'))
    assert.equal(MUSIC_TRACK_METADATA.avatar_of_emptiness.youtubeVideoId, AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID)
    assert.equal(MUSIC_TRACK_METADATA.avatar_of_emptiness.youtubeStartSeconds, 16)
    audio.playMusic('avatar_of_emptiness')
    assert.equal(audio.getCurrentMusicTrack(), 'avatar_of_emptiness')
    assert.equal(audio.isExternalYouTubeActive(), true)
    audio.stopMusic()
    audio.destroy()
  })

  it('gives both Wave 15 bosses distinct cinematic entrances and correctly timed emergence', () => {
    assert.equal(WAVE_15_CUTSCENE_DURATION_SECONDS, 4.6)

    const a1Theme = getWave15CutsceneTheme('carbon_sector')
    const a2Theme = getWave15CutsceneTheme('astral_citadel')
    assert.equal(a1Theme.kind, 'w15_omega')
    assert.equal(a1Theme.durationSeconds, 5.4)
    assert.equal(a1Theme.revealDelaySeconds, 1.8)
    assert.equal(a1Theme.presentation, 'warning')
    assert.equal(a1Theme.particleStyle, 'carbon_inferno')
    assert.equal(a1Theme.speaker, 'Omega Overlord')
    assert.equal(a1Theme.warningTitle, 'BOSS WARNING // OMEGA OVERLORD')
    assert.ok(a1Theme.warningSubtitle.includes('CARBON SECTOR'))
    assert.ok(a1Theme.warningCriticalText.length > 0)

    assert.equal(a2Theme.kind, 'w15_seraph')
    assert.equal(a2Theme.durationSeconds, 6.2)
    assert.equal(a2Theme.revealDelaySeconds, 2.2)
    assert.equal(a2Theme.presentation, 'warning')
    assert.equal(a2Theme.particleStyle, 'astral_solar_fire')
    assert.equal(a2Theme.speaker, 'Solar Archon Seraph')
    assert.equal(a2Theme.warningTitle, 'BOSS WARNING // SOLAR ARCHON SERAPH')
    assert.ok(a2Theme.warningSubtitle.includes('ASTRAL CITADEL'))
    assert.ok(a2Theme.warningCriticalText.length > 0)

    assert.equal(DEVOURER_CUTSCENE_THEME.presentation, 'dialogue')
    assert.equal(DEVOURER_CUTSCENE_THEME.particleStyle, 'cosmic_rift')
    assert.equal(DEVOURER_CUTSCENE_THEME.line1, SECRET_DEVOURER_OF_GODS_CUTSCENE_LINES.line1)
    assert.equal(DEVOURER_CUTSCENE_THEME.line2, SECRET_DEVOURER_OF_GODS_CUTSCENE_LINES.line2)

    // Screen-shake & flash curve over Wave 15 4.6s duration (line 2 at 1.6s)
    const tear = computeBossCutsceneShake({
      elapsed: 0.05,
      duration: WAVE_15_CUTSCENE_DURATION_SECONDS,
      line2Time: 1.6
    })
    assert.ok(tear.intensity >= 7)
    const line2 = computeBossCutsceneShake({
      elapsed: 1.65,
      duration: WAVE_15_CUTSCENE_DURATION_SECONDS,
      line2Time: 1.6
    })
    assert.ok(line2.intensity >= 9 && line2.flashAlpha > 0.15)
    const preDrop = computeBossCutsceneShake({
      elapsed: WAVE_15_CUTSCENE_DURATION_SECONDS - 0.1,
      duration: WAVE_15_CUTSCENE_DURATION_SECONDS,
      line2Time: 1.6
    })
    assert.ok(preDrop.intensity >= 14)
    const postDrop = computeBossCutsceneShake({
      elapsed: WAVE_15_CUTSCENE_DURATION_SECONDS + 0.05,
      duration: WAVE_15_CUTSCENE_DURATION_SECONDS,
      line2Time: 1.6
    })
    assert.ok(postDrop.intensity >= 17 && postDrop.flashAlpha >= 0.45)
    const settled = computeBossCutsceneShake({
      elapsed: WAVE_15_CUTSCENE_DURATION_SECONDS + 1.1,
      duration: WAVE_15_CUTSCENE_DURATION_SECONDS,
      line2Time: 1.6
    })
    assert.equal(settled.intensity, 0)
    assert.equal(settled.flashAlpha, 0)

    // Wave 15 Final Boss entities hold emergence lock through their own scene durations
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 900, y: 860, hero })
    for (const areaId of ['carbon_sector', 'astral_citadel'] as const) {
      const theme = getWave15CutsceneTheme(areaId)
      const w15 = new Enemy({
        x: 900,
        y: 360,
        enemyData: getAreaBossTemplateForWave(areaId, 15),
        target: player,
        isBoss: true,
        isStationaryBoss: true,
        isFinalBoss: true,
        anchorPos: { x: 900, y: 360 },
        arenaBounds: { left: 260, top: 140, width: 1280, height: 720 }
      })
      assert.equal(w15.isSpawning, true)
      assert.equal(w15.spawnDelay, theme.durationSeconds)
      assert.equal(w15.cutsceneDelayTimer, theme.durationSeconds)

      for (let i = 0; i < 40; i++) {
        w15.update(0.05, player)
      }
      assert.equal(w15.isSpawning, true)

      const remainingSteps = Math.ceil(((theme.durationSeconds ?? 0) - 2) / 0.05) + 2
      for (let i = 0; i < remainingSteps; i++) {
        w15.update(0.05, player)
      }
      assert.equal(w15.isSpawning, false)
      assert.equal(w15.cutsceneDelayTimer, 0)
    }
  })
})

describe('Weapon accessory synergies', () => {
  it('activates three matched pairings, removes them on unequip, and keeps synergy values stable across accessory stars', () => {
    const assertBonusDelta = (actual: number, base: number, expected: number) =>
      assert.ok(Math.abs(actual - base - expected) < 0.001)
    assert.equal(WEAPON_ACCESSORY_SYNERGIES.length, 3)
    assert.equal(
      new Set(WEAPON_ACCESSORY_SYNERGIES.map((synergy) => `${synergy.weaponId}:${synergy.accessoryId}`)).size,
      WEAPON_ACCESSORY_SYNERGIES.length
    )

    for (const synergy of WEAPON_ACCESSORY_SYNERGIES) {
      assert.equal(getShopWeaponById(synergy.weaponId)?.id, synergy.weaponId)
      assert.equal(getShopAccessoryById(synergy.accessoryId)?.id, synergy.accessoryId)
      assert.ok(synergy.abilityName.length > 0)
      assert.ok(synergy.abilityDescription.length > 0)
      assert.ok(synergy.cooldownSeconds >= 15 && synergy.cooldownSeconds <= 30)
      const unpaired = computeEquippedAccessoryBonuses([synergy.accessoryId], {})
      const active = computeEquippedAccessoryBonuses(
        [synergy.accessoryId],
        {},
        synergy.weaponId
      )
      const fiveStarActive = computeEquippedAccessoryBonuses(
        [synergy.accessoryId],
        { [synergy.accessoryId]: 5 },
        synergy.weaponId
      )

      assert.deepEqual(
        getActiveWeaponAccessorySynergies(synergy.weaponId, [synergy.accessoryId]).map((entry) => entry.id),
        [synergy.id]
      )
      assert.equal(getActiveWeaponAccessorySynergies('wpn_plasma_lance', [synergy.accessoryId]).length, 0)
      assert.equal(getActiveWeaponAccessorySynergies(synergy.weaponId, []).length, 0)

      if (synergy.bonuses.damageMultiplier) {
        assertBonusDelta(active.damageMultiplier, unpaired.damageMultiplier, synergy.bonuses.damageMultiplier)
        assertBonusDelta(fiveStarActive.damageMultiplier, unpaired.damageMultiplier, synergy.bonuses.damageMultiplier)
      }
      if (synergy.bonuses.critDamageMultiplier) {
        assertBonusDelta(active.critDamageBonus, unpaired.critDamageBonus, synergy.bonuses.critDamageMultiplier)
        assertBonusDelta(fiveStarActive.critDamageBonus, unpaired.critDamageBonus, synergy.bonuses.critDamageMultiplier)
      }
      if (synergy.bonuses.cooldownReduction) {
        assertBonusDelta(
          active.cooldownRateMultiplier,
          unpaired.cooldownRateMultiplier,
          synergy.bonuses.cooldownReduction
        )
        assertBonusDelta(
          fiveStarActive.cooldownRateMultiplier,
          unpaired.cooldownRateMultiplier,
          synergy.bonuses.cooldownReduction
        )
      }

      const weaponRemoved = computeEquippedAccessoryBonuses([synergy.accessoryId], {}, 'wpn_plasma_lance')
      const accessoryRemoved = computeEquippedAccessoryBonuses([], {}, synergy.weaponId)
      assert.deepEqual(weaponRemoved, unpaired)
      assert.equal(getActiveWeaponAccessorySynergies(synergy.weaponId, []).length, 0)
      assert.ok(accessoryRemoved.damageMultiplier >= 1)
    }
  })
})

describe('Boss drop crafting', () => {
  it('adds successive ground-spike waves to Astral Riftspike upgrade levels', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map(getAstralRiftspikeWaveCount),
      [1, 2, 3, 4, 5]
    )
    assert.equal(getAstralRiftspikeWaveCount(0), 1)
    assert.equal(getAstralRiftspikeWaveCount(9), 5)
    assert.equal(
      getUpgradeLevelPerkHint('wpn_crafted_astral_scourge', 4),
      'Chains 4 rising spike waves across enemy lines'
    )
    assert.match(
      getUpgradeOverdriveHint('wpn_crafted_astral_scourge'),
      /5 successive ground-spike waves/
    )
    assert.match(
      getShopWeaponById('wpn_crafted_astral_scourge')?.function_desc || '',
      /waves of star-metal spikes/
    )
  })

  it('adds distinct Prismstorm and Astral Tempest weapon fusions', () => {
    const prismstorm = GEAR_FUSION_RECIPES.find(
      (entry) => entry.id === 'recipe_prismstorm_lance'
    )!
    const tempest = GEAR_FUSION_RECIPES.find(
      (entry) => entry.id === 'recipe_astral_tempest_pike'
    )!

    assert.deepEqual(
      prismstorm.gearIngredients?.map(({ itemId }) => itemId),
      ['wpn_plasma_lance', 'wpn_storm_glaive']
    )
    assert.equal(prismstorm.materials[0].materialId, 'mat_emerald_prism_monarch_prism')
    assert.equal(getShopWeaponById(prismstorm.itemId)?.name, 'Prismstorm Lance')
    assert.deepEqual(
      tempest.gearIngredients?.map(({ itemId }) => itemId),
      ['wpn_crafted_astral_scourge', 'wpn_crafted_astral_vortex_colossus']
    )
    assert.equal(tempest.materials[0].materialId, 'mat_astral_scourge_starheart')
    assert.equal(getShopWeaponById(tempest.itemId)?.name, 'Astral Tempest Pike')
    assert.equal(getWeaponVisualBehavior('wpn_crafted_astral_scourge').kind, 'spear_thrust')
    assert.equal(getWeaponVisualBehavior('wpn_crafted_astral_tempest').kind, 'hammer_swing')
  })

  it('consumes both component weapons and boss materials for the new fusions', () => {
    const userId = 'new_weapon_fusions_test'
    creditShopCoins(userId, 20_000)
    const openTargetCrate = (itemId: string, rarity: string, rarityRoll: number) => {
      const pool = SHOP_CATALOG.filter((item) => item.rarity === rarity)
      const index = pool.findIndex((item) => item.id === itemId)
      assert.ok(index >= 0, `${itemId} should exist in the ${rarity} crate pool`)
      let rngCall = 0
      return openSupplyCrate(userId, 'crate_mythic', () =>
        rngCall++ === 0 ? rarityRoll : (index + 0.5) / pool.length
      )
    }
    assert.equal(openTargetCrate('wpn_plasma_lance', 'uncommon', 0.1).success, true)
    assert.equal(openTargetCrate('wpn_storm_glaive', 'rare', 0.4).success, true)
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_05').success, true)
    assert.equal(craftBossRecipe(userId, 'recipe_prismstorm_lance').success, true)
    assert.equal(getTotalStackCount(getShopAccountState(userId), 'wpn_crafted_prismstorm_lance'), 1)

    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_10').success, true)
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_20').success, true)
    assert.equal(craftBossRecipe(userId, 'recipe_astral_vortex_colossus').success, true)
    assert.equal(craftBossRecipe(userId, 'recipe_astral_scourge').success, true)
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_20').success, true)
    assert.equal(craftBossRecipe(userId, 'recipe_astral_tempest_pike').success, true)
    const state = getShopAccountState(userId)
    assert.equal(getTotalStackCount(state, 'wpn_crafted_astral_scourge'), 0)
    assert.equal(getTotalStackCount(state, 'wpn_crafted_astral_vortex_colossus'), 0)
    assert.equal(getTotalStackCount(state, 'wpn_crafted_astral_tempest'), 1)
  })

  it('defines exactly three distinct themed drops and a recipe for every playable boss', () => {
    const areaOneMiniBossIds = enemies
      .filter((enemy) => enemy.category === 'Mini-Boss')
      .map((enemy) => enemy.id)
    const areaTwoMiniBossIds = AREA_TWO_ENEMIES
      .filter((enemy) => enemy.category === 'Mini-Boss')
      .map((enemy) => enemy.id)
    const areaThreeMiniBossIds = AREA_THREE_ENEMIES
      .filter((enemy) => enemy.category === 'Mini-Boss')
      .map((enemy) => enemy.id)
    const playableBossIds = [
      ...areaOneMiniBossIds,
      ...areaTwoMiniBossIds,
      ...AREA_TWO_BOSSES.map((boss) => boss.id),
      ...areaThreeMiniBossIds,
      ...AREA_THREE_BOSSES.map((boss) => boss.id)
    ]

    for (const enemyId of playableBossIds) {
      assert.ok(getBossDropSetId(enemyId), `${enemyId} must resolve to a drop set`)
    }
    assert.equal(getBossDropSetId('ene_04', true), 'omega_overlord')
    assert.equal(getBossDropSetId(SECRET_DEVOURER_OF_GODS_ID), null)
    assert.equal(PLAYABLE_BOSS_DROP_SETS.length, 13)
    assert.equal(
      PLAYABLE_BOSS_DROP_SETS.find((boss) => boss.id === 'primordial_starforge')?.name,
      'Inferno Champion'
    )
    assert.equal(BOSS_CRAFTING_RECIPES.length, PLAYABLE_BOSS_DROP_SETS.length)

    const materialIds = PLAYABLE_BOSS_DROP_SETS.flatMap((boss) => boss.materials.map((m) => m.id))
    assert.equal(materialIds.length, 39)
    assert.equal(new Set(materialIds).size, materialIds.length)
    for (const boss of PLAYABLE_BOSS_DROP_SETS) {
      assert.equal(boss.materials.length, 3)
      assert.equal(new Set(boss.materials.map((material) => material.name)).size, 3)
      const recipe = BOSS_CRAFTING_RECIPES.find((entry) => entry.bossId === boss.id)
      assert.ok(recipe, `${boss.name} must have a recipe`)
      assert.deepEqual(
        recipe?.materials.map((material) => material.materialId).sort(),
        boss.materials.map((material) => material.id).sort()
      )
      assert.ok(getShopItemById(recipe!.itemId), `${boss.name} recipe must produce gear`)
    }

    assert.equal(SHOP_CATALOG.length, SHOP_WEAPONS.length + SHOP_ACCESSORIES.length)
    for (const item of [...CRAFTED_WEAPONS, ...CRAFTED_ACCESSORIES]) {
      assert.equal(SHOP_CATALOG.some((shopItem) => shopItem.id === item.id), false)
    }
    for (const weapon of CRAFTED_WEAPONS) {
      assert.ok(weapon.id.startsWith('wpn_'))
      assert.equal(isVisiblePlayerWeaponId(weapon.id), true)
    }
    for (const accessory of CRAFTED_ACCESSORIES) {
      assert.ok(accessory.id.startsWith('acc_'))
      assert.equal(getShopAccessoryById(accessory.id)?.id, accessory.id)
    }
  })

  it('awards each boss set on defeat and persists all three material counts by account', () => {
    const userId = 'boss_crafting_reward_persistence_test'
    const combatIdentities: Array<{ enemyId: string; finalBoss?: boolean; setId: string }> = [
      { enemyId: 'ene_04', setId: 'aegis_commander' },
      { enemyId: 'ene_04', finalBoss: true, setId: 'omega_overlord' },
      { enemyId: 'ene_a2_05', setId: 'astral_bastion_warden' },
      { enemyId: 'boss_a2_05', setId: 'emerald_prism_monarch' },
      { enemyId: 'boss_a2_10', setId: 'astral_vortex_colossus' },
      { enemyId: 'boss_a2_15', setId: 'solar_archon_seraph' },
      { enemyId: 'boss_a2_20', setId: 'astral_scourge' },
      { enemyId: 'ene_a3_05', setId: 'crucible_brute' },
      { enemyId: 'ene_a3_06', setId: 'furnace_leviathan' },
      { enemyId: 'boss_a3_05', setId: 'cinder_crown' },
      { enemyId: 'boss_a3_10', setId: 'magma_artificer' },
      { enemyId: 'boss_a3_15', setId: 'searing_juggernaut' },
      { enemyId: 'boss_a3_20', setId: 'primordial_starforge' },
      { enemyId: 'ene_a4_05', setId: 'void_tick_herald' },
      { enemyId: 'ene_a4_06', setId: 'parallax_ravager' },
      { enemyId: 'boss_a4_05', setId: 'temporal_sentinel' },
      { enemyId: 'boss_a4_10', setId: 'astral_continuum' },
      { enemyId: 'boss_a4_15', setId: 'chronos_warden' },
      { enemyId: 'boss_a4_20', setId: 'chronos_oblivion' }
    ]

    for (const identity of combatIdentities) {
      assert.equal(getBossDropSetId(identity.enemyId, identity.finalBoss), identity.setId)
      const result = awardBossDropsForEnemy(userId, identity.enemyId, identity.finalBoss)
      assert.equal(result.success, true)
      assert.equal(result.materials?.length, 3)
    }

    const persisted = getShopAccountState(userId)
    for (const boss of PLAYABLE_BOSS_DROP_SETS) {
      for (const material of boss.materials) {
        assert.equal(persisted.bossMaterials[material.id], 1, `${material.name} should be saved`)
      }
    }

    const secretBossResult = awardBossDropsForEnemy(userId, SECRET_DEVOURER_OF_GODS_ID)
    assert.equal(secretBossResult.success, false)
    assert.equal(
      Object.keys(getShopAccountState(userId).bossMaterials).length,
      PLAYABLE_BOSS_DROP_SETS.length * 3,
      'secret boss must not add materials'
    )
  })

  it('awards the Malakor first-kill Sovereign trophy exactly once per account', () => {
    const userId = 'malakor_first_kill_test'
    const first = awardMalakorFirstKillBonus(userId)
    assert.equal(first.success, true)
    assert.equal(first.item?.id, MALAKOR_FIRST_KILL_EXOTIC_ID)
    assert.equal(first.item?.tierLabel, 'Exotic')
    const state = getShopAccountState(userId)
    assert.equal(state.malakorFirstKillClaimed, true)
    assert.equal(getTotalStackCount(state, MALAKOR_FIRST_KILL_EXOTIC_ID), 1)
    assert.ok(
      getInventoryStacks(state).some((entry) => entry.itemId === MALAKOR_FIRST_KILL_EXOTIC_ID),
      'trophy weapon lands in inventory'
    )

    const second = awardMalakorFirstKillBonus(userId)
    assert.equal(second.success, false)
    assert.ok(second.error)
    assert.equal(
      getTotalStackCount(getShopAccountState(userId), MALAKOR_FIRST_KILL_EXOTIC_ID),
      1,
      'second kill does not duplicate the trophy'
    )
  })

  it('rejects missing materials and consumes recipe materials when adding crafted gear', () => {
    const userId = 'boss_crafting_recipe_validation_test'
    const boss = PLAYABLE_BOSS_DROP_SETS.find((entry) => entry.id === 'aegis_commander')!
    const recipe = BOSS_CRAFTING_RECIPES.find((entry) => entry.bossId === boss.id)!

    const unavailable = craftBossRecipe(userId, recipe.id)
    assert.equal(unavailable.success, false)
    assert.equal(getTotalStackCount(getShopAccountState(userId), recipe.itemId), 0)

    const award = awardBossDropsForEnemy(userId, 'ene_04')
    assert.equal(award.success, true)
    const crafted = craftBossRecipe(userId, recipe.id)
    assert.equal(crafted.success, true)
    assert.equal(crafted.item?.id, recipe.itemId)
    assert.equal(getTotalStackCount(getShopAccountState(userId), recipe.itemId), 1)
    assert.ok(
      getInventoryStacks(getShopAccountState(userId)).some((entry) => entry.itemId === recipe.itemId),
      'crafted gear must appear in inventory'
    )
    assert.equal(equipShopWeapon(userId, recipe.itemId).success, true)
    for (const material of boss.materials) {
      assert.equal(getShopAccountState(userId).bossMaterials[material.id] || 0, 0)
    }

    const secondCraft = craftBossRecipe(userId, recipe.id)
    assert.equal(secondCraft.success, false, 'spent materials cannot be reused')
    assert.equal(getTotalStackCount(getShopAccountState(userId), recipe.itemId), 1)
  })

  it('fuses owned weapons with a boss drop into the Solar Void Reaper', () => {
    const userId = 'solar_void_reaper_fusion_test'
    const recipe = GEAR_FUSION_RECIPES.find(
      (entry) => entry.id === 'recipe_solar_void_reaper'
    )!
    const starheart = 'mat_astral_scourge_starheart'
    creditShopCoins(userId, 10_000)
    const legendaryPool = SHOP_CATALOG.filter((item) => item.rarity === 'legendary')
    for (const itemId of ['wpn_void_reaper', 'wpn_solar_flail']) {
      const index = legendaryPool.findIndex((entry) => entry.id === itemId)
      assert.ok(index >= 0, `${itemId} should be available in the legendary crate pool`)
      let rngCall = 0
      const opened = openSupplyCrate(userId, 'crate_mythic', () =>
        rngCall++ === 0 ? 0.9 : (index + 0.5) / legendaryPool.length
      )
      assert.equal(opened.success, true)
      assert.equal(opened.item?.id, itemId)
    }
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_20').success, true)
    assert.equal(equipShopWeapon(userId, 'wpn_void_reaper').success, true)

    const crafted = craftBossRecipe(userId, recipe.id)
    const state = getShopAccountState(userId)
    assert.equal(crafted.success, true)
    assert.equal(crafted.item?.id, 'wpn_crafted_solar_void_reaper')
    assert.equal(getTotalStackCount(state, 'wpn_void_reaper'), 0)
    assert.equal(getTotalStackCount(state, 'wpn_solar_flail'), 0)
    assert.equal(state.bossMaterials[starheart] || 0, 0)
    assert.equal(state.equippedWeaponId, null, 'consumed equipped gear should be unequipped')
    assert.equal(getTotalStackCount(state, recipe.itemId), 1)

    const missingInputs = craftBossRecipe(userId, recipe.id)
    assert.equal(missingInputs.success, false)
  })

  it('crafts combination accessories from existing accessories and boss drops', () => {
    const userId = 'eclipse_aegis_fusion_test'
    const omegaRecipe = BOSS_CRAFTING_RECIPES.find(
      (entry) => entry.bossId === 'omega_overlord'
    )!
    const seraphRecipe = BOSS_CRAFTING_RECIPES.find(
      (entry) => entry.bossId === 'solar_archon_seraph'
    )!
    const fusionRecipe = GEAR_FUSION_RECIPES.find(
      (entry) => entry.id === 'recipe_eclipse_aegis'
    )!
    assert.equal(awardBossDropsForEnemy(userId, 'ene_04', true).success, true)
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_15').success, true)
    assert.equal(craftBossRecipe(userId, omegaRecipe.id).success, true)
    assert.equal(craftBossRecipe(userId, seraphRecipe.id).success, true)
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_20').success, true)

    const crafted = craftBossRecipe(userId, fusionRecipe.id)
    const state = getShopAccountState(userId)
    assert.equal(crafted.success, true)
    assert.equal(crafted.item?.id, 'acc_crafted_eclipse_aegis')
    assert.equal(getTotalStackCount(state, 'acc_crafted_omega_overlord'), 0)
    assert.equal(getTotalStackCount(state, 'acc_crafted_solar_archon_seraph'), 0)
    assert.equal(getTotalStackCount(state, 'acc_crafted_eclipse_aegis'), 1)
    assert.equal(getShopAccessoryById('acc_crafted_vortex_harness')?.id, 'acc_crafted_vortex_harness')
  })

  it('charges premium exotic markup prices in rare rotating-shop appearances', () => {
    const baseMs = 1_750_000_000_000
    let exoticWindows = 0
    let exoticSeen = false
    const windowCount = 800
    for (let i = 0; i < windowCount; i++) {
      const snapshot = getShopRotation(baseMs + i * SHOP_ROTATION_INTERVAL_MS)
      const entries = [...snapshot.entries, ...(snapshot.relicEntry ? [snapshot.relicEntry] : [])]
      let hasExotic = false
      for (const entry of entries) {
        if (entry.item.rarity === 'celestial') {
          hasExotic = true
          exoticSeen = true
          assert.equal(entry.discountPercent, 0)
          assert.ok(entry.markupPercent >= 120, 'exotic markup should be at least +120%')
          assert.ok(entry.salePrice > entry.originalPrice, 'exotic entries must cost a premium')
        } else {
          assert.equal(entry.markupPercent, 0)
          assert.ok(entry.salePrice < entry.originalPrice)
          assert.ok(entry.discountPercent >= 15 && entry.discountPercent <= 35)
        }
      }
      if (hasExotic) exoticWindows++
    }
    assert.equal(exoticSeen, true, 'exotic entries should appear across scanned rotations')
    assert.ok(
      exoticWindows / windowCount < 0.05,
      `exotics should be very rare in the rotation (saw ${exoticWindows}/${windowCount})`
    )
  })

  it('prices mythic and exotic shop gear at premium tiers', () => {
    for (const item of SHOP_CATALOG) {
      if (item.rarity === 'mythic') {
        assert.ok(item.price >= 9000, `${item.id} mythic price should be at least 9000 (got ${item.price})`)
      }
      if (item.rarity === 'celestial') {
        assert.ok(item.price >= 13000, `${item.id} exotic price should be at least 13000 (got ${item.price})`)
      }
    }
    assert.equal(getShopWeaponById('wpn_muramasa')?.price, 11000)
    assert.equal(getShopWeaponById('wpn_celestial_judgment')?.price, 16000)
  })

  it('lets salvaged Aether Shards substitute missing boss materials in fusions', () => {
    const userId = 'fusion_shard_assist_test'
    const recipe = GEAR_FUSION_RECIPES.find((entry) => entry.id === 'recipe_solar_void_reaper')!
    grantShopGearItem(userId, 'wpn_void_reaper')
    grantShopGearItem(userId, 'wpn_solar_flail')

    const blocked = craftBossRecipe(userId, recipe.id)
    assert.equal(blocked.success, false, 'fusion without materials or shards must fail')

    grantShopGearItem(userId, 'acc_calamity_heart', 0, 2)
    let state = getShopAccountState(userId)
    assert.equal(getTotalStackCount(state, 'acc_calamity_heart'), 2)
    const salvaged = salvageShopItem(userId, 'acc_calamity_heart')
    assert.equal(salvaged.success, true)
    const salvaged2 = salvageShopItem(userId, 'acc_calamity_heart')
    assert.equal(salvaged2.success, true)
    state = getShopAccountState(userId)
    const shardsBefore = state.aetherShards || 0
    assert.ok(shardsBefore >= FUSION_SHARD_COST_PER_MATERIAL, 'two mythic salvages should fund one assist')

    const assistCost = getFusionShardAssistCost(recipe, state)
    assert.equal(assistCost, FUSION_SHARD_COST_PER_MATERIAL, 'one missing material unit costs the flat shard rate')

    const crafted = craftBossRecipe(userId, recipe.id, { shardAssist: true })
    assert.equal(crafted.success, true)
    assert.equal(crafted.item?.id, 'wpn_crafted_solar_void_reaper')
    state = getShopAccountState(userId)
    assert.equal(state.aetherShards || 0, shardsBefore - assistCost)
    assert.equal(getTotalStackCount(state, 'wpn_void_reaper'), 0)
    assert.equal(getTotalStackCount(state, 'wpn_solar_flail'), 0)
    assert.equal(getTotalStackCount(state, 'wpn_crafted_solar_void_reaper'), 1)
    assert.equal(state.bossMaterials['mat_astral_scourge_starheart'] || 0, 0, 'assist must not consume materials')
  })

  it('builds the boss drop journal from playable loot and account-owned materials', () => {
    const userId = 'boss_drop_journal_account_test'
    assert.equal(awardBossDropsForEnemy(userId, 'boss_a2_20').success, true)

    const state = getShopAccountState(userId)
    const journal = getBossDropJournal(state)
    assert.equal(journal.length, PLAYABLE_BOSS_DROP_SETS.length)
    assert.equal(journal.some((boss) => boss.name.includes('Devourer of Gods')), false)
    assert.ok(journal.every((boss) => boss.materials.length === 3))

    const scourge = journal.find((boss) => boss.id === 'astral_scourge')!
    assert.equal(scourge.collectedCount, 3)
    assert.ok(scourge.materials.every((material) => material.owned === 1))
    assert.equal(
      scourge.recipes.find((recipe) => recipe.itemId === 'wpn_crafted_astral_scourge')?.canCraft,
      true
    )
    const solarVoidReaper = scourge.recipes.find(
      (recipe) => recipe.itemId === 'wpn_crafted_solar_void_reaper'
    )!
    assert.equal(solarVoidReaper.canCraft, false, 'owned materials alone do not satisfy gear inputs')
    assert.equal(solarVoidReaper.materialRequirements[0].owned, 1)
    assert.equal(solarVoidReaper.gearRequirements.length, 2)

    const otherAccount = getBossDropJournal(getShopAccountState('boss_drop_journal_empty_account'))
    assert.equal(otherAccount.find((boss) => boss.id === 'astral_scourge')?.collectedCount, 0)
  })

  it('merges cross-device global leaderboard scores without duplicating IDs', async () => {
    const submitted = await submitScore({
      userId: 'acct_merge_test_user',
      playerName: 'LocalPilot',
      survivalSeconds: 120,
      coinsCollected: 20,
      enemiesDefeated: 45,
      damageFreeWaveStreak: 3,
      waveReached: 5,
      heroUsed: 'hero_01'
    })

    const cloudMirror = {
      ...submitted.scoreRecord,
      player_name: 'LocalPilot'
    }
    const remoteDeviceRun = {
      id: 'remote_device_run_999',
      user_id: 'uid_remote_alpha',
      player_name: 'RemoteAce',
      final_score: 45000,
      survival_seconds: 1500,
      coins_collected: 1200,
      enemies_defeated: 900,
      damage_free_wave_streak: 12,
      hero_used: 'hero_07',
      wave_reached: 20,
      created_at: new Date().toISOString(),
      isCurrentUser: false
    }

    const merged = mergeAndFilterScores([remoteDeviceRun, cloudMirror], {
      sortBy: 'final_score',
      currentUserId: 'acct_merge_test_user'
    })

    assert.equal(merged.filter((r) => r.id === submitted.scoreRecord.id).length, 1)
    assert.equal(merged[0].id, 'remote_device_run_999')
    assert.equal(merged[0].player_name, 'RemoteAce')

    const filteredRemote = mergeAndFilterScores([remoteDeviceRun, cloudMirror], {
      search: 'remote',
      heroId: 'hero_07'
    })
    assert.equal(filteredRemote.length, 1)
    assert.equal(filteredRemote[0].id, 'remote_device_run_999')
  })

  it('authorizes Dev Panel account interactions strictly for 408443@guhsd.net', async () => {
    const reg = await registerAccount({
      username: 'TargetPilot',
      email: 'target_pilot_dev@example.com',
      password: 'password123',
      favoriteHero: 'hero_02'
    })
    assert.equal(reg.success, true)
    assert.ok(reg.user)

    const allAccounts = await fetchGlobalOperatives(true)
    const target = allAccounts.find((a) => a.id === reg.user!.id)!
    assert.ok(target, 'registered operative should be visible to Dev Panel roster')

    // Reject unauthorized user
    const denied = await devModifyAccountCoins(target, 'other_user@example.com', 'add', 5000)
    assert.equal(denied.success, false)

    // Coins: add, deduct, set
    assert.equal((await devModifyAccountCoins(target, DEV_AUTHORIZED_EMAIL, 'add', 2500)).success, true)
    assert.equal(getShopAccountState(target.id).balance, 2500)
    assert.equal((await devModifyAccountCoins(target, DEV_AUTHORIZED_EMAIL, 'deduct', 500)).success, true)
    assert.equal(getShopAccountState(target.id).balance, 2000)
    assert.equal((await devModifyAccountCoins(target, DEV_AUTHORIZED_EMAIL, 'set', 7777)).success, true)
    assert.equal(getShopAccountState(target.id).balance, 7777)

    // Rename callsign
    assert.equal((await devRenameAccount(target, DEV_AUTHORIZED_EMAIL, 'RenamedAce')).success, true)
    const renamed = listSavedAccounts().find((a) => a.id === target.id)
    assert.equal(renamed?.username, 'RenamedAce')

    // Gift gear & unlock hero
    const gearId = SHOP_CATALOG[0].id
    assert.equal((await devGiftGearToAccount(target, DEV_AUTHORIZED_EMAIL, gearId, 2)).success, true)
    assert.ok(getTotalStackCount(getShopAccountState(target.id), gearId) >= 1)
    assert.equal((await devUnlockHeroForAccount(target, DEV_AUTHORIZED_EMAIL, 'hero_07')).success, true)
    assert.equal(isHeroUnlocked(target.id, 'hero_07'), true)

    // Suspend & unsuspend
    assert.equal((await devSetAccountStatus(target, DEV_AUTHORIZED_EMAIL, 'suspended', 'Audit hold')).success, true)
    assert.equal(getLocalAccountStatus(target.id).status, 'suspended')
    assert.equal(getLocalAccountStatus(target.id).devNote, 'Audit hold')
    assert.equal((await devSetAccountStatus(target, DEV_AUTHORIZED_EMAIL, 'active', '')).success, true)
    assert.equal(getLocalAccountStatus(target.id).status, 'active')

    // Reset telemetry stats
    await submitScore({
      userId: target.id,
      playerName: 'RenamedAce',
      survivalSeconds: 60,
      coinsCollected: 10,
      enemiesDefeated: 20,
      damageFreeWaveStreak: 1,
      waveReached: 3,
      heroUsed: 'hero_02'
    })
    assert.ok(getLocalPlayerTelemetry(target.id).total_games >= 1)
    assert.equal((await devResetAccountStats(target, DEV_AUTHORIZED_EMAIL)).success, true)
    assert.equal(getLocalPlayerTelemetry(target.id).total_games, 0)
    assert.equal(getLocalPlayerTelemetry(target.id).highest_score, 0)
  })

  it('gives every craftable and fused weapon apex stats, crit profiles, and Lv1-5 hints', () => {
    for (const weapon of CRAFTED_WEAPONS) {
      const crit = getWeaponCritProfile(weapon.id)
      assert.ok(crit.critChanceBonus > 0, `${weapon.id} should have bonus crit chance`)
      assert.ok(crit.critDamageBonus > 0, `${weapon.id} should have bonus crit damage`)
      for (const lv of [1, 2, 3, 4]) {
        const hint = getUpgradeLevelPerkHint(weapon.id, lv)
        assert.ok(
          !hint.startsWith('Increases weapon power'),
          `${weapon.id} level ${lv} should have a bespoke hint`
        )
      }
      const overdrive = getUpgradeOverdriveHint(weapon.id)
      assert.ok(
        overdrive !== 'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern',
        `${weapon.id} should have a bespoke Lv 5 Overdrive hint`
      )
    }

    const riftspike = getShopWeaponById('wpn_crafted_astral_scourge')!
    const vortex = getShopWeaponById('wpn_crafted_astral_vortex_colossus')!
    const tempest = getShopWeaponById('wpn_crafted_astral_tempest')!
    const solarVoid = getShopWeaponById('wpn_crafted_solar_void_reaper')!
    assert.ok(tempest.damage > riftspike.damage && tempest.damage > vortex.damage)
    assert.ok(solarVoid.damage > (getShopWeaponById('wpn_void_reaper')?.damage ?? 0))
  })

  it('persists disabled attack numbers setting and mounts top-right Settings controls cleanly without overlapping', () => {
    const store = new Map<string, string>()
    const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, String(value))
        },
        removeItem: (key: string) => {
          store.delete(key)
        },
        clear: () => {
          store.clear()
        }
      }
    })
    try {
      saveAccessibilitySettings({
        ...DEFAULT_ACCESSIBILITY_SETTINGS,
        showDamageNumbers: false
      })
      assert.equal(loadAccessibilitySettings().showDamageNumbers, false)
      saveAccessibilitySettings(DEFAULT_ACCESSIBILITY_SETTINGS)
      assert.equal(loadAccessibilitySettings().showDamageNumbers, true)
    } finally {
      if (prevDescriptor) {
        Object.defineProperty(globalThis, 'localStorage', prevDescriptor)
      } else {
        delete (globalThis as { localStorage?: unknown }).localStorage
      }
    }

    const appSource = readFileSync('src/App.tsx', 'utf8')
    const headerSource = readFileSync('src/components/layout/Header.tsx', 'utf8')
    const settingsSource = readFileSync('src/components/ui/SettingsModal.tsx', 'utf8')
    const pauseSource = readFileSync('src/components/views/PlayView/PauseMenu.tsx', 'utf8')
    assert.match(appSource, /<SettingsModalHost\s*\/>/)
    assert.match(headerSource, /<SettingsButton/)
    assert.doesNotMatch(settingsSource, /fixed bottom-4 right-4/)
    assert.match(settingsSource, /Attack Numbers/)
    assert.match(settingsSource, /toggleDamageNumbers/)
    assert.match(pauseSource, /SETTINGS/)
  })

  it('renders bespoke Solar Void Reaper scythe sprite and eclipse Scythe projectiles cleanly', () => {
    const calls: string[] = []
    const mockCtx = {
      clearRect: () => calls.push('clearRect'),
      save: () => calls.push('save'),
      restore: () => calls.push('restore'),
      translate: () => calls.push('translate'),
      rotate: () => calls.push('rotate'),
      scale: () => calls.push('scale'),
      beginPath: () => calls.push('beginPath'),
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      arc: () => calls.push('arc'),
      ellipse: () => calls.push('ellipse'),
      fill: () => calls.push('fill'),
      stroke: () => calls.push('stroke'),
      fillRect: () => {},
      strokeRect: () => {},
      roundRect: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1
    } as unknown as CanvasRenderingContext2D

    drawCatalogItemSprite(mockCtx, 'wpn_crafted_solar_void_reaper', 64, { stars: 5 })
    drawWorldWeaponSprite(mockCtx, {
      weaponId: 'wpn_crafted_solar_void_reaper',
      aimAngle: 0.4,
      actionProgress: 0.5,
      isLv5: true
    })

    const proj = new Projectile({
      x: 100,
      y: 100,
      width: 28,
      height: 28,
      speed: 580,
      direction: { x: 1, y: 0 },
      damage: 90,
      color: '#F97316',
      type: 'Scythe'
    })
    const voidProj = new Projectile({
      x: 120,
      y: 120,
      width: 24,
      height: 24,
      speed: 540,
      direction: { x: 1, y: 0 },
      damage: 70,
      color: '#C084FC',
      type: 'Scythe'
    })
    const cam = new Camera(800, 600)
    proj.draw(mockCtx, cam)
    voidProj.draw(mockCtx, cam)

    const solarVoid = getShopWeaponById('wpn_crafted_solar_void_reaper')!
    assert.ok(solarVoid.damage >= 205 && solarVoid.cooldown_s <= 0.88)
    assert.match(getUpgradeLevelPerkHint('wpn_crafted_solar_void_reaper', 3), /X-crossed eclipse rifts/)
    assert.match(getUpgradeOverdriveHint('wpn_crafted_solar_void_reaper'), /Eclipse Scythe whirlwind/i)
    assert.ok(calls.includes('ellipse'), 'Solar Void Reaper should render its orbiting eclipse accretion ring')
    assert.ok(calls.filter((c) => c === 'arc').length >= 4)
  })

  it('reworks Void Scythe and Solar Void Reaper into pure melee scythes with bespoke visuals and no thrown projectiles', () => {
    const voidCalls: string[] = []
    const mockCtx = {
      clearRect: () => voidCalls.push('clearRect'),
      save: () => voidCalls.push('save'),
      restore: () => voidCalls.push('restore'),
      translate: () => voidCalls.push('translate'),
      rotate: () => voidCalls.push('rotate'),
      scale: () => voidCalls.push('scale'),
      beginPath: () => voidCalls.push('beginPath'),
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      arc: () => voidCalls.push('arc'),
      ellipse: () => voidCalls.push('ellipse'),
      fill: () => voidCalls.push('fill'),
      stroke: () => voidCalls.push('stroke'),
      fillRect: () => {},
      strokeRect: () => {},
      roundRect: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1
    } as unknown as CanvasRenderingContext2D

    drawCatalogItemSprite(mockCtx, 'wpn_void_reaper', 64, { stars: 5 })
    drawWorldWeaponSprite(mockCtx, {
      weaponId: 'wpn_void_reaper',
      aimAngle: 0.3,
      actionProgress: 0.5,
      isLv5: true
    })

    const voidScythe = getShopWeaponById('wpn_void_reaper')!
    assert.ok(voidScythe.damage >= 98 && voidScythe.cooldown_s <= 1.0)
    assert.equal(getWeaponVisualBehavior('wpn_void_reaper').kind, 'melee_swing')
    assert.ok(voidCalls.includes('ellipse'), 'Void Singularity Scythe should render its suspended singularity accretion ring')
    assert.ok(voidCalls.filter((c) => c === 'arc').length >= 4)
    assert.doesNotMatch(getUpgradeOverdriveHint('wpn_void_reaper'), /homing void scythes/i)
    assert.doesNotMatch(getUpgradeOverdriveHint('wpn_crafted_solar_void_reaper'), /homing explosive scythes/i)

    const gameContainerSource = readFileSync('src/components/views/PlayView/GameContainer.tsx', 'utf8')
    const voidBlockStart = gameContainerSource.indexOf("case 'wpn_void_reaper': {")
    const solarBlockStart = gameContainerSource.indexOf("case 'wpn_crafted_solar_void_reaper': {")
    const muramasaBlockStart = gameContainerSource.indexOf("case 'wpn_muramasa': {")
    assert.ok(voidBlockStart > 0 && solarBlockStart > voidBlockStart && muramasaBlockStart > solarBlockStart)

    const voidBlock = gameContainerSource.slice(voidBlockStart, solarBlockStart)
    const solarBlock = gameContainerSource.slice(solarBlockStart, muramasaBlockStart)
    assert.equal(voidBlock.includes('playerProjectilesRef.current.push'), false, 'Void Scythe should not throw projectiles')
    assert.equal(solarBlock.includes('playerProjectilesRef.current.push'), false, 'Solar Void Reaper should not throw projectiles')
    assert.equal(voidBlock.includes("kind: 'void_reaper_ring'"), true)
    assert.equal(voidBlock.includes("kind: 'void_scythe_echo'"), true)
    assert.equal(solarBlock.includes("kind: 'void_reaper_ring'"), true)
    assert.equal(solarBlock.includes("kind: 'void_scythe_echo'"), true)
  })

  it('sets Astral Scourge grid lasers to 80 damage, boss damage to 250, and shield max-level deflect cooldown to 20s', () => {
    const player = new Player({ x: 700, y: 680, hero: heroes[0] })
    const scourge = new Enemy({
      x: 500,
      y: 500,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    assert.equal(ASTRAL_SCOURGE_CONTACT_DAMAGE, 250)
    assert.equal(ASTRAL_SCOURGE_GRID_LASER_DAMAGE, 80)
    assert.equal(scourge.damage, 250)
    assert.equal(
      getEnemyHitDamage(scourge.damage, true, undefined, scourge.isAstralScourge),
      250,
      'Astral Scourge boss contact/tail/segment hits should deal 250 effective pre-defense damage'
    )

    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.damageScale = 2.4
    scourge.specialCooldown = 100
    scourge.shootCooldown = 100
    scourge.update(0.01, player)

    const ringAttack = scourge.spawnTelegraphedAttack('astral_orbital_grid')
    assert.ok(ringAttack)
    assert.equal(ringAttack.damage, 80)
    assert.equal(ringAttack.bypassDamageMultiplier, true)
    assert.equal(
      getEnemyHitDamage(ringAttack.damage, true, undefined, Boolean(ringAttack.bypassDamageMultiplier)),
      80,
      'Astral Scourge orbital grid lasers should deal 80 effective pre-defense damage'
    )

    const gameContainerSource = readFileSync('src/components/views/PlayView/GameContainer.tsx', 'utf8')
    assert.ok(gameContainerSource.includes('damagePlayer(enemy.damage, ec, hitSource, enemy.isAstralScourge)'))
    assert.ok(gameContainerSource.includes('damagePlayer(enemy.damage, tail, hitSource, enemy.isAstralScourge)'))
    assert.ok(gameContainerSource.includes('damagePlayer(segDamage, ec, hitSource, enemy.isAstralScourge)'))

    assert.equal(isShieldUpgradeId('upg_11'), true)
    assert.equal(isShieldUpgradeId('upg_15'), true)
    assert.equal(isShieldUpgradeId('upg_12'), false)
    assert.equal(MAX_LEVEL_SHIELD_DEFLECT_COOLDOWN_SECONDS, 20)

    const lv4Matrix = getUpgradeLevelStats(0, 12, 4)
    const lv5Matrix = getUpgradeLevelStats(0, 12, MAX_WEAPON_UPGRADE_LEVEL)
    assert.equal(
      getShieldUpgradeCooldownSeconds('upg_11', 4, lv4Matrix.cooldown_s),
      lv4Matrix.cooldown_s
    )
    assert.equal(
      getShieldUpgradeCooldownSeconds('upg_11', MAX_WEAPON_UPGRADE_LEVEL, lv5Matrix.cooldown_s),
      20
    )
    assert.equal(
      getShieldUpgradeCooldownSeconds('upg_15', MAX_WEAPON_UPGRADE_LEVEL, getUpgradeLevelStats(0, 8, MAX_WEAPON_UPGRADE_LEVEL).cooldown_s),
      20
    )
    assert.match(getUpgradeOverdriveHint('upg_11'), /every 20s/i)
    assert.match(getUpgradeOverdriveHint('upg_15'), /every 20s/i)
  })

  it('increases regular enemy health scaling and boosts Area 2 and Area 3 boss health pools', () => {
    assert.ok(REGULAR_ENEMY_BASE_HP_MULTIPLIER > 1)
    assert.ok(getRegularEnemyScaling(5, 120).hpMultiplier > 2.8)
    assert.ok(getRegularEnemyScaling(10, 480).hpMultiplier > 12)

    assert.ok(ASTRAL_SCOURGE_PHASE_ONE_HP >= 1_450_000)
    assert.ok(ASTRAL_SCOURGE_PHASE_TWO_HP >= 3_500_000)
    assert.ok(getAreaFinalBossHp('astral_citadel') >= 350_000)
    assert.ok(getAreaFinalBossHp('molten_starforge') >= 1_500_000)

    assert.ok(getAreaTwoBossBuff(5).hpMultiplier >= 4.8)
    assert.ok(getAreaTwoBossBuff(10).hpMultiplier >= 6.5)
    assert.ok(getAreaTwoBossBuff(15).hpMultiplier >= 0.22)
    assert.ok(getAreaTwoBossBuff(25).hpMultiplier >= 9.0)

    assert.ok(getAreaThreeBossBuff(5).hpMultiplier >= 6.4)
    assert.ok(getAreaThreeBossBuff(10).hpMultiplier >= 8.5)
    assert.ok(getAreaThreeBossBuff(15).hpMultiplier >= 0.28)
    assert.ok(getAreaThreeBossBuff(25).hpMultiplier >= 10.8)
  })

  it('makes Astral Scourge tail solid during the orbital ring attack without spawning extra projectiles', () => {
    const player = new Player({ x: 800, y: 800, hero: heroes[0] })
    const scourge = new Enemy({
      x: 500,
      y: 800,
      enemyData: AREA_TWO_BOSSES[3],
      isBoss: true,
      isFinalBoss: true
    })
    scourge.isSpawning = false
    scourge.bossPhase = 2
    scourge.specialCooldown = 100
    scourge.shootCooldown = 100
    scourge.update(0.01, player)

    const grid = scourge.spawnTelegraphedAttack('astral_orbital_grid')!
    assert.equal(grid.damage, 80)
    assert.ok((grid.gridLines?.length ?? 0) >= 8, 'Orbital ring should launch denser 8 or 10 laser lines')

    // Pre-lock segment collision: dashing into a trailing segment should push out
    const orbitRadius = grid.orbitRadius ?? ASTRAL_SCOURGE_PHASE_TWO_ORBIT_RADIUS
    const center = { x: grid.orbitCenterX!, y: grid.orbitCenterY! }
    scourge.update(0.2, player)
    const sampleSeg = scourge.dogSegments[Math.floor(scourge.dogSegments.length / 2)]
    const segBlocked = resolveAstralOrbitalRingCollision(
      scourge,
      { x: sampleSeg.x + 2, y: sampleSeg.y + 2, radius: 14 },
      { x: center.x, y: center.y }
    )
    assert.equal(segBlocked.collided, true)

    // Advance until ring locks
    for (let step = 0; step < 52 && !grid.ringLocked; step++) {
      scourge.update(0.1, player)
    }
    assert.equal(grid.ringLocked, true)

    // Trying to dash out from inside the locked ring cannot cross orbitRadius
    const prevInside = { x: center.x + orbitRadius - 45, y: center.y }
    const attemptedDashOut = { x: center.x + orbitRadius + 80, y: center.y }
    const blockedOut = resolveAstralOrbitalRingCollision(
      scourge,
      { x: attemptedDashOut.x, y: attemptedDashOut.y, radius: 14 },
      prevInside
    )
    assert.equal(blockedOut.collided, true)
    assert.ok(
      Math.hypot(blockedOut.x - center.x, blockedOut.y - center.y) < orbitRadius - 20,
      'Player must stay trapped inside the solid worm ring until escape begins'
    )

    // Trigger first laser volley beat and confirm no extra projectiles spawn
    scourge.projectiles = []
    while (!grid.gridPulseFiring) {
      scourge.update(0.05, player)
    }
    assert.equal(
      scourge.projectiles.length,
      0,
      'Orbital ring volley should not spawn extra projectiles'
    )

    // Once escaping begins, ring collision releases
    grid.activeTimer = grid.laserDuration!
    scourge.update(0.05, player)
    assert.equal(grid.isEscaping, true)
    const released = resolveAstralOrbitalRingCollision(
      scourge,
      { x: attemptedDashOut.x, y: attemptedDashOut.y, radius: 14 },
      prevInside
    )
    assert.equal(released.collided, false)
  })

  it('supports 5-stage Boss Rush gauntlet, stage bounties, records, and Boss Rush leaderboard filtering', () => {
    assert.equal(BOSS_RUSH_AREA_ID, 'boss_rush')
    assert.equal(BOSS_RUSH_TOTAL_STAGES, 5)
    assert.equal(BOSS_RUSH_STAGES.length, 5)
    assert.equal(BOSS_RUSH_INTERMISSION_HEAL_RATIO, 0.55)
    assert.equal(BOSS_RUSH_STAGES.map((s) => s.bossEnemyId).join(','), 'enemy_04,boss_a2_15,boss_a2_20,boss_a3_15,boss_a3_20')

    const stage3 = getBossRushStage(3)!
    assert.equal(stage3.name, 'Astral Scourge')
    assert.equal(stage3.areaId, 'astral_citadel')
    assert.equal(getBossRushStage(99), undefined)

    const normalStage1 = computeBossRushStageCoinReward(1, 'normal', false)
    const expertFinal = computeBossRushStageCoinReward(5, 'expert', true)
    assert.equal(normalStage1, BOSS_RUSH_STAGES[0].bonusCoins)
    assert.ok(expertFinal > BOSS_RUSH_STAGES[4].bonusCoins + BOSS_RUSH_CLEAR_BONUS_COINS)

    assert.equal(BOSS_RUSH_BOSS_HP_MULTIPLIER, 0.28)
    assert.equal(BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER, 1.5)
    const rushScaled = applyBossRushCombatTuning({
      hp: 1_000_000,
      phaseTwoHp: 3_500_000,
      damage: 100,
      damageScale: 2.0
    })
    assert.equal(rushScaled.hp, 280_000)
    assert.equal(rushScaled.phaseTwoHp, 980_000)
    assert.equal(rushScaled.damage, 150)
    assert.equal(rushScaled.damageScale, 3.0)
    assert.equal(rushScaled.fixedAttackDamageMultiplier, 1.5)

    const rushHero = heroes.find((entry) => entry.id === 'hero_01')!
    const rushPlayer = new Player({ x: 800, y: 800, hero: rushHero })
    const rushWorm = new Enemy({
      x: 500,
      y: 500,
      enemyData: AREA_TWO_BOSSES[3],
      target: rushPlayer,
      isBoss: true,
      isFinalBoss: true
    })
    rushWorm.bossRushDamageMultiplier = BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER
    const rushGrid = rushWorm.spawnTelegraphedAttack('astral_orbital_grid')!
    assert.equal(rushGrid.damage, Math.round(ASTRAL_SCOURGE_GRID_LASER_DAMAGE * 1.5))

    const rushUser = `test_boss_rush_${Date.now()}`
    const initial = getBossRushRecord(rushUser)
    assert.equal(initial.bestStage, 0)
    assert.equal(initial.clears, 0)
    assert.equal(initial.fastestClearSeconds, null)

    const afterFail = recordBossRushAttempt(rushUser, {
      stageReached: 3,
      cleared: false,
      elapsedSeconds: 112,
      score: 4200
    })
    assert.equal(afterFail.bestStage, 3)
    assert.equal(afterFail.clears, 0)
    assert.equal(afterFail.attempts, 1)
    assert.equal(afterFail.fastestClearSeconds, null)

    const afterClear = recordBossRushAttempt(rushUser, {
      stageReached: 5,
      cleared: true,
      elapsedSeconds: 245,
      score: 9800
    })
    assert.equal(afterClear.bestStage, 5)
    assert.equal(afterClear.clears, 1)
    assert.equal(afterClear.fastestClearSeconds, 245)
    assert.equal(afterClear.bestScore, 9800)

    const fasterClear = recordBossRushAttempt(rushUser, {
      stageReached: 5,
      cleared: true,
      elapsedSeconds: 198,
      score: 11200
    })
    assert.equal(fasterClear.clears, 2)
    assert.equal(fasterClear.fastestClearSeconds, 198)

    // Leaderboard filtering separates boss_rush vs campaign
    const nowIso = new Date().toISOString()
    const syntheticRuns = [
      {
        id: 'run_camp',
        player_name: 'Alpha',
        hero_used: 'hero_01',
        area_id: 'carbon_sector',
        final_score: 5000,
        wave_reached: 15,
        survival_seconds: 300,
        coins_collected: 80,
        created_at: nowIso,
        source: 'cloud' as const
      },
      {
        id: 'run_rush',
        player_name: 'Beta',
        hero_used: 'hero_08',
        area_id: BOSS_RUSH_AREA_ID,
        final_score: 7200,
        wave_reached: 5,
        survival_seconds: 220,
        coins_collected: 200,
        created_at: nowIso,
        source: 'cloud' as const
      }
    ]
    const onlyRush = mergeAndFilterScores(syntheticRuns, { areaId: 'boss_rush', timeRange: 'allTime' })
    assert.equal(onlyRush.length, 1)
    assert.equal(onlyRush[0].area_id, BOSS_RUSH_AREA_ID)

    const onlyCampaign = mergeAndFilterScores(syntheticRuns, { areaId: 'campaign', timeRange: 'allTime' })
    assert.ok(onlyCampaign.some((r) => r.id === 'run_camp'))
    assert.equal(onlyCampaign.some((r) => r.area_id === BOSS_RUSH_AREA_ID), false)
  })

  it('adds Solar Reaper (hero_08), Cryo Sentinel (hero_09), and Starforge Pyromancer (hero_10) with full passives & mastery', () => {
    const uid = `test_endgame_heroes_${Date.now()}`
    for (const heroId of ['hero_08', 'hero_09', 'hero_10'] as const) {
      const spec = getUnlockableHeroSpec(heroId)!
      assert.ok(spec, `Missing spec for ${heroId}`)
      assert.equal(isUnlockableHero(heroId), true)
      assert.equal(HERO_MASTERY_TIERS[heroId].length, 5)
      assert.equal(isHeroUnlocked(uid, heroId), false)

      const player = new Player({ hero: spec })
      assert.equal(player.maxHealth, spec.hp)
    }

    const reaperLv0 = getSolarReaperConfig(0)
    const reaperLv5 = getSolarReaperConfig(5)
    assert.ok(reaperLv5.lifestealHeal > reaperLv0.lifestealHeal)
    assert.ok(reaperLv5.meleeRadiusMultiplier > reaperLv0.meleeRadiusMultiplier)
    assert.ok(reaperLv5.harvestBurstDamage > reaperLv0.harvestBurstDamage)

    const cryoLv0 = getCryoSentinelConfig(0)
    const cryoLv5 = getCryoSentinelConfig(5)
    assert.ok(cryoLv0.damageReduction > 0 && cryoLv5.damageReduction > cryoLv0.damageReduction)
    assert.equal(getHeroDamageReduction('hero_09', 0), cryoLv0.damageReduction)
    assert.ok(cryoLv5.shatterBonusRatio > cryoLv0.shatterBonusRatio)
    assert.ok(cryoLv5.pulseInterval < cryoLv0.pulseInterval)

    const pyroLv0 = getStarforgePyromancerConfig(0)
    const pyroLv5 = getStarforgePyromancerConfig(5)
    assert.ok(pyroLv5.burnDamageRatio > pyroLv0.burnDamageRatio)
    assert.ok(pyroLv5.cinderExplosionRadius > pyroLv0.cinderExplosionRadius)
    assert.ok(pyroLv5.trailTickDamage > pyroLv0.trailTickDamage)

    const wave18Unlocks = checkAndSyncMilestoneHeroUnlocks(uid, 18)
    assert.deepEqual(
      wave18Unlocks.map((h) => h.id).sort(),
      ['hero_07', 'hero_08', 'hero_09', 'hero_10']
    )
    assert.equal(isHeroUnlocked(uid, 'hero_10'), true)
  })

  it('activates all 7 Overdrive Weapon Evolutions with valid item IDs and saves/applies Armory Presets', () => {
    assert.equal(WEAPON_EVOLUTIONS.length, 7)
    const knownUpgradeIds = new Set<string>([
      ...upgrades.map((u) => u.id),
      ...AREA_TWO_UPGRADES.map((u) => u.id),
      ...AREA_THREE_UPGRADES.map((u) => u.id),
      ...AREA_FOUR_UPGRADES.map((u) => u.id),
      ...UNIVERSAL_CRIT_UPGRADES.map((u) => u.id),
      ...SHOP_WEAPONS.map((w) => w.id),
      ...CRAFTED_WEAPONS.map((w) => w.id)
    ])

    for (const evo of WEAPON_EVOLUTIONS) {
      assert.ok(evo.groupAIds.length > 0 && evo.groupBIds.length > 0)
      for (const id of [...evo.groupAIds, ...evo.groupBIds]) {
        assert.ok(knownUpgradeIds.has(id), `Evolution ${evo.id} references unknown item ID ${id}`)
      }

      const idA = evo.groupAIds[0]
      const idB = evo.groupBIds[0]
      assert.equal(isWeaponEvolutionActive(evo, { [idA]: 4, [idB]: 4 }), false)
      assert.equal(isWeaponEvolutionActive(evo, { [idA]: 5 }), false)
      assert.equal(isWeaponEvolutionActive(evo, { [idA]: 5, [idB]: 1 }), true)
      assert.equal(isWeaponEvolutionActive(evo, { [idA]: 1, [idB]: 5 }), true)
    }

    const eclipseHintPre = getEvolutionActivationHint('upg_11', 2, { wpn_void_reaper: 3 })
    assert.ok(eclipseHintPre && eclipseHintPre.includes('Eclipse Counter-Nova'))
    const eclipseHintAwaken = getEvolutionActivationHint('upg_11', 5, { wpn_void_reaper: 2 })
    assert.equal(eclipseHintAwaken, 'Unlocks Evolution Upgrade: Eclipse Counter-Nova')
    assert.deepEqual(
      getActiveWeaponEvolutions({ upg_11: 5, wpn_void_reaper: 2 }, new Set()).map((e) => e.id),
      []
    )
    assert.deepEqual(
      getEligibleUnclaimedEvolutions({ upg_11: 5, wpn_void_reaper: 2 }, new Set()).map((e) => e.id),
      ['evo_eclipse_counter']
    )
    assert.equal(
      parseEvolutionUpgradeCardId(getEvolutionUpgradeCardId('evo_eclipse_counter')),
      'evo_eclipse_counter'
    )
    assert.deepEqual(
      getActiveWeaponEvolutions(
        { upg_11: 5, wpn_void_reaper: 2 },
        new Set(['evo_eclipse_counter'])
      ).map((e) => e.id),
      ['evo_eclipse_counter']
    )

    // Armory Presets (3 slots)
    const presetUser = `test_presets_${Date.now()}`
    creditShopCoins(presetUser, 20000)
    assert.equal(getArmoryPresets(presetUser).length, ARMORY_PRESET_SLOT_COUNT)
    assert.equal(isPresetPopulated(getArmoryPresets(presetUser)[0]), false)

    // Populate shop items and equip gear
    openSupplyCrate(presetUser, 'crate_tactical', () => 0.995) // drops mythic/top gear or any weapon
    const postCrateShop = getShopAccountState(presetUser)
    const firstWeaponId = postCrateShop.ownedIds.find((id) => id.startsWith('wpn_')) ?? null
    if (firstWeaponId) {
      equipShopWeapon(presetUser, firstWeaponId)
    }
    const firstAccId = postCrateShop.ownedIds.find((id) => id.startsWith('acc_'))
    if (firstAccId) {
      toggleEquipAccessory(presetUser, firstAccId)
    }

    const saved = saveArmoryPreset(presetUser, 0, {
      name: 'Boss Rush Setup',
      heroId: 'hero_01',
      loadoutUpgradeId: 'upg_12'
    })
    assert.equal(saved.name, 'Boss Rush Setup')
    assert.equal(saved.heroId, 'hero_01')
    assert.equal(isPresetPopulated(saved), true)

    const renamed = renameArmoryPreset(presetUser, 0, 'Vanguard Cleave')
    assert.equal(renamed.name, 'Vanguard Cleave')

    // Unequip weapon then re-apply preset to prove gear restoration
    equipShopWeapon(presetUser, null)
    const applied = applyArmoryPreset(presetUser, 0)
    assert.equal(applied.success, true)
    assert.equal(applied.appliedHeroId, 'hero_01')
    assert.equal(getShopAccountState(presetUser).equippedWeaponId, firstWeaponId)

    const afterClear = clearArmoryPreset(presetUser, 0)
    assert.equal(isPresetPopulated(afterClear[0]), false)
  })

  it('grants 1 Skill Point per 5 account levels, gates Command Upgrade Tree nodes by Skill Points & prerequisites, and refunds 100% on reset', () => {
    assert.equal(SKILL_BRANCHES.length, 3)
    assert.equal(SKILL_TREE_NODES.length, 12)
    assert.equal(LEVELS_PER_SKILL_POINT, 5)
    assert.equal(getEarnedSkillPointsForLevel(1), 0)
    assert.equal(getEarnedSkillPointsForLevel(4), 0)
    assert.equal(getEarnedSkillPointsForLevel(5), 1)
    assert.equal(getEarnedSkillPointsForLevel(9), 1)
    assert.equal(getEarnedSkillPointsForLevel(10), 2)
    assert.equal(getEarnedSkillPointsForLevel(55), 11)
    assert.equal(getNextSkillPointLevel(1), 5)
    assert.equal(getNextSkillPointLevel(5), 10)

    // Ensure no Second Wind / revive node exists anywhere in the upgrade tree
    for (const node of SKILL_TREE_NODES) {
      const combinedText = `${node.id} ${node.name} ${node.perRankDescription}`.toLowerCase()
      assert.equal(combinedText.includes('second wind'), false)
      assert.equal(combinedText.includes('revive'), false)
      assert.equal(node.rankCosts.length, node.maxRank)
      for (const cost of node.rankCosts) {
        assert.ok(cost.skillPoints >= 1)
      }
    }

    const uid = `test_skill_tree_${Date.now()}`

    // Fresh Lv. 1 account has 0 Skill Points -> cannot upgrade even Tier 1 nodes
    const noSpSummary = getSkillPointSummary(uid)
    assert.equal(noSpSummary.accountLevel, 1)
    assert.equal(noSpSummary.earnedSkillPoints, 0)
    assert.equal(noSpSummary.availableSkillPoints, 0)
    assert.equal(upgradeSkillNode(uid, 'off_power_core').success, false)

    // Reaching Level 55 awards 11 Skill Points (1 per 5 levels)
    hydratePlayerTelemetry(uid, { total_xp: 27000, level: 55 })
    const unlockedSpSummary = getSkillPointSummary(uid)
    assert.equal(unlockedSpSummary.earnedSkillPoints, 11)
    assert.equal(unlockedSpSummary.availableSkillPoints, 11)

    // Tier 2 should still fail before Tier 1 hits required rank
    const lockedAttempt = upgradeSkillNode(uid, 'off_overclock')
    assert.equal(lockedAttempt.success, false)
    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 11)
    assert.equal(areSkillPrerequisitesMet(SKILL_TREE_NODES[1], getSkillTreeState(uid).ranks), false)

    // Spend 11 Skill Points across Core Offense + Salvage Logistics
    assert.equal(upgradeSkillNode(uid, 'off_power_core').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_power_core').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_overclock').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_overclock').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_precision').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_precision').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_boss_breaker').success, true)
    assert.equal(upgradeSkillNode(uid, 'eco_xp_routing').success, true)
    assert.equal(upgradeSkillNode(uid, 'eco_xp_routing').success, true)
    assert.equal(upgradeSkillNode(uid, 'eco_reroll_protocol').success, true)
    assert.equal(upgradeSkillNode(uid, 'eco_banish_protocol').success, true)

    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 0)
    assert.equal(upgradeSkillNode(uid, 'def_hull_plating').success, false)

    // Halved & rounded-down whole-number bonus check
    const bonuses = getSkillTreeBonuses(uid)
    assert.ok(Math.abs(bonuses.damageMultiplierBonus - 0.02) < 1e-6)
    assert.ok(Math.abs(bonuses.fireRateMultiplierBonus - 0.02) < 1e-6)
    assert.ok(Math.abs(bonuses.critChanceBonus - 0.02) < 1e-6)
    assert.ok(Math.abs(bonuses.critDamageBonus - 0.04) < 1e-6)
    assert.ok(Math.abs(bonuses.bossDamageMultiplierBonus - 0.03) < 1e-6)
    assert.ok(Math.abs(bonuses.xpMultiplierBonus - 0.04) < 1e-6)
    assert.equal(bonuses.rerollCharges, 1)
    assert.equal(bonuses.banishCharges, 1)

    const spentBeforeReset = computeSpentSkillTreeResources(getSkillTreeState(uid).ranks)
    assert.equal(spentBeforeReset.skillPoints, 11)
    assert.equal(spentBeforeReset.totalRanks, 11)

    // Full reset refunds 100% of spent Skill Points
    const resetRes = resetSkillTree(uid)
    assert.equal(resetRes.success, true)
    assert.equal(resetRes.refundedSkillPoints, 11)
    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 11)

    const clearedBonuses = computeSkillTreeBonuses(getSkillTreeState(uid).ranks)
    assert.equal(clearedBonuses.damageMultiplierBonus, 0)
    assert.equal(clearedBonuses.rerollCharges, 0)
    assert.equal(clearedBonuses.banishCharges, 0)
  })

  it('reworks Malakor: tames the Rift Claw swipe and adds Oblivion Cross, Chronovapour Singularity, and Meteor Call', () => {
    const player = new Player({ x: 900, y: 900, hero: heroes[0] })
    const core = new Enemy({
      x: 900,
      y: 600,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    unsealTwinHandCore(core)

    core.twinHandBoss!.attackIndex = 9
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const oblivionCross = core.telegraphs.find((t) => t.warningLabel === 'OBLIVION CROSS')
    assert.ok(oblivionCross && oblivionCross.kind === 'rotating_cross_lasers')
    assert.ok((oblivionCross!.beamSegments?.length ?? 0) === 4)

    core.twinHandBoss!.attackIndex = 10
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const chronovapour = core.telegraphs.find(
      (t) => t.warningLabel === 'CHRONOVAPOUR SINGULARITY'
    )
    assert.ok(chronovapour && chronovapour.kind === 'singularity_grid')
    assert.ok((chronovapour!.gridRects?.length ?? 0) === 4)

    core.twinHandBoss!.attackIndex = 11
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const meteorCall = core.telegraphs.find((t) => t.warningLabel === 'OBLIVION METEOR CALL')
    assert.ok(meteorCall && meteorCall.kind === 'void_meteor_salvo')
    assert.ok((meteorCall!.subTargets?.length ?? 0) === 7)

    const leftHand = new Enemy({
      x: 480,
      y: 925,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: player,
      isBoss: true
    })
    const rightHand = new Enemy({
      x: 1320,
      y: 925,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: player,
      isBoss: true
    })
    leftHand.twinHandBoss!.leftHandEnemy = leftHand
    leftHand.twinHandBoss!.rightHandEnemy = rightHand
    rightHand.twinHandBoss!.leftHandEnemy = leftHand
    rightHand.twinHandBoss!.rightHandEnemy = rightHand

    leftHand.twinHandBoss!.attackIndex = 6
    leftHand.twinHandBoss!.attackTimer = 0
    leftHand.update(0.05, player)
    const flail = leftHand.telegraphs.find((t) => t.warningLabel === 'GRAVITY FLAIL SWEEP')
    assert.ok(flail && (flail.trackingBlasts?.length ?? 0) === 4)

    rightHand.twinHandBoss!.attackIndex = 6
    rightHand.twinHandBoss!.attackTimer = 0
    rightHand.update(0.05, player)
    assert.ok(
      rightHand.projectiles.some((proj) => proj.curveTurnRate),
      'Cursed Mirror Fan fires curved rift bolts'
    )

    rightHand.twinHandBoss!.attackIndex = 0
    rightHand.twinHandBoss!.attackTimer = 0
    rightHand.update(0.05, player)
    const clawSlash = rightHand.telegraphs.find((t) => t.warningLabel === 'RIFT CLAW SLASH')
    assert.ok(clawSlash, 'Rift Claw still uses its claw slash')
    assert.equal(clawSlash!.activeDuration, 0.2)
    const line = clawSlash!.gridLines?.[0]
    assert.ok(line)
    const reach = Math.hypot(line.x2 - line.x1, line.y2 - line.y1)
    assert.equal(clawSlash!.chargeDuration, 0.78)
    assert.ok(reach <= 540, `Claw swipe reach should be tamed, got ${reach}`)

    assert.equal(TWIN_HAND_BOSS_STATS.coreBaseHp, 34_500_000)
    assert.equal(TWIN_HAND_BOSS_STATS.handBaseHp, 5_250_000)

    core.twinHandBoss!.attackIndex = 1
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const mouthLaser = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN MOUTH LASER')
    assert.ok(mouthLaser && mouthLaser.kind === 'pursuit_beam')
    assert.equal(mouthLaser!.radius, 80)
    assert.equal(mouthLaser!.activeDuration, 5.4)

    const synergyCore = new Enemy({
      x: 900,
      y: 500,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    const synergyLeft = new Enemy({
      x: 480,
      y: 525,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: player,
      isBoss: true
    })
    const synergyRight = new Enemy({
      x: 1320,
      y: 525,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: player,
      isBoss: true
    })
    linkTwinHandEncounter(synergyCore, synergyLeft, synergyRight)
    synergyCore.twinHandBoss!.synergyTimer = 0
    synergyCore.update(0.05, player)
    assert.ok(
      synergyCore.twinHandBoss!.tellTimer > 0,
      'Synergy arms a visible tell before committing'
    )
    synergyCore.update(0.6, player)
    assert.ok(
      synergyCore.telegraphs.some((t) => t.warningLabel === 'OBSIDIAN SHACKLE BEAM'),
      'First synergy stays the Obsidian Shackle Beam'
    )
    synergyCore.twinHandBoss!.synergyTimer = 0
    synergyCore.update(0.05, player)
    synergyCore.update(0.6, player)
    const crossfire = synergyCore.telegraphs.find(
      (t) => t.warningLabel === 'TWIN SOVEREIGN CROSSFIRE'
    )
    assert.ok(crossfire && (crossfire.gridLines?.length ?? 0) === 2)
    assert.ok(synergyCore.projectiles.length >= 4, 'Crossfire follows up with homing skulls')
  })

  it('opens the Malakor fight with a Sovereign arrival entrance that locks attacks until the shockwave lands', () => {
    const player = new Player({ x: 900, y: 900, hero: heroes[0] })
    const core = new Enemy({
      x: 900,
      y: 600,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    const leftHand = new Enemy({
      x: 480,
      y: 925,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: player,
      isBoss: true
    })
    const rightHand = new Enemy({
      x: 1320,
      y: 925,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: player,
      isBoss: true
    })
    linkTwinHandEncounter(core, leftHand, rightHand)
    core.twinHandBoss!.spawnEntrance = { elapsed: 0, duration: 2.4 }

    core.update(0.1, player)
    leftHand.update(0.1, player)
    rightHand.update(0.1, player)
    assert.equal(core.isSpawning, true, 'Core holds its entrance before fighting')
    assert.equal(leftHand.isSpawning, true, 'Hands stay locked during the entrance')
    assert.equal(core.telegraphs.length, 0, 'No attacks telegraph during the entrance')
    assert.equal(core.twinHandBoss!.tellTimer, 0, 'No tell runs during the entrance')

    core.update(2.4, player)
    assert.equal(core.isSpawning, false, 'Entrance releases the boss')
    const arrival = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN ARRIVAL')
    assert.ok(
      arrival && arrival.kind === 'orbital_slam',
      'Entrance ends in a Sovereign Arrival shockwave'
    )

    core.twinHandBoss!.synergyTimer = 0
    core.update(0.05, player)
    assert.ok(core.twinHandBoss!.tellTimer > 0, 'Synergy arms a tell right after the entrance')
    assert.equal(
      core.telegraphs.some((t) => t.warningLabel === 'OBSIDIAN SHACKLE BEAM'),
      false,
      'The shackle beam waits for the tell to finish'
    )
    core.update(0.6, player)
    assert.ok(
      core.telegraphs.some((t) => t.warningLabel === 'OBSIDIAN SHACKLE BEAM'),
      'The shackle beam fires after the tell'
    )
  })

  it('arms Malakor with the Unseal opener, Temporal Rifts, Tethered Singularity, Phantom Core Split, and the Oblivion Requiem finale', () => {
    const player = new Player({ x: 900, y: 900, hero: heroes[0] })
    const core = new Enemy({
      x: 900,
      y: 600,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true
    })

    unsealTwinHandCore(core)
    const crossfire = core.telegraphs.find((t) => t.warningLabel === 'ASCENSION CROSSFIRE')
    assert.ok(crossfire && crossfire.kind === 'cosmic_laser_walls', 'Unseal fires the Ascension Crossfire opener')
    assert.ok((crossfire!.gridLines?.length ?? 0) === 2, 'Ascension Crossfire scissored two rays')
    assert.ok(core.telegraphs.some((t) => t.warningLabel === 'ASCENSION SKULL RING'))
    assert.ok(core.projectiles.some((p) => p.homingTurnRate), 'Opener follows up with homing skulls')
    assert.ok(core.twinHandBoss!.attackTimer >= 3, 'Opener grants a fair breather before the rotation resumes')

    core.twinHandBoss!.attackIndex = 12
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const rifts = core.telegraphs.find((t) => t.warningLabel === 'CHRONOVAPOUR TEMPORAL RIFTS')
    assert.ok(rifts && rifts.kind === 'void_meteor_salvo', 'Rotation pattern 12 summons Temporal Rifts')
    assert.ok((rifts!.subTargets?.length ?? 0) === 3, 'Three rift zones frame the player')
    assert.ok(rifts!.activeDuration >= 4, 'Rifts linger as persistent hazard zones')

    core.twinHandBoss!.attackIndex = 13
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const tether = core.telegraphs.find((t) => t.warningLabel === 'TETHERED SINGULARITY')
    assert.ok(tether && tether.kind === 'cosmic_laser_walls', 'Rotation pattern 13 chains the Tethered Singularity')
    assert.ok((tether!.gridLines?.length ?? 0) === 3, 'Tether draws a chain line with two node caps')
    const tetherEndBefore = tether!.gridLines![0].x2
    let tetherGuard = 0
    while (!tether!.hasTriggered && tetherGuard < 60) {
      core.update(0.05, player)
      tetherGuard += 1
    }
    core.update(0.05, player)
    assert.notEqual(tether!.gridLines![0].x2, tetherEndBefore, 'Live tether spins around its midpoint')

    core.twinHandBoss!.attackIndex = 14
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const decoys = core.telegraphs.filter((t) => t.warningLabel === 'PHANTOM CORE DECOY')
    assert.ok(decoys.length === 2, 'Phantom Core Split flanks the player with two decoy cores')
    let splitGuard = 0
    while (core.twinHandBoss!.dashMove && splitGuard < 60) {
      core.update(0.05, player)
      splitGuard += 1
    }
    assert.equal(core.twinHandBoss!.dashMove, null, 'Real core completes its split-dodge dash')

    core.health = Math.floor(core.maxHealth * 0.1)
    core.update(0.05, player)
    assert.ok(core.twinHandBoss!.tellTimer > 0, 'Requiem arms a visible tell before it fires')
    core.update(0.75, player)
    assert.equal(core.twinHandBoss!.requiemFired, true, 'Requiem fires once below 12% HP')
    assert.equal(core.bossTitle, 'MALAKOR — OBLIVION REQUIEM')
    const requiemCross = core.telegraphs.find((t) => t.warningLabel === 'OBLIVION REQUIEM')
    assert.ok(requiemCross && requiemCross.kind === 'rotating_cross_lasers')
    assert.ok(core.telegraphs.some((t) => t.warningLabel === 'REQUIEM METEOR CALL'))
    assert.ok(core.telegraphs.some((t) => t.warningLabel === 'REQUIEM SKULL BARRAGE'))
    assert.ok(core.twinHandBoss!.attackTimer >= 10, 'Requiem ends in a long guaranteed safe window')
    assert.ok(core.twinHandBoss!.requiemHoldTimer > 0, 'Core holds its final stand during the Requiem')

    core.update(0.05, player)
    assert.equal(
      core.telegraphs.filter((t) => t.warningLabel === 'OBLIVION REQUIEM').length,
      1,
      'Requiem never fires twice'
    )
  })

  it('keeps Malakor (Twin-Hand Boss) dev-only, protects the sealed core until both hands fall, and unseals into multi-phase combat', () => {
    const devEntry = getDevSpawnableEnemyById(TWIN_HAND_BOSS_ID)!
    assert.ok(devEntry)
    assert.equal(devEntry.isSecretDevOnly, true)
    assert.equal(devEntry.isBoss, true)
    assert.equal(devEntry.group, 'Secret Boss')

    assert.equal(isSecretDevOnlyBossId(TWIN_HAND_BOSS_ID), true)
    assert.equal(isSecretDevOnlyBossId(TWIN_HAND_LEFT_ID), true)
    assert.equal(isSecretDevOnlyBossId(TWIN_HAND_RIGHT_ID), true)
    assert.equal(getDevSpawnableEnemyById(TWIN_HAND_LEFT_ID), undefined)
    assert.equal(getDevSpawnableEnemyById(TWIN_HAND_RIGHT_ID), undefined)

    // Excluded from normal waves, drops, and seed data
    for (const id of [TWIN_HAND_BOSS_ID, TWIN_HAND_LEFT_ID, TWIN_HAND_RIGHT_ID]) {
      assert.equal(getBossDropSetId(id), null)
      assert.equal(enemies.some((e) => e.id === id), false)
    }
    for (const area of GAME_AREAS) {
      assert.ok(getAreaEnemies(area.id).every((e) => e.id !== TWIN_HAND_BOSS_ID))
      for (let wave = 1; wave <= 25; wave++) {
        assert.notEqual(getAreaBossTemplateForWave(area.id, wave).id, TWIN_HAND_BOSS_ID)
      }
    }

    assert.equal(
      dispatchDevAction('unauthorized@example.com', { type: 'spawn_enemy', enemyId: TWIN_HAND_BOSS_ID }).success,
      false
    )
    assert.equal(TWIN_HAND_AWAKENING_CUTSCENE_THEME.kind, 'twin_hand_awakening')
    assert.equal(TWIN_HAND_AWAKENING_CUTSCENE_THEME.speaker, 'MALAKOR')

    const player = new Player({ x: 600, y: 600, hero: heroes[0] })
    const core = new Enemy({
      x: 600,
      y: 360,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true
    })
    const leftHand = new Enemy({
      x: 420,
      y: 440,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: player,
      isBoss: true
    })
    const rightHand = new Enemy({
      x: 780,
      y: 440,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: player,
      isBoss: true
    })
    linkTwinHandEncounter(core, leftHand, rightHand)

    // Phase 1: Core is sealed and untargetable; hands are targetable and knockback-immune
    assert.equal(core.twinHandBoss?.stage, 'sealed_hands')
    assert.equal(core.twinHandBoss?.handsRemaining, 2)
    assert.equal(core.bossTitle, 'MALAKOR (SEALED)')
    assert.equal(core.isUntargetableSeal, true)
    assert.equal(core.isKnockbackImmune, true)
    assert.equal(leftHand.isUntargetableSeal, false)
    assert.equal(rightHand.isUntargetableSeal, false)
    assert.equal(leftHand.isKnockbackImmune, true)
    assert.equal(TWIN_HAND_BOSS_STATS.coreBaseDamage, 34)
    assert.equal(TWIN_HAND_BOSS_STATS.handBaseDamage, 24)
    assert.equal(core.damage, TWIN_HAND_BOSS_STATS.coreBaseDamage)
    assert.equal(leftHand.damage, TWIN_HAND_BOSS_STATS.handBaseDamage)

    // Phase 1 new attack: Sovereign Dive Slam — hands hover over captured spots, slam down, and burst a shockwave
    leftHand.twinHandBoss!.attackIndex = 3
    leftHand.twinHandBoss!.attackTimer = 0
    leftHand.update(0.05, player)
    assert.equal(leftHand.twinHandBoss?.diveSeq?.phase, 'hover')
    assert.ok(
      leftHand.telegraphs.some((t) => t.warningLabel === 'SOVEREIGN DIVE SLAM'),
      'Dive slam telegraphs the slam zones above the player'
    )
    let diveGuard = 0
    while (!leftHand.twinHandBoss!.dashMove && diveGuard < 60) {
      leftHand.update(0.05, player)
      diveGuard += 1
    }
    assert.ok(leftHand.twinHandBoss!.dashMove, 'Hand dives down toward its captured slam point')
    diveGuard = 0
    while (leftHand.twinHandBoss!.dashMove && diveGuard < 20) {
      leftHand.update(0.05, player)
      diveGuard += 1
    }
    assert.ok(
      leftHand.telegraphs.some((t) => t.warningLabel === 'DIVE SLAM SHOCKWAVE'),
      'Landing a dive slam spawns a circular shockwave'
    )
    diveGuard = 0
    while (leftHand.twinHandBoss!.diveSeq && diveGuard < 200) {
      leftHand.update(0.05, player)
      diveGuard += 1
    }
    assert.equal(leftHand.twinHandBoss?.diveSeq, null, 'Dive slam sequence ends after the final shockwave')

    const initialCoreHp = core.health
    assert.equal(core.takeDamage(5000), false)
    assert.equal(core.health, initialCoreHp)
    core.applyBurn(50, 3)
    assert.equal(core.burnTimer, 0)

    // Hands update and generate their distinct attacks while Core remains sealed
    leftHand.twinHandBoss!.attackTimer = 0
    rightHand.twinHandBoss!.attackTimer = 0
    core.twinHandBoss!.synergyTimer = 0
    core.update(0.05, player)
    leftHand.update(0.05, player)
    rightHand.update(0.05, player)
    assert.ok(leftHand.telegraphs.length > 0, 'Bastion Fist starts with a ground slam telegraph')
    assert.ok(rightHand.telegraphs.length > 0, 'Rift Claw starts with a slash telegraph')
    assert.ok(
      core.telegraphs.some((t) => t.warningLabel === 'OBSIDIAN SHACKLE BEAM'),
      'Sealed core fires Obsidian Shackle Beam between both living hands'
    )

    // Verify 3rd gauntlet attack moves (Earthshatter Aftershock & Scissor Rift X-Cut)
    leftHand.twinHandBoss!.attackIndex = 2
    leftHand.twinHandBoss!.attackTimer = 0
    leftHand.update(0.05, player)
    assert.ok(
      leftHand.telegraphs.some((t) => t.warningLabel === 'EARTHSHATTER AFTERSHOCK'),
      'Bastion Fist unleashes Earthshatter Aftershock on 3rd cycle'
    )

    rightHand.twinHandBoss!.attackIndex = 2
    rightHand.twinHandBoss!.attackTimer = 0
    rightHand.update(0.05, player)
    const xCut = rightHand.telegraphs.find((t) => t.warningLabel === 'SCISSOR RIFT X-CUT')
    assert.ok(xCut && (xCut.gridLines?.length ?? 0) === 2, 'Rift Claw unleashes 2-line Scissor Rift X-Cut')

    rightHand.twinHandBoss!.attackIndex = 4
    rightHand.twinHandBoss!.attackTimer = 0
    rightHand.update(0.05, player)
    assert.ok(
      rightHand.projectiles.some((proj) => proj.malakorSkull && proj.homingTurnRate),
      'Rift Claw releases homing cursed skulls'
    )

    // Defeating first hand keeps Core sealed, emits Seal Fracture Pulse, and sends surviving hand into solo fury
    leftHand.takeDamage(1e9)
    assert.equal(leftHand.isAlive, false)
    const firstBreak = notifyTwinHandDefeated(core, leftHand)
    assert.equal(firstBreak.handsRemaining, 1)
    assert.equal(firstBreak.triggerCutscene, false)
    assert.equal(firstBreak.defeatedSide, 'left')
    assert.equal(core.twinHandBoss?.stage, 'sealed_hands')
    assert.equal(core.twinHandBoss?.sealFractureLevel, 1)
    assert.equal(core.isUntargetableSeal, true)
    assert.ok(
      core.telegraphs.some((t) => t.warningLabel === 'SEAL FRACTURE PULSE'),
      'Breaking first hand triggers Seal Fracture Pulse around Core'
    )

    rightHand.update(0.05, player)
    assert.equal(rightHand.isEnraged, true, 'surviving hand enters solo fury when partner falls')

    // Defeating second hand triggers Awakening Cutscene while keeping Core protected until cutscene completes
    rightHand.takeDamage(1e9)
    assert.equal(rightHand.isAlive, false)
    const secondBreak = notifyTwinHandDefeated(core, rightHand)
    assert.equal(secondBreak.handsRemaining, 0)
    assert.equal(secondBreak.triggerCutscene, true)
    assert.equal(secondBreak.defeatedSide, 'right')
    assert.equal(core.twinHandBoss?.stage, 'awakening_cutscene')
    assert.equal(core.twinHandBoss?.sealFractureLevel, 2)
    assert.equal(core.isUntargetableSeal, true)
    assert.equal(core.takeDamage(5000), false)

    // Final scream fires near the end of the awakening cutscene, right before Phase 2
    let screamGuard = 0
    while (!core.twinHandBoss!.screamTriggered && screamGuard < 200) {
      core.update(0.05, player)
      screamGuard += 1
    }
    assert.equal(core.twinHandBoss?.screamTriggered, true)
    assert.equal(core.bossTitle, 'MALAKOR — SOVEREIGN SCREAM')
    assert.ok(
      core.telegraphs.some((t) => t.warningLabel === 'SOVEREIGN SCREAM'),
      'Sovereign scream emits sonic shockwave rings before the unseal'
    )

    // Awakening Cutscene finishes -> Unsealed Core enters Phase 2 & Phase 3 below 50% HP
    unsealTwinHandCore(core)
    assert.equal(core.twinHandBoss?.stage, 'unsealed_core')
    assert.equal(core.isUntargetableSeal, false)
    assert.equal(core.bossPhase, 2)
    assert.equal(core.bossTitle, 'MALAKOR, THE UNSEALED')

    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    assert.ok(core.telegraphs.length > 0 || core.projectiles.length > 0)

    core.twinHandBoss!.attackIndex = 3
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const lattice = core.telegraphs.find((t) => t.warningLabel === 'SHACKLE PRISON LATTICE')
    assert.ok(lattice && (lattice.gridLines?.length ?? 0) === 4, 'Unsealed Sovereign uses 4-wall Shackle Prison Lattice')

    core.twinHandBoss!.attackIndex = 4
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const spiral = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN SKULL SPIRAL')
    assert.ok(spiral && (spiral.trackingBlasts?.length ?? 0) === 5, 'Unsealed Sovereign channels a 5-burst Sovereign Skull Spiral')

    core.twinHandBoss!.attackIndex = 6
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const handSweep = core.telegraphs.find((t) => t.warningLabel === 'PHANTOM HAND SWEEP')
    assert.ok(handSweep && (handSweep.trackingBlasts?.length ?? 0) === 7, 'Unsealed Sovereign spins a 7-slam Phantom Hand Sweep')

    core.twinHandBoss!.attackIndex = 5
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const headThrowTelegraph = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN HEAD THROW')
    assert.ok(headThrowTelegraph, 'Unsealed Sovereign telegraphs a spinning head throw')
    let throwGuard = 0
    while (!core.twinHandBoss!.dashMove && throwGuard < 60) {
      core.update(0.05, player)
      throwGuard += 1
    }
    assert.ok(core.twinHandBoss!.headThrow, 'Head throw rockets the skull across the arena')
    throwGuard = 0
    while (core.twinHandBoss!.dashMove && throwGuard < 60) {
      core.update(0.05, player)
      throwGuard += 1
    }
    assert.equal(core.twinHandBoss?.headThrow, null, 'Head throw returns the skull to its orbit')

    const beforeUnsealedHit = core.health
    core.takeDamage(2000)
    assert.ok(core.health < beforeUnsealedHit)

    core.health = Math.floor(core.maxHealth * 0.45)
    core.update(0.05, player)
    assert.equal(core.twinHandBoss?.stage, 'enraged_core')
    assert.equal(core.bossPhase, 3)
    assert.equal(core.isEnraged, true)

    core.twinHandBoss!.attackIndex = 1
    core.twinHandBoss!.attackTimer = 0
    core.update(0.05, player)
    const mouthLaser = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN MOUTH LASER')
    assert.ok(mouthLaser && mouthLaser.kind === 'pursuit_beam', 'Enraged Sovereign channels the mouth laser')
    assert.equal(mouthLaser!.maxTurnRate, 2.9)
    assert.equal(mouthLaser!.radius, 38)

    // Mouth laser anchors the core at the arena center while charging, then hunts the player
    const arenaMid = 2200 / 2
    let laserGuard = 0
    while (!mouthLaser!.hasTriggered && laserGuard < 120) {
      core.update(0.05, player)
      laserGuard += 1
    }
    assert.equal(mouthLaser!.hasTriggered, true)
    for (let frame = 0; frame < 30; frame++) core.update(0.05, player)
    assert.ok(Math.hypot(core.getCenter().x - arenaMid, core.getCenter().y - arenaMid) < 60, 'Core holds the arena center while the mouth laser fires')
    const laserAngleBefore = mouthLaser!.angle!
    player.x += 240
    player.y += 160
    for (let frame = 0; frame < 10; frame++) core.update(0.05, player)
    assert.notEqual(mouthLaser!.angle, laserAngleBefore, 'Fired mouth laser rotates to hunt the player')

    assert.ok(BOSS_ENCOUNTER_SOUND_TYPES.includes('archon_shriek'), 'archon_shriek SFX profile is registered')

    // Verify hands surround the encounter anchor wide apart without tightly locking onto player movements
    const spreadPlayer = new Player({ x: 1100, y: 1100, hero: heroes[0] })
    const spreadCore = new Enemy({
      x: 1100 - 54,
      y: 1100 - 295 - 54,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: spreadPlayer,
      isBoss: true,
      isFinalBoss: true
    })
    const spreadLeft = new Enemy({
      x: 1100 - 420 - 33,
      y: 1100 + 25 - 33,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: spreadPlayer,
      isBoss: true
    })
    const spreadRight = new Enemy({
      x: 1100 + 420 - 33,
      y: 1100 + 25 - 33,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: spreadPlayer,
      isBoss: true
    })
    linkTwinHandEncounter(spreadCore, spreadLeft, spreadRight)
    spreadPlayer.x += 180
    spreadPlayer.y += 90
    for (let step = 0; step < 20; step++) {
      spreadCore.update(0.05, spreadPlayer)
      spreadLeft.update(0.05, spreadPlayer)
      spreadRight.update(0.05, spreadPlayer)
    }
    const spreadSpan = Math.abs(spreadRight.getCenter().x - spreadLeft.getCenter().x)
    assert.ok(
      spreadSpan >= 740,
      `Expected Twin-Hand gauntlets to hold wide surrounding positions (>= 740px apart), got ${spreadSpan}`
    )
    assert.ok(
      Math.abs((spreadCore.twinHandBoss?.anchorX ?? 0) - 1100) < 45,
      'Encounter anchor stays steady around the arena zone instead of locking onto player micro-moves'
    )

    // Render smoke test across entities (sealed, awakening head-lowering shriek, and unsealed) ensures all coordinates are finite
    const camera = new Camera({ width: 500, height: 500 })
    let drawCalls = 0
    const props: Record<string | symbol, unknown> = { globalAlpha: 1 }
    const ctx = new Proxy(props, {
      get: (target, key) =>
        key in target
          ? target[key]
          : key === 'measureText'
            ? () => ({ width: 64 })
            : (...args: unknown[]) => {
                for (const arg of args) {
                  if (typeof arg === 'number') assert.ok(Number.isFinite(arg))
                }
                drawCalls++
                if (key === 'createRadialGradient') {
                  return { addColorStop: () => {} }
                }
                return undefined
              },
      set: (target, key, value) => {
        if (typeof value === 'number') assert.ok(Number.isFinite(value))
        target[key] = value
        return true
      }
    }) as unknown as CanvasRenderingContext2D

    spreadCore.twinHandBoss!.stage = 'awakening_cutscene'
    spreadCore.twinHandBoss!.awakeningTimer = 2.8
    spreadCore.draw(ctx, camera)
    const shriekDrawCalls = drawCalls
    assert.ok(shriekDrawCalls > 20, 'awakening head-lowering shriek cutscene draws complex shapes')

    spreadCore.twinHandBoss!.stage = 'unsealed_core'
    spreadCore.draw(ctx, camera)
    assert.ok(drawCalls > shriekDrawCalls + 15, 'unsealed active Sovereign uses the detailed skull model')

    core.draw(ctx, camera)
    core.drawTelegraphs(ctx, camera)
    assert.ok(drawCalls > shriekDrawCalls)

    const shake = computeBossCutsceneShake({
      elapsed: 1.2,
      duration: TWIN_HAND_AWAKENING_CUTSCENE_THEME.durationSeconds
    })
    assert.ok(Number.isFinite(shake.offsetX) && Number.isFinite(shake.offsetY))
    const camFrame = computeDevourerCutsceneCameraFrame({
      elapsed: 1.2,
      duration: TWIN_HAND_AWAKENING_CUTSCENE_THEME.durationSeconds,
      playerCenter: { x: 600, y: 600 },
      bossFocus: { x: 600, y: 360 }
    })
    assert.ok(camFrame.zoom > 1)
  })

  it('expands the radial constellation infinitely with non-overlapping clusters, stacking stats, and full refunds', () => {
    assert.equal(INFINITE_CONSTELLATION_SECTORS.length, 6)

    // Rings 4..8 should yield 12 core + 5 * 6 * 4 = 132 nodes with finite, well-spaced coordinates
    const graph8 = buildConstellationGraph(8)
    assert.equal(graph8.length, 12 + 5 * 6 * 4)
    for (const item of graph8) {
      assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y))
      assert.ok(item.node.perRankDescription.trim().length > 5)
      const rank1Text = item.node.formatBonusAtRank(1).trim()
      const maxRankText = item.node.formatBonusAtRank(item.node.maxRank).trim()
      assert.ok(rank1Text.length > 0 && maxRankText.length > 0)
      assert.equal(/\d+\.\d+/.test(item.node.perRankDescription), false)
      assert.equal(/\d+\.\d+/.test(rank1Text), false)
      assert.equal(/\d+\.\d+/.test(maxRankText), false)
      if (item.node.maxRank > 1) {
        assert.notEqual(rank1Text, maxRankText)
      }
      const text = `${item.node.id} ${item.node.name} ${item.node.perRankDescription}`.toLowerCase()
      assert.equal(text.includes('second wind'), false)
      assert.equal(text.includes('revive'), false)
    }

    // Even at Ring 20, adjacent nodes remain separated (no radial crowding/overlap)
    const graph20 = buildConstellationGraph(20)
    assert.equal(graph20.length, 12 + 17 * 6 * 4)
    const r20Left = graph20.find((n) => n.node.id === 'inf_0_r20_1')!
    const r20Right = graph20.find((n) => n.node.id === 'inf_0_r20_2')!
    assert.ok(Math.hypot(r20Left.x - r20Right.x, r20Left.y - r20Right.y) > 70)

    assert.deepEqual(parseInfiniteNodeId('inf_3_r14_2'), { sectorIndex: 3, ring: 14, slot: 2 })
    assert.equal(parseInfiniteNodeId('inf_9_r4_0'), null)
    assert.ok(resolveSkillTreeNode('inf_5_r12_3'))

    const uid = `test_infinite_tree_${Date.now()}`
    hydratePlayerTelemetry(uid, { total_xp: 22000, level: 45 })
    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 9)

    // Ring 4 of Assault Sector requires off_overclock Lv.2 first
    assert.equal(upgradeSkillNode(uid, 'inf_0_r4_0').success, false)
    assert.equal(upgradeSkillNode(uid, 'off_power_core').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_power_core').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_overclock').success, true)
    assert.equal(upgradeSkillNode(uid, 'off_overclock').success, true)

    // Advance straight through Ring 4 cluster -> Keystone -> Ring 5 (5 more Skill Points = 9 total)
    assert.equal(upgradeSkillNode(uid, 'inf_0_r4_0').success, true)
    assert.equal(upgradeSkillNode(uid, 'inf_0_r4_1').success, true)
    assert.equal(upgradeSkillNode(uid, 'inf_0_r4_2').success, true)
    assert.equal(upgradeSkillNode(uid, 'inf_0_r4_3').success, true)
    assert.equal(upgradeSkillNode(uid, 'inf_0_r5_0').success, true)

    assert.equal(getHighestInvestedRing(getSkillTreeState(uid).ranks), 5)
    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 0)

    const bonuses = getSkillTreeBonuses(uid)
    // Core off_power_core Lv.2 (+2%) + inf_0_r4_0 (+1%) + inf_0_r4_2 (+1%) + inf_0_r4_3 (+1%) + inf_0_r5_0 (+1%) = +6%
    assert.ok(Math.abs(bonuses.damageMultiplierBonus - 0.06) < 1e-6)
    // inf_0_r4_1 (+1% boss) + inf_0_r4_3 (+1% boss) = +2%
    assert.ok(Math.abs(bonuses.bossDamageMultiplierBonus - 0.02) < 1e-6)

    const reset = resetSkillTree(uid)
    assert.equal(reset.success, true)
    assert.equal(reset.refundedSkillPoints, 9)
    assert.equal(getSkillPointSummary(uid).availableSkillPoints, 9)
    assert.equal(getSkillTreeBonuses(uid).damageMultiplierBonus, 0)
  })

  it('supports synthesized Web Audio SFX profiles for UI clicks, upgrades, and weapon-matched combat triggers', async () => {
    const audio = new AudioService()
    await audio.initialize()
    const types = audio.getSoundTypes()
    for (const required of [
      'click',
      'select',
      'upgrade',
      'levelup',
      'powerup',
      'shoot',
      'sword_slash',
      'scythe_cleave',
      'pistol_shot',
      'shotgun_blast',
      'railgun_shot',
      'laser_beam',
      'hammer_slam',
      'blade_throw',
      'lightning_zap',
      'ice_shatter',
      'fire_whoosh',
      'rocket_launch',
      'void_vortex',
      'siphon_drain',
      'orbital_strike',
      'hit',
      'crit',
      'player_hit',
      'dash',
      'explosion',
      'coin',
      'wave',
      'boss_warning',
      'gameover',
      'error'
    ] as const) {
      assert.ok(types.includes(required), `missing Web Audio SFX type ${required}`)
      assert.doesNotThrow(() => audio.playSound(required))
    }

    assert.equal(getWeaponSoundType('wpn_muramasa'), 'sword_slash')
    assert.equal(getWeaponSoundType('upg_12'), 'sword_slash')
    assert.equal(getWeaponSoundType('wpn_void_reaper'), 'scythe_cleave')
    assert.equal(getWeaponSoundType('wpn_crafted_solar_void_reaper'), 'scythe_cleave')
    assert.equal(getWeaponSoundType('wpn_rusty_pistol'), 'pistol_shot')
    assert.equal(getWeaponSoundType('upg_16'), 'shotgun_blast')
    assert.equal(getWeaponSoundType('wpn_phantom_sniper'), 'railgun_shot')
    assert.equal(getWeaponSoundType('wpn_plasma_lance'), 'laser_beam')
    assert.equal(getWeaponSoundType('wpn_nova_hammer'), 'hammer_slam')
    assert.equal(getWeaponSoundType('wpn_storm_glaive'), 'blade_throw')
    assert.equal(getWeaponSoundType('wpn_misfire_coil'), 'lightning_zap')
    assert.equal(getWeaponSoundType('wpn_permafrost_spire'), 'ice_shatter')
    assert.equal(getWeaponSoundType('upg_10'), 'fire_whoosh')
    assert.equal(getWeaponSoundType('wpn_bent_launcher'), 'rocket_launch')
    assert.equal(getWeaponSoundType('upg_17'), 'void_vortex')
    assert.equal(getWeaponSoundType('upg_19'), 'siphon_drain')
    assert.equal(getWeaponSoundType('upg_07'), 'orbital_strike')

    assert.doesNotThrow(() => audio.unlock())
    audio.destroy()
  })

  it('upgrades Mythic Murasama stats, crit profile, Crimson Rend scaling, cracked lightning slash VFX, and boss combat fairness', () => {
    const muramasa = getShopWeaponById('wpn_muramasa')!
    assert.ok(muramasa.damage >= 180)
    assert.ok(muramasa.cooldown_s <= 0.6)
    const crit = getWeaponCritProfile('wpn_muramasa')
    assert.ok(crit.critChanceBonus >= 0.28)
    assert.ok(crit.critDamageBonus >= 0.65)

    const lv1NonPair = getMuramasaWeaponConfig(muramasa.damage, 1, 'hero_02')
    const lv5Vanguard = getMuramasaWeaponConfig(muramasa.damage, 5, 'hero_01')
    assert.ok(lv1NonPair.radius >= 210)
    assert.ok(lv1NonPair.bossRendRatio >= 0.24)
    assert.ok(lv5Vanguard.waveCount >= 4)
    assert.ok(lv5Vanguard.radius > lv1NonPair.radius * 1.4)
    assert.ok(lv5Vanguard.cooldownScale < 0.75)

    const gameContainerSource = readFileSync('src/components/views/PlayView/GameContainer.tsx', 'utf8')
    const slashRenderStart = gameContainerSource.indexOf("} else if (fx.kind === 'muramasa_slash') {")
    const slashRenderEnd = gameContainerSource.indexOf("} else if (fx.kind === 'orbital_strike') {", slashRenderStart)
    assert.ok(slashRenderStart > 0 && slashRenderEnd > slashRenderStart)
    const slashRenderSlice = gameContainerSource.slice(slashRenderStart, slashRenderEnd)
    assert.match(slashRenderSlice, /Dark blood-obsidian ragged trailing wake/)
    assert.match(slashRenderSlice, /cracked lightning/)
    assert.match(slashRenderSlice, /spikeSpecs/)
    assert.match(slashRenderSlice, /swingParity/)
    assert.match(slashRenderSlice, /slashAlpha = fadeIn \* fadeOut \* \(fx\.alphaScale \?\? 1\) \* 0\.58/)
    assert.match(gameContainerSource, /followPlayer: !isCloneCast/)

    // Boss HP multipliers scale appropriately across Areas 1, 2, and 3 without unfair 1-shot contact damage
    assert.ok(getAreaOneBossBuff(5, false).hpMultiplier >= 12)
    assert.ok(getAreaOneBossBuff(10, false).hpMultiplier >= 20)
    assert.ok(getAreaTwoBossBuff(5).hpMultiplier >= 50)
    assert.ok(getAreaTwoBossBuff(10).hpMultiplier > getAreaTwoBossBuff(5).hpMultiplier)
    assert.ok(getAreaThreeBossBuff(5).hpMultiplier >= 65)
    assert.ok(getAreaThreeBossBuff(10).hpMultiplier > getAreaThreeBossBuff(5).hpMultiplier)

    const infernoHp =
      getAreaFinalBossHp('molten_starforge') *
      getWave15BossCombatProfile('molten_starforge').hpMultiplier
    assert.ok(infernoHp > ASTRAL_SCOURGE_PHASE_ONE_HP + ASTRAL_SCOURGE_PHASE_TWO_HP)

    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 800, y: 800, hero })
    for (const template of [
      AREA_TWO_BOSSES[0],
      AREA_TWO_BOSSES[1],
      AREA_THREE_ENEMIES[4],
      AREA_THREE_ENEMIES[5]
    ]) {
      const unit = new Enemy({ x: 500, y: 500, enemyData: template, target: player, isBoss: template.category === 'Boss' })
      assert.ok(unit.damage <= 40, `${template.id} contact base damage should remain fair (${unit.damage})`)
    }

    const abyssBeam = getShopWeaponById('wpn_abyss_beam')!
    const chronoGatling = getShopWeaponById('wpn_chrono_gatling')!
    assert.ok(abyssBeam.damage >= 60 && abyssBeam.cooldown_s <= 2.1)
    assert.ok(chronoGatling.cooldown_s >= 0.4)
  })

  it('configures deterministic 10-wave Daily Challenges tuned >= Area 3 with a unique Wave 10 Chrono-Eclipse Sovereign boss, streak rewards, and leaderboard filtering', () => {
    assert.equal(DAILY_CHALLENGE_AREA_ID, 'daily_challenge')
    assert.equal(DAILY_CHALLENGE_MAX_WAVE, 10)
    assert.equal(getAreaMaxWave('daily_challenge'), 10)
    assert.ok(DAILY_CHALLENGE_FIRST_CLEAR_COINS >= 20000)

    // Deterministic schedule for same date & variation across dates
    const specA = getDailyChallengeSpec('2026-12-14')
    const specB = getDailyChallengeSpec('2026-12-14')
    assert.deepEqual(specA.modifiers.map((m) => m.id), specB.modifiers.map((m) => m.id))
    assert.equal(specA.codename, specB.codename)
    assert.equal(specA.arenaTheme.id, specB.arenaTheme.id)
    assert.equal(specA.midBossTemplate.id, specB.midBossTemplate.id)
    assert.equal(specA.modifiers.length, 2)
    assert.notEqual(specA.modifiers[0].id, specA.modifiers[1].id)
    assert.equal(specA.maxWave, 10)
    assert.equal(specA.finalBossBriefing.totalPhases, 3)
    assert.equal(specA.finalBossBriefing.phaseSummaries.length, 3)
    assert.ok(specA.finalBossBriefing.baseHp > 1500000)
    assert.ok(DAILY_MODIFIER_POOL.length >= 6)
    for (const mod of DAILY_MODIFIER_POOL) {
      assert.ok(mod.description.length > 20 && mod.shortEffect.length > 5)
    }
    const armorySource = readFileSync('src/components/views/ArmoryView/ArmoryView.tsx', 'utf8')
    const overlaySource = readFileSync('src/components/views/ArmoryView/FusionAnimationOverlay.tsx', 'utf8')
    assert.match(armorySource, /mode:\s*'batch'/)
    assert.match(armorySource, /fusionSteps:\s*res\.fusionSteps/)
    assert.match(overlaySource, /BatchFusionAnimationPayload/)
    assert.match(overlaySource, /batchStepIdx/)
    assert.match(overlaySource, /Skip Animation/)

    const diffSignatures = new Set(
      ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((d) => {
        const s = getDailyChallengeSpec(d)
        return `${s.codename}|${s.arenaTheme.id}|${s.modifiers.map((m) => m.id).join(',')}`
      })
    )
    assert.ok(diffSignatures.size >= 3)

    // Baseline threat strictly >= Area 3 (Molten Starforge)
    const area3 = getAreaById('molten_starforge')
    assert.ok(DAILY_CHALLENGE_BASE_THREAT.enemyHpMultiplier >= area3.enemyHpMultiplier)
    assert.ok(DAILY_CHALLENGE_BASE_THREAT.enemySpeedMultiplier >= area3.enemySpeedMultiplier)
    assert.ok(DAILY_CHALLENGE_BASE_THREAT.enemyDamageMultiplier >= area3.enemyDamageMultiplier)
    assert.ok(DAILY_CHALLENGE_BASE_THREAT.enemySpawnRateMultiplier >= area3.enemySpawnRateMultiplier)
    assert.ok(DAILY_CHALLENGE_BASE_THREAT.coinBonusMultiplier >= area3.coinBonusMultiplier)

    // Unique Wave 10 Chrono-Eclipse Sovereign instantiation and 3-phase rotation
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 800, y: 800, hero })
    const dailyBoss = new Enemy({
      x: 900,
      y: 900,
      enemyData: DAILY_CHALLENGE_BOSS_TEMPLATE,
      target: player,
      isBoss: true,
      isFinalBoss: true,
      isWave15SpecialBoss: true,
      maxHealth: Math.round(DAILY_CHALLENGE_BOSS_TEMPLATE.hp * DAILY_CHALLENGE_BOSS_COMBAT_PROFILE.hpMultiplier),
      damage: 42
    })
    assert.equal(dailyBoss.enemyId, DAILY_CHALLENGE_BOSS_ID)
    assert.equal(dailyBoss.isDailyBoss, true)
    assert.ok(dailyBoss.damageReduction >= 0.4)
    assert.equal(dailyBoss.bossPhase, 1)
    assert.equal(dailyBoss.bossTier, 5)
    assert.equal(DAILY_CHALLENGE_BOSS_COMBAT_PROFILE.totalPhases, 3)
    assert.ok(dailyBoss.width >= 100 && dailyBoss.height >= 100)

    const p1Attacks = [0, 1, 2, 3].map((i) => getWave15BossAttackKind('daily_eclipse', 1, i))
    const p2Attacks = [0, 1, 2, 3].map((i) => getWave15BossAttackKind('daily_eclipse', 2, i))
    const p3Attacks = [0, 1, 2, 3, 4].map((i) => getWave15BossAttackKind('daily_eclipse', 3, i))
    assert.deepEqual(p1Attacks, ['cosmic_laser_walls', 'tracking_strikes', 'pursuit_beam', 'bullet_hell'])
    assert.ok(p2Attacks.includes('rotating_cross_lasers') && p2Attacks.includes('void_meteor_salvo'))
    assert.ok(p3Attacks.includes('singularity_grid'))

    // Streak progression & single daily first-clear bonus gating
    assert.equal(isConsecutiveDateKey('2026-12-13', '2026-12-14'), true)
    assert.equal(isConsecutiveDateKey('2026-12-12', '2026-12-14'), false)

    const dailyUser = `daily_test_user_${Date.now()}`
    const day1Fail = recordDailyChallengeAttempt(dailyUser, {
      dateKey: '2026-12-14',
      waveReached: 6,
      cleared: false,
      score: 4200
    })
    assert.equal(day1Fail.firstClearBonusGranted, false)
    assert.equal(day1Fail.bonusCoinsGranted, 0)
    assert.equal(day1Fail.record.streak, 0)

    const day1Clear = recordDailyChallengeAttempt(dailyUser, {
      dateKey: '2026-12-14',
      waveReached: 10,
      cleared: true,
      score: 14500
    })
    assert.equal(day1Clear.firstClearBonusGranted, true)
    assert.equal(day1Clear.bonusCoinsGranted, DAILY_CHALLENGE_FIRST_CLEAR_COINS)
    assert.equal(day1Clear.bonusMaterials.length, DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS)
    assert.equal(day1Clear.record.streak, 1)
    assert.equal(isDailyClearedToday(dailyUser, '2026-12-14'), true)

    // Repeat clear on same day does not double-grant first-clear bonus
    const day1Repeat = recordDailyChallengeAttempt(dailyUser, {
      dateKey: '2026-12-14',
      waveReached: 10,
      cleared: true,
      score: 18200
    })
    assert.equal(day1Repeat.firstClearBonusGranted, false)
    assert.equal(day1Repeat.bonusCoinsGranted, 0)
    assert.equal(day1Repeat.bonusMaterials.length, 0)
    assert.equal(day1Repeat.record.streak, 1)
    assert.equal(day1Repeat.record.bestScore, 18200)

    // Consecutive next-day clear increments streak
    const day2Clear = recordDailyChallengeAttempt(dailyUser, {
      dateKey: '2026-12-15',
      waveReached: 10,
      cleared: true,
      score: 19000
    })
    assert.equal(day2Clear.firstClearBonusGranted, true)
    assert.equal(day2Clear.record.streak, 2)
    assert.equal(getDailyChallengeRecord(dailyUser).longestStreak, 2)

    // Leaderboard filtering separates campaign, boss_rush, and daily_challenge
    const probePrefix = `DailyProbe_${Date.now()}_`
    const mockScores = [
      {
        id: 's1',
        user_id: null,
        player_name: `${probePrefix}Alpha`,
        final_score: 9000,
        survival_seconds: 300,
        coins_collected: 100,
        enemies_defeated: 200,
        damage_free_wave_streak: 4,
        hero_used: 'hero_01',
        wave_reached: 10,
        area_id: 'carbon_sector',
        victory: true,
        created_at: '2026-12-14T10:00:00Z'
      },
      {
        id: 's2',
        user_id: null,
        player_name: `${probePrefix}Beta`,
        final_score: 12000,
        survival_seconds: 220,
        coins_collected: 300,
        enemies_defeated: 5,
        damage_free_wave_streak: 2,
        hero_used: 'hero_02',
        wave_reached: 5,
        area_id: 'boss_rush',
        victory: true,
        created_at: '2026-12-14T11:00:00Z'
      },
      {
        id: 's3',
        user_id: null,
        player_name: `${probePrefix}Gamma`,
        final_score: 15000,
        survival_seconds: 340,
        coins_collected: 950,
        enemies_defeated: 420,
        damage_free_wave_streak: 6,
        hero_used: 'hero_03',
        wave_reached: 10,
        area_id: 'daily_challenge',
        victory: true,
        created_at: '2026-12-14T12:00:00Z'
      }
    ]
    assert.deepEqual(
      mergeAndFilterScores(mockScores, { areaId: 'campaign', search: probePrefix }).map((s) => s.id),
      ['s1']
    )
    assert.deepEqual(
      mergeAndFilterScores(mockScores, { areaId: 'boss_rush', search: probePrefix }).map((s) => s.id),
      ['s2']
    )
    assert.deepEqual(
      mergeAndFilterScores(mockScores, { areaId: 'daily_challenge', search: probePrefix }).map((s) => s.id),
      ['s3']
    )

    // Reduced attack knockback so enemies can catch up to the player
    assert.ok(DEFAULT_ATTACK_KNOCKBACK_PX <= 4)
    assert.ok(computeAttackKnockbackDistance({ isHeavyOrBoss: false }) <= 4)
    assert.ok(computeAttackKnockbackDistance({ isHeavyOrBoss: true }) <= 2)
    assert.equal(computeAttackKnockbackDistance({ isHeavyOrBoss: false, isBurnTick: true }), 0)
    assert.equal(computeAttackKnockbackDistance({ isHeavyOrBoss: false, isStormProc: true }), 0)
  })

  it('floats equipped Tactical Relics beside the player and uses custom crack-and-ray animation for Exotic crates', () => {
    const player = new Player({ x: 800, y: 800 })
    assert.equal(player.getEquippedRelic(), null)
    assert.equal(player.getRelicWorldPosition(), null)

    player.setEquippedRelic({
      id: 'rel_celestial_astrolabe',
      accentColor: '#67E8F9',
      rarity: 'celestial',
      stars: 5
    })
    assert.equal(player.getEquippedRelic()?.id, 'rel_celestial_astrolabe')

    const startRelicPos = player.getRelicWorldPosition()!
    const startCenter = player.getCenter()
    assert.ok(startRelicPos)
    const initialDist = Math.hypot(startRelicPos.x - startCenter.x, startRelicPos.y - startCenter.y)
    assert.ok(initialDist >= 24 && initialDist <= 65, `Expected relic to float beside player, got dist=${initialDist}`)

    // Move player and verify floating relic smoothly follows alongside them
    player.update({ x: 1, y: 0 }, 0.25)
    player.triggerRelicPulse(0.6)
    const movedCenter = player.getCenter()
    const movedRelicPos = player.getRelicWorldPosition()!
    assert.ok(movedCenter.x > startCenter.x)
    assert.ok(movedRelicPos.x > startRelicPos.x)

    // Render player with floating relic + direct drawWorldRelicSprite call using mock canvas
    const drawCalls: string[] = []
    const mockCtx = {
      save: () => drawCalls.push('save'),
      restore: () => drawCalls.push('restore'),
      translate: () => drawCalls.push('translate'),
      rotate: () => drawCalls.push('rotate'),
      scale: () => drawCalls.push('scale'),
      beginPath: () => drawCalls.push('beginPath'),
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      arc: () => drawCalls.push('arc'),
      ellipse: () => drawCalls.push('ellipse'),
      fill: () => drawCalls.push('fill'),
      stroke: () => drawCalls.push('stroke'),
      fillRect: () => {},
      strokeRect: () => {},
      roundRect: () => {},
      setLineDash: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1
    } as unknown as CanvasRenderingContext2D

    const cam = new Camera({ width: 1280, height: 720 })
    cam.x = player.x - 640
    cam.y = player.y - 360
    player.draw(mockCtx, cam)
    drawWorldRelicSprite(mockCtx, {
      relicId: 'rel_crafted_eternity_core',
      animTime: 1.2,
      rarity: 'celestial',
      stars: 5,
      pulseProgress: 0.45
    })
    assert.ok(drawCalls.includes('ellipse') && drawCalls.includes('arc'))

    player.setEquippedRelic(null)
    assert.equal(player.getEquippedRelic(), null)
    assert.equal(player.getRelicWorldPosition(), null)

    const overlaySource = readFileSync('src/components/views/ShopView/CrateOpeningOverlay.tsx', 'utf8')
    assert.match(overlaySource, /'cracking'/)
    assert.match(overlaySource, /drawExoticCrackedCrate/)
    assert.match(overlaySource, /drawExoticTopRay/)
  })

  it('keeps enemy and boss speeds moderate so hostiles do not immediately rush the player', () => {
    assert.ok(ENEMY_RUNTIME_PACE_MULTIPLIER < 0.9 && ENEMY_RUNTIME_PACE_MULTIPLIER >= 0.7)
    assert.ok(BOSS_RUNTIME_PACE_MULTIPLIER < 0.9 && BOSS_RUNTIME_PACE_MULTIPLIER >= 0.7)

    // Wave/overtime speed multipliers stay well below the old 2.45x cap
    const lateBossScaling = getEnemyScaling(20, 900)
    const lateRegularScaling = getRegularEnemyScaling(20, 900)
    assert.ok(lateBossScaling.speedMultiplier <= 1.62)
    assert.ok(lateRegularScaling.speedMultiplier <= 1.72)

    // Area speed progression stays readable across Areas 1..4
    const a2 = getAreaById('astral_citadel')
    const a3 = getAreaById('molten_starforge')
    const a4 = getAreaById('chronos_singularity')
    assert.ok(a2.enemySpeedMultiplier < a3.enemySpeedMultiplier)
    assert.ok(a3.enemySpeedMultiplier < a4.enemySpeedMultiplier)
    assert.ok(a4.enemySpeedMultiplier <= 1.25)

    // Twin-Hand Malakor & Boss speeds are toned down
    assert.ok(TWIN_HAND_BOSS_TEMPLATE.speed <= 0.65)
    assert.ok(TWIN_HAND_LEFT_TEMPLATE.speed <= 0.75)
    assert.ok(TWIN_HAND_RIGHT_TEMPLATE.speed <= 0.8)
    const infero = new Enemy({ x: 1000, y: 1000, enemyData: AREA_THREE_BOSSES[3], isBoss: true })
    assert.ok(infero.baseSpeed <= 260)

    const avatar = new Enemy({ x: 1000, y: 1000, enemyData: AVATAR_OF_EMPTINESS_TEMPLATE, isBoss: true })
    assert.ok(avatar.baseSpeed <= 200)
  })

  it('does not leave movement keys stuck when Shift is pressed or released while moving', () => {
    const hadWindow = 'window' in globalThis
    const prevWindow = (globalThis as Record<string, unknown>).window
    const listeners = new Map<string, Set<(e: unknown) => void>>()
    const fakeWindow = {
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        let set = listeners.get(type)
        if (!set) {
          set = new Set()
          listeners.set(type, set)
        }
        set.add(fn)
      },
      removeEventListener: (type: string, fn: (e: unknown) => void) => {
        listeners.get(type)?.delete(fn)
      },
      dispatch: (type: string, event: Record<string, unknown>) => {
        for (const fn of listeners.get(type) ?? []) {
          fn(event)
        }
      }
    }
    ;(globalThis as Record<string, unknown>).window = fakeWindow

    const input = new InputManager()
    try {
      // 1. Hold 'w', press Shift, release 'w' while Shift is held (keyup reports uppercase 'W')
      fakeWindow.dispatch('keydown', { key: 'w', code: 'KeyW' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: -1 })
      fakeWindow.dispatch('keydown', { key: 'Shift', code: 'ShiftLeft' })
      fakeWindow.dispatch('keyup', { key: 'W', code: 'KeyW' })
      fakeWindow.dispatch('keyup', { key: 'Shift', code: 'ShiftLeft' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 0 })

      // 2. Hold Shift, press 'D', release Shift, release lowercase 'd'
      fakeWindow.dispatch('keydown', { key: 'Shift', code: 'ShiftLeft' })
      fakeWindow.dispatch('keydown', { key: 'D', code: 'KeyD' })
      assert.deepEqual(input.getMovementVector(), { x: 1, y: 0 })
      fakeWindow.dispatch('keyup', { key: 'Shift', code: 'ShiftLeft' })
      fakeWindow.dispatch('keyup', { key: 'd', code: 'KeyD' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 0 })

      // 3. Synthetic keydown/keyup without e.code (case mismatch)
      fakeWindow.dispatch('keydown', { key: 'a', code: '' })
      assert.deepEqual(input.getMovementVector(), { x: -1, y: 0 })
      fakeWindow.dispatch('keyup', { key: 'A', code: '' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 0 })

      // 4. Shift + Numpad8 (ArrowUp -> '8') clears cleanly on Numpad8 release
      fakeWindow.dispatch('keydown', { key: 'ArrowUp', code: 'Numpad8' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: -1 })
      fakeWindow.dispatch('keyup', { key: '8', code: 'Numpad8' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 0 })

      // 5. Window blur clears any held movement keys
      fakeWindow.dispatch('keydown', { key: 's', code: 'KeyS' })
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 1 })
      fakeWindow.dispatch('blur', {})
      assert.deepEqual(input.getMovementVector(), { x: 0, y: 0 })
    } finally {
      input.destroy()
      if (hadWindow) {
        ;(globalThis as Record<string, unknown>).window = prevWindow
      } else {
        delete (globalThis as Record<string, unknown>).window
      }
    }
  })
})


describe('Weapon classes & hero signature pairing', () => {
  it('assigns one of the four classes to every shop and crafted weapon', () => {
    assert.deepEqual([...ALL_WEAPON_CLASSES], ['melee', 'ranged', 'mage', 'summoner'])
    const seen = new Set<string>()
    for (const weapon of [...SHOP_WEAPONS, ...CRAFTED_WEAPONS]) {
      const klass = getWeaponClass(weapon.id)
      seen.add(klass)
      assert.ok(
        ['melee', 'ranged', 'mage', 'summoner'].includes(klass),
        `${weapon.id} should resolve to a valid weapon class`
      )
    }
    assert.equal(seen.size, 4, 'all four classes should be represented across weapons')

    assert.equal(getWeaponClass('wpn_muramasa'), 'melee')
    assert.equal(getWeaponClass('wpn_nova_hammer'), 'melee')
    assert.equal(getWeaponClass('wpn_celestial_seraph_bow'), 'ranged')
    assert.equal(getWeaponClass('wpn_chrono_gatling'), 'ranged')
    assert.equal(getWeaponClass('wpn_celestial_judgment'), 'mage')
    assert.equal(getWeaponClass('wpn_crafted_chronos_warden'), 'mage')
    assert.equal(getWeaponClass('wpn_grim_reaper'), 'summoner')
    assert.equal(getWeaponClass('wpn_aegis_drone_core'), 'summoner')
    assert.equal(getWeaponClass('wpn_void_serpent_sigil'), 'summoner')
    assert.equal(getWeaponClass('wpn_celestial_leviathan'), 'summoner')
  })

  it('pairs every operative with a signature class that grants an in-game damage bonus', () => {
    for (const hero of ALL_HEROES) {
      const signature = getHeroSignatureClass(hero.id)
      assert.ok(signature, `${hero.id} should have a signature weapon class`)
      assert.ok(WEAPON_CLASS_META[signature!].label.length > 0)
      assert.equal(
        getHeroSignatureClassMultiplier(hero.id, 'wpn_muramasa'),
        signature === 'melee' ? HERO_SIGNATURE_CLASS_DAMAGE_BONUS : 1
      )
    }
    assert.equal(getHeroSignatureClassMultiplier('hero_01', 'wpn_chrono_gatling'), 1)
    assert.equal(getHeroSignatureClassMultiplier('hero_02', 'wpn_chrono_gatling'), HERO_SIGNATURE_CLASS_DAMAGE_BONUS)
    assert.equal(getHeroSignatureClassMultiplier('hero_03', 'wpn_void_serpent_sigil'), HERO_SIGNATURE_CLASS_DAMAGE_BONUS)
  })

  it('ships two new summon-class shop weapons with apex stats and support', () => {
    const drone = getShopWeaponById('wpn_aegis_drone_core')!
    const serpent = getShopWeaponById('wpn_void_serpent_sigil')!
    assert.ok(drone && drone.category === 'Summon' && drone.rarity === 'epic')
    assert.ok(serpent && serpent.category === 'Summon' && serpent.rarity === 'mythic')
    assert.ok(serpent.damage > drone.damage)
    for (const weapon of [drone, serpent]) {
      const crit = getWeaponCritProfile(weapon.id)
      assert.ok(crit.critChanceBonus > 0)
      assert.ok(crit.critDamageBonus > 0)
      for (const lv of [1, 2, 3, 4]) {
        assert.ok(
          !getUpgradeLevelPerkHint(weapon.id, lv).startsWith('Increases weapon power'),
          `${weapon.id} level ${lv} should have a bespoke hint`
        )
      }
      assert.ok(
        getUpgradeOverdriveHint(weapon.id) !==
          'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
      )
    }
  })

  it('ships the exotic Celestial Leviathan summon with full weapon support', () => {
    const leviathan = getShopWeaponById('wpn_celestial_leviathan')!
    assert.ok(leviathan, 'Celestial Leviathan should be in the rotating shop pool')
    assert.equal(leviathan.category, 'Summon')
    assert.equal(leviathan.rarity, 'celestial')
    assert.ok(leviathan.price >= 7000, 'celestial items must meet the price floor')
    assert.ok(leviathan.damage > 200, 'exotic summon should hit apex damage')
    const crit = getWeaponCritProfile('wpn_celestial_leviathan')
    assert.ok(crit.critChanceBonus >= 0.3)
    assert.ok(crit.critDamageBonus >= 0.7)
    for (const lv of [1, 2, 3, 4]) {
      assert.ok(
        !getUpgradeLevelPerkHint('wpn_celestial_leviathan', lv).startsWith('Increases weapon power'),
        `leviathan level ${lv} should have a bespoke hint`
      )
    }
    assert.ok(
      getUpgradeOverdriveHint('wpn_celestial_leviathan') !==
        'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
    )
    const visual = getWeaponVisualBehavior('wpn_celestial_leviathan')
    assert.ok(visual.label.length > 0)
  })

  it('gives summons distinct combat styles with ram charges and free-roam movement', () => {
    const ramSerpent = new Summon({
      kind: 'void_serpent',
      upgradeId: 'wpn_void_serpent_sigil',
      x: 100,
      y: 100,
      damage: 40,
      cooldown: 1,
      level: 3
    })
    assert.equal(ramSerpent.combatStyle, 'ram')
    const shooter = new Summon({
      kind: 'starheart_wisp',
      upgradeId: 'wpn_starheart_wisp',
      x: 100,
      y: 100,
      damage: 40,
      cooldown: 1,
      level: 3
    })
    assert.equal(shooter.combatStyle, 'shoot')
    assert.equal(getSummonCountForUpgrade('wpn_starheart_wisp', 5, 'hero_01'), 1)
  })

  it('grants every hero a signature ability with cooldowns and scaling power', () => {
    for (const hero of ALL_HEROES) {
      const ability = getHeroSignatureAbility(hero.id)
      assert.ok(ability, `${hero.id} should own a signature ability`)
      assert.ok(ability!.name.length > 0)
      assert.ok(ability!.cooldownSeconds >= 30, `${hero.id} ability should have a long cooldown`)
      assert.ok(['bladestorm', 'deadeye', 'arcane_beam', 'spirit_legion'].includes(ability!.kind))
    }
    const mageAbility = getHeroSignatureAbility('hero_04')!
    assert.equal(mageAbility.kind, 'arcane_beam')
    assert.equal(mageAbility.cooldownSeconds, 40)
    const wispAbility = getHeroSignatureAbility('hero_03')!
    assert.equal(wispAbility.kind, 'spirit_legion')
    const aetherAbility = getHeroSignatureAbility('hero_11')!
    assert.equal(aetherAbility.kind, 'arcane_beam')
    assert.equal(aetherAbility.name, 'Aether Laser')
    assert.equal(getHeroSignatureClass('hero_11'), 'mage')
    assert.equal(getWeaponClassAbilityPower(1, 0), 1)
    assert.equal(getWeaponClassAbilityPower(5, 3), 1 + 4 * 0.3 + 3 * 0.15)
    assert.ok(getWeaponClassAbilityPower(3, 1) > getWeaponClassAbilityPower(1, 0))
  })

  it('gives summons distinct combat styles with ram charges and free-roam movement', () => {
    const ramSerpent = new Summon({
      kind: 'void_serpent',
      upgradeId: 'wpn_void_serpent_sigil',
      x: 100,
      y: 100,
      damage: 40,
      cooldown: 1,
      level: 3
    })
    assert.equal(ramSerpent.combatStyle, 'ram')
    const shooter = new Summon({
      kind: 'starheart_wisp',
      upgradeId: 'wpn_starheart_wisp',
      x: 100,
      y: 100,
      damage: 40,
      cooldown: 1,
      level: 3
    })
    assert.equal(shooter.combatStyle, 'shoot')
    assert.equal(getSummonCountForUpgrade('wpn_starheart_wisp', 5, 'hero_01'), 1)
  })

  it('registers the new Mage and Summoner weapons, relic, and fusion recipes', () => {
    const shopIds = [
      { id: 'wpn_cinder_hound_pack', expectedClass: 'summoner' },
      { id: 'wpn_arcane_prism_tome', expectedClass: 'mage' },
      { id: 'wpn_solar_astrolabe_staff', expectedClass: 'mage' },
      { id: 'wpn_abyssal_comet_scepter', expectedClass: 'mage' }
    ] as const
    const craftedIds = [
      { id: 'wpn_crafted_forge_juggernaut', expectedClass: 'summoner' },
      { id: 'wpn_crafted_astral_choir', expectedClass: 'summoner' },
      { id: 'wpn_crafted_starforge_grimoire', expectedClass: 'mage' }
    ] as const

    for (const entry of shopIds) {
      const weapon = SHOP_WEAPONS.find((item) => item.id === entry.id)
      assert.ok(weapon, `${entry.id} should exist in SHOP_WEAPONS`)
      assert.equal(getWeaponClass(entry.id), entry.expectedClass)
      const crit = getWeaponCritProfile(entry.id)
      assert.ok(crit.critChanceBonus > 0 && crit.critDamageBonus > 0)
      for (const lvl of [1, 2, 3, 4]) {
        const hint = getUpgradeLevelPerkHint(entry.id, lvl)
        assert.ok(hint.length > 0 && !hint.includes('Balanced power'), `${entry.id} Lv.${lvl} needs a bespoke perk hint`)
      }
      assert.notEqual(
        getUpgradeOverdriveHint(entry.id),
        'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
      )
      assert.ok(getWeaponVisualBehavior(entry.id).label.length > 0)
    }

    const cometScepter = SHOP_WEAPONS.find((item) => item.id === 'wpn_abyssal_comet_scepter')!
    assert.ok(cometScepter.price >= 9000, 'mythic shop weapon should cost at least 9000 coins')

    for (const entry of craftedIds) {
      const weapon = CRAFTED_WEAPONS.find((item) => item.id === entry.id)
      assert.ok(weapon, `${entry.id} should exist in CRAFTED_WEAPONS`)
      assert.equal(getWeaponClass(entry.id), entry.expectedClass)
      const crit = getWeaponCritProfile(entry.id)
      assert.ok(crit.critChanceBonus > 0 && crit.critDamageBonus > 0)
      for (const lvl of [1, 2, 3, 4]) {
        const hint = getUpgradeLevelPerkHint(entry.id, lvl)
        assert.ok(hint.length > 0 && !hint.includes('Balanced power'), `${entry.id} Lv.${lvl} needs a bespoke perk hint`)
      }
      assert.notEqual(
        getUpgradeOverdriveHint(entry.id),
        'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
      )
      assert.ok(getWeaponVisualBehavior(entry.id).label.length > 0)
    }

    const conduit = SHOP_RELICS.find((item) => item.id === 'rel_summoner_conduit')
    assert.ok(conduit, 'rel_summoner_conduit should exist in SHOP_RELICS')

    const validItemIds = new Set([
      ...SHOP_CATALOG.map((item) => item.id),
      ...CRAFTED_WEAPONS.map((item) => item.id),
      ...CRAFTED_ACCESSORIES.map((item) => item.id)
    ])
    const validMaterialIds = new Set(BOSS_DROP_MATERIALS.map((mat) => mat.id))
    for (const recipeId of ['recipe_forge_juggernaut', 'recipe_astral_choir', 'recipe_starforge_grimoire']) {
      const recipe = GEAR_FUSION_RECIPES.find((entry) => entry.id === recipeId)
      assert.ok(recipe, `${recipeId} should exist in GEAR_FUSION_RECIPES`)
      assert.ok(validItemIds.has(recipe!.itemId), `${recipeId} output item should exist`)
      for (const mat of recipe!.materials) {
        assert.ok(validMaterialIds.has(mat.materialId), `${recipeId} material ${mat.materialId} should exist`)
      }
      for (const ing of recipe!.gearIngredients ?? []) {
        assert.ok(validItemIds.has(ing.itemId), `${recipeId} ingredient ${ing.itemId} should exist`)
      }
    }
  })

  it('has rammer summons walk into nearby enemies and shooters hunt toward the fight while firing', () => {
    const player = new Player({ x: 500, y: 500, hero: heroes[0] })
    const pc = player.getCenter()
    const enemy = new Enemy({ x: pc.x + 190, y: pc.y, damage: 10, maxHp: 500, target: player })
    enemy.isSpawning = false

    const hound = new Summon({
      kind: 'cinder_hound',
      upgradeId: 'wpn_cinder_hound_pack',
      x: pc.x + 30,
      y: pc.y,
      damage: 40,
      cooldown: 0.6,
      level: 3
    })
    const juggernaut = new Summon({
      kind: 'forge_juggernaut',
      upgradeId: 'wpn_crafted_forge_juggernaut',
      x: pc.x,
      y: pc.y,
      damage: 90,
      cooldown: 0.8,
      level: 3
    })
    const seraph = new Summon({
      kind: 'astral_seraph',
      upgradeId: 'wpn_crafted_astral_choir',
      x: pc.x - 10,
      y: pc.y,
      damage: 60,
      cooldown: 0.5,
      level: 3
    })

    assert.equal(hound.combatStyle, 'ram')
    assert.equal(juggernaut.combatStyle, 'ram')
    assert.equal(seraph.combatStyle, 'shoot')

    const startDistToEnemy = Math.hypot(enemy.getCenter().x - hound.x, enemy.getCenter().y - hound.y)
    let sawRamImpact = false
    for (let step = 0; step < 30; step++) {
      const action = hound.update(0.05, player, [enemy], [])
      if (action?.ram) {
        sawRamImpact = true
        break
      }
    }
    const endDistToEnemy = Math.hypot(enemy.getCenter().x - hound.x, enemy.getCenter().y - hound.y)
    assert.ok(endDistToEnemy < startDistToEnemy, 'rammer summon should walk closer toward a nearby enemy')
    assert.ok(sawRamImpact, 'rammer summon should trigger a ram impact against nearby enemy')

    const seraphStartDistToEnemy = Math.hypot(
      enemy.getCenter().x - seraph.x,
      enemy.getCenter().y - seraph.y
    )
    let sawShooterProjectile = false
    for (let step = 0; step < 30; step++) {
      const action = seraph.update(0.05, player, [enemy], [])
      if (action && action.projectile) {
        sawShooterProjectile = true
      }
    }
    const seraphEndDistToEnemy = Math.hypot(
      enemy.getCenter().x - seraph.x,
      enemy.getCenter().y - seraph.y
    )
    assert.ok(
      seraphEndDistToEnemy < seraphStartDistToEnemy,
      'shooter summon should hunt toward the enemy like a Terraria minion'
    )
    assert.ok(sawShooterProjectile, 'shooter summon should fire projectiles while hunting')
  })

  it('adds Feral Beastmaster, Starline Commander, Ranged fusions, and Pack Alpha evolution', () => {
    const beastmaster = ALL_HEROES.find((hero) => hero.id === 'hero_12')
    const commander = ALL_HEROES.find((hero) => hero.id === 'hero_13')
    assert.ok(beastmaster, 'hero_12 should exist in ALL_HEROES')
    assert.ok(commander, 'hero_13 should exist in ALL_HEROES')
    assert.equal(getHeroSignatureClass('hero_12'), 'summoner')
    assert.equal(getHeroSignatureClass('hero_13'), 'ranged')
    assert.ok(getHeroSignatureAbility('hero_12')?.kind === 'spirit_legion')
    assert.ok(getHeroSignatureAbility('hero_13')?.kind === 'deadeye')
    assert.ok(getHeroFireRateBonus('hero_13', 0) > 0)
    assert.ok(getHeroCritBonuses('hero_13', 0).critChanceBonus > 0)
    assert.ok(
      getSummonCountForUpgrade('wpn_cinder_hound_pack', 3, 'hero_12', 0) >
        getSummonCountForUpgrade('wpn_cinder_hound_pack', 3, 'hero_01', 0),
      'Feral Beastmaster should deploy extra ramming hounds'
    )

    const leviathan = SHOP_WEAPONS.find((item) => item.id === 'wpn_celestial_leviathan')!
    assert.ok(leviathan.price >= 13000, 'Exotic Celestial Leviathan should match Exotic pricing')

    const validItemIds = new Set([
      ...SHOP_CATALOG.map((item) => item.id),
      ...CRAFTED_WEAPONS.map((item) => item.id),
      ...CRAFTED_ACCESSORIES.map((item) => item.id)
    ])
    const validMaterialIds = new Set(BOSS_DROP_MATERIALS.map((mat) => mat.id))

    for (const id of ['wpn_crafted_ember_railbow', 'wpn_crafted_singularity_ballista']) {
      const weapon = CRAFTED_WEAPONS.find((item) => item.id === id)
      assert.ok(weapon, `${id} should exist in CRAFTED_WEAPONS`)
      assert.equal(getWeaponClass(id), 'ranged')
      const crit = getWeaponCritProfile(id)
      assert.ok(crit.critChanceBonus > 0 && crit.critDamageBonus > 0)
      for (const lvl of [1, 2, 3, 4]) {
        const hint = getUpgradeLevelPerkHint(id, lvl)
        assert.ok(hint.length > 0 && !hint.includes('Balanced power'))
      }
      assert.notEqual(
        getUpgradeOverdriveHint(id),
        'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
      )
      assert.ok(getWeaponVisualBehavior(id).label.length > 0)
    }

    for (const recipeId of ['recipe_ember_railbow', 'recipe_singularity_ballista']) {
      const recipe = GEAR_FUSION_RECIPES.find((entry) => entry.id === recipeId)
      assert.ok(recipe, `${recipeId} should exist in GEAR_FUSION_RECIPES`)
      assert.ok(validItemIds.has(recipe!.itemId))
      for (const mat of recipe!.materials) {
        assert.ok(validMaterialIds.has(mat.materialId))
      }
      for (const ing of recipe!.gearIngredients ?? []) {
        assert.ok(validItemIds.has(ing.itemId))
      }
    }

    const packAlpha = WEAPON_EVOLUTIONS.find((evo) => evo.id === 'evo_pack_alpha')
    assert.ok(packAlpha, 'evo_pack_alpha should exist in WEAPON_EVOLUTIONS')
    assert.equal(
      isWeaponEvolutionActive(packAlpha!, { wpn_cinder_hound_pack: 5, upg_crit_01: 1 }),
      true
    )

    const rammer = new Summon({
      kind: 'cinder_hound',
      upgradeId: 'wpn_cinder_hound_pack',
      x: 100,
      y: 100,
      damage: 40,
      cooldown: 1.0,
      level: 3
    })
    rammer.cooldownTimer = 0.8
    rammer.triggerPackAlphaSurge(1.6)
    assert.equal(rammer.packAlphaTimer, 1.6)
    assert.equal(rammer.cooldownTimer, 0)
  })

  it('runs Malakor spawnEntrance sequence and scales non-Area-1 enemies and bosses HP (+50% bosses)', () => {
    const hero = heroes.find((h) => h.id === 'hero_01')!
    const player = new Player({ x: 800, y: 800, hero })
    const core = new Enemy({
      x: 800,
      y: 420,
      enemyData: TWIN_HAND_BOSS_TEMPLATE,
      target: player,
      isBoss: true
    })
    const leftHand = new Enemy({
      x: 520,
      y: 520,
      enemyData: TWIN_HAND_LEFT_TEMPLATE,
      target: player,
      isBoss: true
    })
    const rightHand = new Enemy({
      x: 1080,
      y: 520,
      enemyData: TWIN_HAND_RIGHT_TEMPLATE,
      target: player,
      isBoss: true
    })
    linkTwinHandEncounter(core, leftHand, rightHand)
    core.twinHandBoss!.spawnEntrance = { elapsed: 0, duration: 3.2 }

    // Mid-entrance: core and both hands stay in spawning state
    updateTwinHandBoss(core, 1.0)
    updateTwinHandBoss(leftHand, 1.0)
    updateTwinHandBoss(rightHand, 1.0)
    assert.equal(core.isSpawning, true)
    assert.equal(leftHand.isSpawning, true)
    assert.equal(rightHand.isSpawning, true)
    assert.ok(core.twinHandBoss!.spawnEntrance !== null)

    // Finish entrance: clears spawnEntrance, emits arrival decals and shockwave telegraph
    updateTwinHandBoss(core, 2.5)
    updateTwinHandBoss(leftHand, 0.1)
    updateTwinHandBoss(rightHand, 0.1)
    assert.equal(core.twinHandBoss!.spawnEntrance, null)
    assert.equal(core.isSpawning, false)
    assert.equal(leftHand.isSpawning, false)
    assert.equal(rightHand.isSpawning, false)
    assert.ok(core.twinHandBoss!.decals.length >= 4)
    assert.ok(
      core.twinHandBoss!.decals.every((d) => /^#[0-9A-Fa-f]{6}$/.test(d.color)),
      'Arrival decals must use 6-digit hex colors'
    )
    const arrivalSlam = core.telegraphs.find((t) => t.warningLabel === 'SOVEREIGN ARRIVAL')
    const crossTele = core.telegraphs.find((t) => t.warningLabel === 'CATACLYSM CROSS')
    const aftershockTele = core.telegraphs.find((t) => t.warningLabel === 'CRATER AFTERSHOCK')
    assert.ok(arrivalSlam)
    assert.ok(crossTele && crossTele.gridLines?.length === 6)
    assert.ok(aftershockTele && aftershockTele.subTargets?.length === 5)

    // Advance past SOVEREIGN ARRIVAL charge: detonates with double-staggered radial bolts
    updateTwinHandBoss(core, 0.45)
    assert.equal(arrivalSlam!.hasTriggered, true)
    assert.ok(core.projectiles.length >= 28)

    // Area 1 regular enemies untouched
    assert.equal(getAreaById('carbon_sector').enemyHpMultiplier, 1.0)
    assert.equal(enemies.find((e) => e.id === 'ene_01')?.hp, 40)

    // Non-Area-1 regular enemies boosted
    assert.equal(AREA_TWO_ENEMIES.find((e) => e.id === 'ene_a2_01')?.hp, 135)
    assert.equal(AREA_THREE_ENEMIES.find((e) => e.id === 'ene_a3_01')?.hp, 266)
    assert.equal(AREA_FOUR_ENEMIES.find((e) => e.id === 'ene_a4_01')?.hp, 495)

    // All bosses boosted by 50%
    assert.equal(getAreaOneBossBuff(5, false).hpMultiplier, 21.75)
    assert.equal(getAreaOneBossBuff(10, false).hpMultiplier, 36.0)
    assert.equal(getAreaOneBossBuff(15, true).hpMultiplier, 7.5)
    assert.equal(AREA_TWO_BOSSES.find((b) => b.id === 'boss_a2_05')?.hp, 630)
    assert.equal(AREA_THREE_BOSSES.find((b) => b.id === 'boss_a3_05')?.hp, 1470)
    assert.equal(AREA_FOUR_BOSSES.find((b) => b.id === 'boss_a4_05')?.hp, 2775)
    assert.equal(ASTRAL_SCOURGE_PHASE_ONE_HP, 2_175_000)
    assert.equal(ASTRAL_SCOURGE_PHASE_TWO_HP, 5_250_000)
    assert.equal(getAreaFinalBossHp('astral_citadel'), 525_000)
    assert.equal(getAreaFinalBossHp('molten_starforge'), 2_250_000)
    assert.equal(getAreaFinalBossHp('chronos_singularity'), 34_500_000)
    assert.equal(TWIN_HAND_BOSS_STATS.handBaseHp, 5_250_000)
  })
})

