import { useState } from 'react'
import { DAILY_MODIFIER_POOL, type DailyChallengeSpec } from '../../config/dailyChallenge'
import type { DailyChallengeAccountRecord } from '../../services/dailyChallenge'

interface DailyChallengeBriefingProps {
  spec: DailyChallengeSpec
  record: DailyChallengeAccountRecord
  clearedToday: boolean
  compact?: boolean
}

export function DailyChallengeBriefing({
  spec,
  record,
  clearedToday,
  compact = false
}: DailyChallengeBriefingProps) {
  const [showAllModifiers, setShowAllModifiers] = useState(false)
  const activeIds = new Set(spec.modifiers.map((m) => m.id))

  return (
    <div
      className={
        compact
          ? 'w-full max-w-5xl rounded-[28px] bg-[#162145]/95 border border-fuchsia-400/40 p-5 sm:p-6 shadow-[0_14px_34px_rgba(0,0,0,0.42)] space-y-4 text-left'
          : 'rounded-2xl border border-fuchsia-400/40 bg-gray-900/95 p-5 sm:p-6 space-y-5 shadow-[0_0_30px_rgba(217,70,239,0.12)] text-left'
      }
    >
      {/* Header & Rewards */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-fuchsia-300">
            {spec.displayDate} · {spec.arenaTheme.name} · {spec.maxWave} Waves ({spec.baseThreat.difficultyLabel})
          </p>
          <h2 className="font-display font-extrabold text-2xl text-white mt-0.5">
            {spec.codename}
          </h2>
          <p className="text-xs text-slate-300 mt-1 tabular-nums">
            Baseline Area 3+ Scaling: HP ×{spec.baseThreat.enemyHpMultiplier} · Speed ×
            {spec.baseThreat.enemySpeedMultiplier} · Enemy DMG ×{spec.baseThreat.enemyDamageMultiplier} ·
            Spawns ×{spec.baseThreat.enemySpawnRateMultiplier} · +{spec.baseThreat.coinBonusPercent}% Coin Drops
          </p>
        </div>
        <div className="text-left sm:text-right text-xs text-slate-300 tabular-nums space-y-1">
          <div>
            Daily Streak: <strong className="text-fuchsia-300">{record.streak}d</strong> · Best:{' '}
            <strong className="text-white">{record.longestStreak}d</strong> · Clears:{' '}
            <strong className="text-emerald-300">{record.clears}</strong>
          </div>
          <div
            className={
              clearedToday ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'
            }
          >
            {clearedToday
              ? 'First-Clear Bonus Claimed Today (Replay for Daily Leaderboard Rank)'
              : `First Clear Bonus: +${spec.firstClearBonusCoins.toLocaleString()} Battle Coins · +${spec.firstClearMaterialCount} High-Tier Boss Materials`}
          </div>
        </div>
      </div>

      {/* Active Daily Modifiers */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-fuchsia-200">
            Active Challenge Modifiers (2)
          </h3>
          <button
            type="button"
            onClick={() => setShowAllModifiers((prev) => !prev)}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-4 cursor-pointer"
          >
            {showAllModifiers
              ? 'Hide Full Modifier Pool'
              : `View All ${DAILY_MODIFIER_POOL.length} Daily Modifiers`}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {spec.modifiers.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-white/10 bg-[#0F1733]/90 p-3.5"
              style={{ borderTopColor: mod.accentColor, borderTopWidth: '3px' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm" style={{ color: mod.accentColor }}>
                  {mod.name}
                </span>
                <span className="text-[11px] font-mono text-amber-200">{mod.shortEffect}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{mod.description}</p>
            </div>
          ))}
        </div>

        {showAllModifiers && (
          <div className="mt-3 rounded-xl border border-white/10 bg-black/40 p-3.5 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Complete Daily Modifier Rotation Pool (2 Chosen Each Day)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {DAILY_MODIFIER_POOL.map((mod) => {
                const isActiveToday = activeIds.has(mod.id)
                return (
                  <div
                    key={mod.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      isActiveToday
                        ? 'border-fuchsia-400/60 bg-fuchsia-950/30'
                        : 'border-white/10 bg-slate-950/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold" style={{ color: mod.accentColor }}>
                        {mod.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300">
                        {isActiveToday ? 'ACTIVE TODAY' : mod.shortEffect}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                      {mod.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Wave 5 Mid-Boss & Wave 10 Final Boss Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-amber-400/30 bg-[#0F1733]/90 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Wave 5 Mid-Boss
            </span>
            <span className="text-[11px] font-mono text-slate-300 tabular-nums">
              {spec.midBossTemplate.hp.toLocaleString()} Base HP
            </span>
          </div>
          <div className="font-display font-bold text-white text-sm mt-1">
            {spec.midBossTemplate.name}
          </div>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
            {spec.midBossTemplate.description ||
              'Area 3 Starforge guardian deploying heavy multi-projectile barrages mid-run.'}
          </p>
        </div>

        <div
          className="lg:col-span-2 rounded-xl border border-rose-500/45 bg-[#0F1733]/95 p-4"
          style={{ borderTopColor: '#F43F5E', borderTopWidth: '3px' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-rose-300">
                Wave 10 Final Boss
              </span>
              <h3 className="font-display font-extrabold text-base text-white leading-tight">
                {spec.finalBossTemplate.name}{' '}
                <span className="text-xs font-normal text-fuchsia-200">
                  — {spec.bossEpithet}
                </span>
              </h3>
            </div>
            <span className="text-[11px] font-mono text-amber-200 tabular-nums">
              {spec.finalBossBriefing.baseHp.toLocaleString()} Base HP ·{' '}
              {spec.finalBossBriefing.armorPercent}% Armor · {spec.finalBossBriefing.totalPhases} Phases
            </span>
          </div>

          <p className="mt-1.5 text-xs text-slate-200 leading-relaxed">
            {spec.finalBossTemplate.description}
          </p>

          <ul className="mt-2.5 grid grid-cols-1 gap-1 text-[11px] text-slate-300">
            {spec.finalBossBriefing.phaseSummaries.map((line, idx) => (
              <li key={idx} className="leading-snug">
                <span className="text-rose-300 font-semibold">▸</span> {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default DailyChallengeBriefing
