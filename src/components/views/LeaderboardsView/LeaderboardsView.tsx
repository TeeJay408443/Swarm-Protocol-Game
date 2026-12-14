import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../ui/Card'
import { Button } from '../../ui/Button'
import { Badge } from '../../ui/Badge'
import { Select } from '../../ui/Select'
import { LeaderboardsEmptyState } from '../../ui/EmptyState'
import { ALL_HEROES as heroes } from '../../../config/unlockableHeroes'
import { useSupabase } from '../../../hooks/useSupabase'
import {
  getScores,
  mergeAndFilterScores,
  calculateScoreFormula,
  type LocalRunRecord
} from '../../../services/scores'
import {
  subscribeGlobalScoresFromFirestore,
  type NormalizedCloudRunRecord
} from '../../../services/globalScores'
import {
  fetchGlobalOperatives,
  subscribeGlobalOperatives,
  type GlobalOperativeSummary
} from '../../../services/cloudSync'
import { BOSS_RUSH_AREA_ID } from '../../../config/bossRush'
import { DAILY_CHALLENGE_AREA_ID } from '../../../config/dailyChallenge'

type TimeRange = 'allTime' | 'daily' | 'weekly' | 'monthly'
type SortField = 'final_score' | 'wave_reached' | 'survival_seconds' | 'coins_collected'
type LeaderboardTab = 'runs' | 'accounts'
type ModeFilter = 'all' | 'campaign' | 'boss_rush' | 'daily_challenge'

export function LeaderboardsView() {
  const navigate = useNavigate()
  const { user } = useSupabase()

  const [activeTab, setActiveTab] = useState<LeaderboardTab>('runs')
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all')
  const [activeTimeRange, setActiveTimeRange] = useState<TimeRange>('allTime')
  const [heroFilter, setHeroFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<SortField>('final_score')
  const [searchQuery, setSearchQuery] = useState('')
  const [cloudRunSnapshot, setCloudRunSnapshot] = useState<NormalizedCloudRunRecord[] | null>(null)
  const [leaderboardData, setLeaderboardData] = useState<LocalRunRecord[]>([])
  const [globalAccounts, setGlobalAccounts] = useState<GlobalOperativeSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const entriesPerPage = 10

  const fetchLeaderboard = useCallback(async () => {
    setIsRefreshing(true)
    setSyncError(null)
    try {
      const [results, accounts] = await Promise.all([
        getScores({
          timeRange: activeTimeRange,
          heroId: heroFilter,
          areaId: modeFilter,
          search: searchQuery,
          sortBy,
          currentUserId: user?.id,
          limit: 100
        }),
        fetchGlobalOperatives(false)
      ])
      setLeaderboardData(results)
      setGlobalAccounts(accounts)
      setCurrentPage(1)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sync global leaderboard data.'
      setSyncError(message)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [activeTimeRange, heroFilter, modeFilter, searchQuery, sortBy, user?.id])

  // Initial load + live cross-device Firestore subscriptions
  useEffect(() => {
    fetchLeaderboard()

    const unsubScores = subscribeGlobalScoresFromFirestore(100, user?.id, (cloudScores) => {
      setCloudRunSnapshot(cloudScores)
      setIsLoading(false)
    })

    const unsubAccounts = subscribeGlobalOperatives(
      false,
      (accounts) => {
        setGlobalAccounts(accounts)
        setSyncError(null)
      },
      (err) => {
        const message =
          err instanceof Error ? err.message : 'Unable to listen for global operative accounts.'
        setSyncError(message)
      }
    )

    return () => {
      unsubScores()
      unsubAccounts()
    }
  }, [fetchLeaderboard, user?.id])

  // Re-filter live snapshot whenever filters or real-time updates arrive
  useEffect(() => {
    if (!cloudRunSnapshot) return
    const merged = mergeAndFilterScores(cloudRunSnapshot, {
      timeRange: activeTimeRange,
      heroId: heroFilter,
      areaId: modeFilter,
      search: searchQuery,
      sortBy,
      currentUserId: user?.id,
      limit: 100
    })
    setLeaderboardData(merged)
    setCurrentPage(1)
  }, [cloudRunSnapshot, activeTimeRange, heroFilter, modeFilter, searchQuery, sortBy, user?.id])

  const getHeroName = (id: string) => heroes.find(h => h.id === id)?.name || id

  const filteredAccounts = globalAccounts.filter((acct) => {
    if (heroFilter !== 'all' && acct.favoriteHero !== heroFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      if (!acct.username.toLowerCase().includes(q)) return false
    }
    return true
  })

  const totalPages = Math.max(1, Math.ceil(leaderboardData.length / entriesPerPage))
  const startIndex = (currentPage - 1) * entriesPerPage
  const endIndex = Math.min(startIndex + entriesPerPage, leaderboardData.length)
  const paginatedData = leaderboardData.slice(startIndex, endIndex)

  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate)
    const diff = Date.now() - date.getTime()
    const days = Math.floor(diff / 86400000)
    const hours = Math.floor((diff % 86400000) / 3600000)

    if (days === 0) {
      return hours === 0 ? 'Just now' : `${hours}h ago`
    }
    if (days === 1) return '1 day ago'
    if (days < 7) return `${days} days ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="min-h-screen bg-slate-carbon text-white p-6">
      <header className="max-w-7xl mx-auto mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-4xl font-bold text-cyan-accent">LEADERBOARDS</h1>
            <Badge variant="success" size="sm">Global Live</Badge>
          </div>
          <p className="text-gray-400 mt-2">
            Cross-device global rankings &amp; operative accounts — Formula:{' '}
            <span className="text-white font-mono">S = 10t + 25c</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={fetchLeaderboard}
            disabled={isRefreshing}
          >
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </Button>
          <Button variant="primary" onClick={() => navigate('/play')}>
            ▶ Play New Run
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {syncError && (
          <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200 flex items-center justify-between gap-3">
            <span>Global cloud sync warning: {syncError}</span>
            <Button variant="secondary" onClick={fetchLeaderboard} className="text-xs px-3 py-1 shrink-0">
              Retry
            </Button>
          </div>
        )}
        {/* View Switcher & Mode Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={activeTab === 'runs' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('runs')}
            >
              Run Rankings ({leaderboardData.length})
            </Button>
            <Button
              variant={activeTab === 'accounts' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('accounts')}
            >
              Global Accounts ({globalAccounts.length})
            </Button>
          </div>
          {activeTab === 'runs' && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as ModeFilter, label: 'All Modes' },
                { id: 'campaign' as ModeFilter, label: 'Campaign & Endless' },
                { id: 'boss_rush' as ModeFilter, label: 'Boss Rush' },
                { id: 'daily_challenge' as ModeFilter, label: 'Daily Challenge' }
              ].map((option) => (
                <Button
                  key={option.id}
                  variant={modeFilter === option.id ? 'primary' : 'secondary'}
                  onClick={() => setModeFilter(option.id)}
                  className="text-xs px-3 py-1.5"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Filters and Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-gray-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-accent mb-2">
              {activeTab === 'runs' ? 'Time Range' : 'Global Roster'}
            </h3>
            {activeTab === 'runs' ? (
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'allTime' as TimeRange, label: 'All Time' },
                  { id: 'daily' as TimeRange, label: 'Daily' },
                  { id: 'weekly' as TimeRange, label: 'Weekly' },
                  { id: 'monthly' as TimeRange, label: 'Monthly' }
                ].map(range => (
                  <Button
                    key={range.id}
                    variant={activeTimeRange === range.id ? 'primary' : 'secondary'}
                    onClick={() => setActiveTimeRange(range.id)}
                    className="text-xs px-2.5 py-1"
                  >
                    {range.label}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-300 leading-relaxed">
                Showing {filteredAccounts.length} operative account{filteredAccounts.length === 1 ? '' : 's'} synced from all connected devices.
              </p>
            )}
          </Card>

          <Card className="bg-gray-900">
            <Select
              label={activeTab === 'runs' ? 'Filter by Hero' : 'Favorite Hero'}
              value={heroFilter}
              onChange={(e) => setHeroFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Heroes' },
                ...heroes.map(h => ({ value: h.id, label: h.name }))
              ]}
            />
          </Card>

          <Card className="bg-gray-900">
            <Select
              label="Sort Metric"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              options={[
                { value: 'final_score', label: 'Final Score' },
                { value: 'wave_reached', label: 'Wave Reached' },
                { value: 'survival_seconds', label: 'Survival Time' },
                { value: 'coins_collected', label: 'Coins Collected' }
              ]}
            />
          </Card>

          <Card className="bg-gray-900">
            <label className="block text-sm text-gray-400 mb-2">Search Operative</label>
            <input
              type="text"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-cyan-accent"
              placeholder="Search callsign..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Card>
        </div>

        {activeTab === 'runs' ? (
          <>
            {/* Leaderboard Runs Table */}
            <Card className="bg-gray-900 mb-6 overflow-x-auto">
              <div className="min-w-[700px]">
                <div className="grid grid-cols-12 gap-4 px-4 py-3 text-xs uppercase tracking-wider font-semibold text-gray-400 border-b border-gray-800">
                  <div className="col-span-4">Operative</div>
                  <div className="col-span-2">Hero</div>
                  <div className="col-span-2 text-right">Score</div>
                  <div className="col-span-1 text-right">Wave</div>
                  <div className="col-span-1 text-right">Time</div>
                  <div className="col-span-1 text-right">Coins</div>
                  <div className="col-span-1 text-right">Date</div>
                </div>

                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="text-4xl mb-3 animate-pulse">⏳</div>
                    <p className="text-gray-400">Loading global leaderboard telemetry...</p>
                  </div>
                ) : paginatedData.length > 0 ? (
                  <div className="divide-y divide-gray-800">
                    {paginatedData.map((entry, idx) => {
                      const rank = startIndex + idx + 1
                      const verifiedScore = calculateScoreFormula(
                        entry.survival_seconds,
                        entry.coins_collected
                      )

                      return (
                        <div
                          key={entry.id}
                          className={`grid grid-cols-12 gap-4 px-4 py-3 items-center ${
                            entry.isCurrentUser ? 'bg-cyan-accent/10 border-l-2 border-cyan-accent' : ''
                          }`}
                        >
                          <div className="col-span-4 flex items-center gap-2 min-w-0">
                            <span className="text-xs font-mono text-gray-500 w-7 shrink-0">
                              #{rank}
                            </span>
                            <span className="font-semibold text-white truncate">
                              {entry.player_name}
                            </span>
                            {entry.isCurrentUser && (
                              <Badge variant="primary" size="sm">You</Badge>
                            )}
                          </div>

                          <div className="col-span-2 text-sm text-gray-300 truncate">
                            {getHeroName(entry.hero_used)}
                          </div>

                          <div className="col-span-2 text-right">
                            <p className="font-bold text-hazard-gold tabular-nums">
                              {entry.final_score.toLocaleString()}
                            </p>
                            {verifiedScore !== entry.final_score && (
                              <p className="text-[11px] text-gray-500">
                                Calc: {verifiedScore.toLocaleString()}
                              </p>
                            )}
                          </div>

                          <div className="col-span-1 text-right font-semibold text-cyan-accent tabular-nums">
                            {entry.area_id === BOSS_RUSH_AREA_ID ? (
                              <span className="text-amber-300" title="Boss Rush Stage">
                                S{entry.wave_reached} Rush
                              </span>
                            ) : entry.area_id === DAILY_CHALLENGE_AREA_ID ? (
                              <span className="text-fuchsia-300" title="Daily Challenge Wave">
                                W{entry.wave_reached}
                                {entry.victory ? ' ★' : ''} Daily
                              </span>
                            ) : (
                              entry.wave_reached
                            )}
                          </div>

                          <div className="col-span-1 text-right text-sm text-gray-300 tabular-nums">
                            {entry.survival_seconds}s
                          </div>

                          <div className="col-span-1 text-right text-sm text-hazard-gold tabular-nums">
                            {entry.coins_collected}
                          </div>

                          <div className="col-span-1 text-right text-xs text-gray-400">
                            {formatDate(entry.created_at)}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <LeaderboardsEmptyState onPlayNow={() => navigate('/play')} />
                )}
              </div>
            </Card>

            {/* Pagination */}
            {leaderboardData.length > entriesPerPage && (
              <Card className="bg-gray-900 mb-8">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div className="text-sm text-gray-400">
                    Showing {startIndex + 1}–{endIndex} of {leaderboardData.length} entries
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <span className="px-4 py-2 bg-gray-800 rounded text-sm text-white">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </>
        ) : (
          /* Global Operative Accounts Table */
          <Card className="bg-gray-900 mb-6 overflow-x-auto">
            <div className="min-w-[780px]">
              <div className="grid grid-cols-12 gap-4 px-4 py-3 text-xs uppercase tracking-wider font-semibold text-gray-400 border-b border-gray-800">
                <div className="col-span-4">Operative Account</div>
                <div className="col-span-2">Favorite Hero</div>
                <div className="col-span-1 text-right">Level</div>
                <div className="col-span-2 text-right">Best Score</div>
                <div className="col-span-1 text-right">Wave</div>
                <div className="col-span-1 text-right">Coins</div>
                <div className="col-span-1 text-right">Active</div>
              </div>

              {filteredAccounts.length > 0 ? (
                <div className="divide-y divide-gray-800">
                  {filteredAccounts.map((acct, idx) => {
                    const isMe = Boolean(user?.id && acct.id === user.id)
                    return (
                      <div
                        key={acct.id}
                        className={`grid grid-cols-12 gap-4 px-4 py-3 items-center ${
                          isMe ? 'bg-cyan-accent/10 border-l-2 border-cyan-accent' : ''
                        }`}
                      >
                        <div className="col-span-4 flex items-center gap-2 min-w-0">
                          <span className="text-xs font-mono text-gray-500 w-7 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-white truncate">
                            {acct.username}
                          </span>
                          {isMe && (
                            <Badge variant="primary" size="sm">You</Badge>
                          )}
                          <Badge variant={acct.source === 'cloud' ? 'success' : 'secondary'} size="sm">
                            {acct.source === 'cloud' ? 'Cloud' : 'Local'}
                          </Badge>
                          {acct.status === 'suspended' && (
                            <Badge variant="danger" size="sm">Suspended</Badge>
                          )}
                        </div>

                        <div className="col-span-2 text-sm text-gray-300 truncate">
                          {getHeroName(acct.favoriteHero)}
                        </div>

                        <div className="col-span-1 text-right font-mono text-sm text-white tabular-nums">
                          Lv.{acct.level}
                        </div>

                        <div className="col-span-2 text-right font-bold text-hazard-gold tabular-nums">
                          {acct.highestScore.toLocaleString()}
                        </div>

                        <div className="col-span-1 text-right font-semibold text-cyan-accent tabular-nums">
                          W{acct.highestWave}
                        </div>

                        <div className="col-span-1 text-right text-sm text-amber-300 tabular-nums">
                          {acct.balance.toLocaleString()}
                        </div>

                        <div className="col-span-1 text-right text-xs text-gray-400">
                          {formatDate(acct.lastLoginAt)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400 text-sm">
                  No synced operative accounts match your filters yet. Sign in with Google to publish your operative profile globally!
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Score Formula Explanation */}
        <Card className="bg-gray-900">
          <h3 className="text-lg font-semibold text-cyan-accent mb-4">Scoring Formula</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-white mb-2 font-mono">S = 10t + 25c</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <span className="text-cyan-accent font-mono">t</span> = Survival duration in whole seconds (×10 pts/sec)
                </li>
                <li>
                  <span className="text-hazard-gold font-mono">c</span> = Swarm Coins collected (×25 pts/coin)
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Verification Example</h4>
              <p className="text-gray-400 text-sm mb-2">
                Survive 600 seconds and collect 400 coins:
              </p>
              <p className="text-white text-sm font-mono">
                S = 10 × 600 + 25 × 400 ={' '}
                <span className="text-hazard-gold font-bold">
                  {calculateScoreFormula(600, 400).toLocaleString()}
                </span>
              </p>
            </div>
          </div>
        </Card>
      </main>
    </div>
  )
}

export default LeaderboardsView
