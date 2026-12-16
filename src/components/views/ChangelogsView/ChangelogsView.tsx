import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSupabase } from '../../../hooks/useSupabase'
import {
  CHANGELOG_CATEGORIES,
  CHANGELOG_CATEGORY_LABELS,
  CHANGELOG_RELEASES,
  filterChangelogReleases,
  getLastSeenChangelogId,
  markChangelogSeen,
  type ChangelogCategory
} from '../../../config/changelogs'

const CATEGORY_TEXT_COLORS: Record<ChangelogCategory, string> = {
  modes: 'text-fuchsia-300',
  gear: 'text-amber-300',
  balance: 'text-emerald-300',
  systems: 'text-sky-300'
}

export function ChangelogsView() {
  const navigate = useNavigate()
  const { user } = useSupabase()

  const [selectedCategory, setSelectedCategory] = useState<'all' | ChangelogCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [previouslySeenId] = useState<string | null>(() => getLastSeenChangelogId(user?.id))

  useEffect(() => {
    markChangelogSeen(user?.id)
  }, [user?.id])

  const unreadBoundaryIndex = useMemo(() => {
    if (!previouslySeenId) return 1
    const idx = CHANGELOG_RELEASES.findIndex((release) => release.id === previouslySeenId)
    return idx === -1 ? CHANGELOG_RELEASES.length : idx
  }, [previouslySeenId])

  const filteredReleases = useMemo(
    () => filterChangelogReleases(CHANGELOG_RELEASES, selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  )

  const totalVisibleChanges = useMemo(
    () => filteredReleases.reduce((sum, entry) => sum + entry.matchingChanges.length, 0),
    [filteredReleases]
  )

  const handleJumpToRelease = (releaseId: string) => {
    const el = document.getElementById(`release-${releaseId}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0E1630] via-[#0B0F19] to-[#080C15] text-white px-4 sm:px-8 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto">
        {/* Top Bar & Title */}
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/hq')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 hover:text-sky-200 transition-colors cursor-pointer mb-3"
            >
              <span aria-hidden="true">←</span>
              <span>Back to HQ</span>
            </button>
            <h1 className="font-display font-black text-3xl sm:text-5xl tracking-tight text-white [text-wrap:balance]">
              Patch Notes &amp; Changelogs
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Every major mode, weapon system, balance adjustment, and quality-of-life update shipped to Swarm Protocol.
            </p>
          </div>

          <div className="text-xs sm:text-sm text-slate-300 font-medium tabular-nums shrink-0">
            Latest {CHANGELOG_RELEASES[0].version} · {CHANGELOG_RELEASES[0].date} · {CHANGELOG_RELEASES.length} Releases
          </div>
        </header>

        {/* Filter Bar */}
        <section
          aria-label="Filter updates"
          className="mb-8 rounded-2xl bg-[#111936]/90 border border-white/10 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
        >
          <div
            role="tablist"
            aria-label="Update categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {CHANGELOG_CATEGORIES.map((category) => {
              const active = selectedCategory === category.id
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-400/20 text-sky-200 border border-sky-300/45'
                      : 'text-slate-300 hover:text-white hover:bg-white/6 border border-transparent'
                  }`}
                >
                  {category.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 w-full lg:w-auto">
            <label htmlFor="changelog-search" className="sr-only">
              Search updates
            </label>
            <input
              id="changelog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modes, weapons, bosses..."
              className="w-full lg:w-72 rounded-xl bg-slate-950/75 border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-300/60"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </section>

        {/* Main Workspace: Release Index Rail + Chronological Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          {/* Desktop Version Index */}
          <aside className="hidden lg:block sticky top-24 rounded-2xl bg-[#101834]/80 border border-white/10 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Release History
            </h2>
            <nav aria-label="Changelog versions" className="space-y-1.5">
              {CHANGELOG_RELEASES.map((release, index) => {
                const isUnread = index < unreadBoundaryIndex
                const isVisible = filteredReleases.some((item) => item.release.id === release.id)
                return (
                  <button
                    key={release.id}
                    type="button"
                    disabled={!isVisible}
                    onClick={() => handleJumpToRelease(release.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                      isVisible
                        ? 'hover:bg-white/8 text-slate-200 cursor-pointer'
                        : 'text-slate-500 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="font-bold text-white">{release.version}</span>
                      <span className={isUnread ? 'text-sky-300 font-semibold' : 'text-slate-400'}>
                        {isUnread ? 'New' : release.date}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{release.title}</p>
                  </button>
                )
              })}
            </nav>
            <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-400 tabular-nums">
              Showing {totalVisibleChanges} update{totalVisibleChanges === 1 ? '' : 's'}
            </div>
          </aside>

          {/* Releases Timeline */}
          <div className="space-y-6">
            {filteredReleases.length === 0 ? (
              <div className="rounded-3xl bg-[#111936]/90 border border-white/10 p-8 sm:p-10 text-center">
                <h2 className="font-display font-bold text-xl text-white">No matching updates found</h2>
                <p className="mt-2 text-sm text-slate-300">
                  Try clearing your search filter or switching back to All Updates.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setSearchQuery('')
                  }}
                  className="mt-5 px-4 py-2 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/45 text-sm font-semibold text-sky-100 whitespace-nowrap cursor-pointer transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredReleases.map(({ release, matchingChanges }, idx) => {
                const originalIndex = CHANGELOG_RELEASES.findIndex((item) => item.id === release.id)
                const isLatest = originalIndex === 0
                const isUnread = originalIndex !== -1 && originalIndex < unreadBoundaryIndex

                return (
                  <article
                    key={release.id}
                    id={`release-${release.id}`}
                    className={`rounded-3xl border p-5 sm:p-7 scroll-mt-24 transition-colors ${
                      isLatest
                        ? 'bg-[#152044]/95 border-sky-300/40 shadow-[0_14px_38px_rgba(0,0,0,0.42)]'
                        : 'bg-[#101834]/90 border-white/12 shadow-[0_10px_28px_rgba(0,0,0,0.32)]'
                    }`}
                  >
                    {/* Unboxed Clean Metadata Header */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-white/10">
                      <div className="text-xs sm:text-sm font-semibold tabular-nums text-slate-300">
                        <span className="text-sky-300 font-bold">{release.version}</span>
                        <span className="mx-2 text-slate-500">·</span>
                        <span>{release.date}</span>
                        <span className="mx-2 text-slate-500">·</span>
                        <span>
                          {matchingChanges.length} change{matchingChanges.length === 1 ? '' : 's'}
                        </span>
                        {(isLatest || isUnread) && (
                          <>
                            <span className="mx-2 text-slate-500">·</span>
                            <span className="text-emerald-300 font-bold">
                              {isLatest ? 'Latest Build' : 'New'}
                            </span>
                          </>
                        )}
                      </div>

                      {idx === 0 && isLatest && (
                        <button
                          type="button"
                          onClick={() => navigate('/play?mode=daily_challenge')}
                          className="text-xs sm:text-sm font-semibold text-fuchsia-300 hover:text-fuchsia-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          Try Daily Challenge →
                        </button>
                      )}
                    </div>

                    <h2 className="mt-4 font-display font-extrabold text-xl sm:text-2xl text-white leading-snug">
                      {release.title}
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-slate-200 leading-relaxed">
                      {release.summary}
                    </p>

                    {/* Key Highlights */}
                    {selectedCategory === 'all' && !searchQuery.trim() && (
                      <div className="mt-5 rounded-2xl bg-slate-950/55 border border-white/8 p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                          Release Highlights
                        </h3>
                        <ul className="space-y-1.5 text-sm text-slate-200">
                          {release.highlights.map((highlight) => (
                            <li key={highlight} className="flex items-start gap-2.5 leading-snug">
                              <span className="text-sky-300 font-bold select-none" aria-hidden="true">
                                •
                              </span>
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Detailed Patch Notes */}
                    <div className="mt-5 divide-y divide-white/8">
                      {matchingChanges.map((change) => (
                        <div key={`${release.id}-${change.summary}`} className="py-3.5 first:pt-1 last:pb-0">
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                            <h3 className="text-sm sm:text-base font-bold text-white">
                              {change.summary}
                            </h3>
                            <span
                              className={`text-xs font-semibold whitespace-nowrap shrink-0 ${CATEGORY_TEXT_COLORS[change.category]}`}
                            >
                              {CHANGELOG_CATEGORY_LABELS[change.category]}
                            </span>
                          </div>
                          {change.detail && (
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                              {change.detail}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ChangelogsView
