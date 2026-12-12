import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Sparkles,
  Plus,
  Layers,
  Search,
  Filter,
  LayoutGrid,
  List,
  Columns,
  ArrowUpDown,
  BookOpen,
  Film,
  Music,
  MapPin,
  Image,
  Tv,
  Compass,
  Clock
} from 'lucide-react';
import { useCanonStore } from '../store/useCanonStore';
import { useStore } from '../store/useStore';
import { CanonCard } from '../components/canon/CanonCard';
import { CanonEntryEditorModal } from '../components/canon/CanonEntryEditorModal';
import { TierManagerModal } from '../components/canon/TierManagerModal';
import { ArtifactPickerModal } from '../components/ui/ArtifactPickerModal';
import clsx from 'clsx';

const CULTURAL_CATEGORIES = [
  'all',
  'Films',
  'Books',
  'Television',
  'Architecture',
  'Places',
  'Music',
  'Visual Arts',
  'Design',
  'Photography'
];

export function PersonalCanon() {
  const {
    entries,
    tiers,
    loadCanon,
    isLoaded,
    isLoading,
    isCanonModalOpen,
    editingEntry,
    editingArtifact,
    closeCanonEditor,
    isTierManagerOpen,
    openTierManager,
    closeTierManager,
    openCanonEditor,
    activeTierFilter,
    activeCategoryFilter,
    searchQuery,
    sortOption,
    activeLayout,
    setActiveTierFilter,
    setActiveCategoryFilter,
    setSearchQuery,
    setSortOption,
    setActiveLayout,
    reorderEntriesWithinTier
  } = useCanonStore();

  const [isPickerOpen, setIsPickerOpen] = useState(false);

  useEffect(() => {
    loadCanon();
  }, [loadCanon]);

  // Derived counts
  const totalEntries = entries.length;
  const configuredTiersCount = tiers.length;
  const recentEntry = entries[0];

  // Filtering entries
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      // Tier filter
      if (activeTierFilter !== 'all' && entry.tierId !== activeTierFilter) {
        return false;
      }

      // Category filter
      if (activeCategoryFilter !== 'all') {
        const cat = (entry.artifact?.category || entry.artifact?.type || '').toLowerCase();
        const target = activeCategoryFilter.toLowerCase();
        if (!cat.includes(target) && !target.includes(cat)) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const title = (entry.artifact?.title || '').toLowerCase();
        const creator = (entry.artifact?.creator || '').toLowerCase();
        const desc = (entry.artifact?.description || '').toLowerCase();
        const tags = Array.isArray(entry.artifact?.tags) ? entry.artifact.tags.join(' ').toLowerCase() : '';
        return title.includes(q) || creator.includes(q) || desc.includes(q) || tags.includes(q);
      }

      return true;
    });
  }, [entries, activeTierFilter, activeCategoryFilter, searchQuery]);

  // Sorting entries
  const sortedEntries = useMemo(() => {
    const list = [...filteredEntries];

    switch (sortOption) {
      case 'date_added_desc':
        return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'date_added_asc':
        return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'title_asc':
        return list.sort((a, b) => (a.artifact?.title || '').localeCompare(b.artifact?.title || ''));
      case 'title_desc':
        return list.sort((a, b) => (b.artifact?.title || '').localeCompare(a.artifact?.title || ''));
      case 'rank':
      default:
        return list.sort((a, b) => (a.personalRank || 0) - (b.personalRank || 0));
    }
  }, [filteredEntries, sortOption]);

  const activeTierObj = tiers.find((t) => t.id === activeTierFilter);

  // Reorder handlers
  const handleMoveRank = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedEntries.length) return;

    const list = [...sortedEntries];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    const reorderedIds = list.map((e) => e.id);
    await reorderEntriesWithinTier(activeTierFilter !== 'all' ? activeTierFilter : '', reorderedIds);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-6 md:px-12 py-10 md:py-16 min-h-screen flex flex-col">
      {/* 1. Editorial Page Masthead */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--theme-border-subtle)] pb-8">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-amber-500 font-semibold mb-2">
              <Crown className="w-3.5 h-3.5" />
              <span>Personal Cultural Universe</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-serif font-light tracking-tight text-[var(--theme-text-primary)]">
              Personal Canon
            </h1>
            <p className="text-sm md:text-base text-[var(--theme-text-secondary)] font-serif italic mt-2 max-w-2xl font-light leading-relaxed">
              "Not everything you collect becomes part of your canon. Your canon is what stays with you."
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={openTierManager}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] text-xs font-medium text-[var(--theme-text-primary)] transition-all cursor-pointer shadow-xs"
              title="Customize Tiers"
            >
              <Layers className="w-4 h-4 text-amber-500" />
              <span>Manage Tiers</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs tracking-wide transition-all shadow-md hover:shadow-amber-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Canon</span>
            </button>
          </div>
        </div>

        {/* Overview Stats Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs text-[var(--theme-text-secondary)]">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[var(--theme-text-primary)]">{totalEntries}</span>
              <span>Canon Works</span>
            </div>
            <span className="opacity-30">•</span>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[var(--theme-text-primary)]">{configuredTiersCount}</span>
              <span>Hierarchy Tiers</span>
            </div>
            {recentEntry && recentEntry.artifact?.title && (
              <>
                <span className="opacity-30">•</span>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>Recently added: <strong className="text-[var(--theme-text-primary)]">{recentEntry.artifact.title}</strong></span>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.header>

      {/* 2. Tier Navigation Bar */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 border-b border-[var(--theme-border-subtle)] no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTierFilter('all')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
            activeTierFilter === 'all'
              ? 'bg-amber-500 text-black shadow-sm font-bold'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <span>All Tiers</span>
          <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTierFilter === 'all' ? 'bg-black/20 text-black' : 'bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)]')}>
            {totalEntries}
          </span>
        </button>

        {tiers.map((tier) => {
          const isSelected = activeTierFilter === tier.id;
          const tierColor = tier.color || '#F59E0B';
          const tierCount = entries.filter((e) => e.tierId === tier.id).length;

          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => setActiveTierFilter(tier.id)}
              className={clsx(
                'flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
                isSelected
                  ? 'bg-amber-500 text-black shadow-sm font-bold'
                  : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
              )}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: isSelected ? '#000000' : tierColor }}
              />
              <span>{tier.name}</span>
              <span
                className={clsx(
                  'px-1.5 py-0.2 rounded-full text-[10px]',
                  isSelected ? 'bg-black/20 text-black' : 'bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)]'
                )}
              >
                {tierCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Tier Banner Description (if filtered by a specific tier) */}
      {activeTierObj && (
        <div className="mb-6 p-4 rounded-2xl bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] flex items-start gap-3">
          <span
            className="w-3 h-3 rounded-full shrink-0 mt-1"
            style={{ backgroundColor: activeTierObj.color || '#F59E0B' }}
          />
          <div>
            <h3 className="text-sm font-bold text-[var(--theme-text-primary)]">
              {activeTierObj.name}
            </h3>
            <p className="text-xs text-[var(--theme-text-secondary)] mt-0.5 leading-relaxed">
              {activeTierObj.description || "Custom personal cultural tier."}
            </p>
          </div>
        </div>
      )}

      {/* 3. Controls & Filter Bar */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--theme-surface-subtle)] p-3 rounded-2xl border border-[var(--theme-border-subtle)]">
        {/* Left: Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--theme-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search titles, creators, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--theme-text-primary)] placeholder-[var(--theme-text-secondary)] focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        {/* Right: Category filter & Sort & Layout */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Category Dropdown */}
          <div className="flex items-center gap-1.5 text-xs text-[var(--theme-text-secondary)]">
            <Filter className="w-3.5 h-3.5" />
            <select
              value={activeCategoryFilter}
              onChange={(e) => setActiveCategoryFilter(e.target.value)}
              className="bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] outline-none"
            >
              {CULTURAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 text-xs text-[var(--theme-text-secondary)]">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] outline-none"
            >
              <option value="rank">Manual Rank / Order</option>
              <option value="date_added_desc">Date Added (Newest)</option>
              <option value="date_added_asc">Date Added (Oldest)</option>
              <option value="title_asc">Title (A – Z)</option>
              <option value="title_desc">Title (Z – A)</option>
            </select>
          </div>

          {/* Layout Switcher */}
          <div className="flex items-center p-0.5 rounded-xl bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveLayout('grid')}
              className={clsx(
                'p-1.5 rounded-lg transition-colors cursor-pointer',
                activeLayout === 'grid' ? 'bg-amber-500 text-black' : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]'
              )}
              title="Grid Layout"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveLayout('editorial')}
              className={clsx(
                'p-1.5 rounded-lg transition-colors cursor-pointer',
                activeLayout === 'editorial' ? 'bg-amber-500 text-black' : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]'
              )}
              title="Editorial List Layout"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveLayout('minimal')}
              className={clsx(
                'p-1.5 rounded-lg transition-colors cursor-pointer',
                activeLayout === 'minimal' ? 'bg-amber-500 text-black' : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]'
              )}
              title="Minimal Layout"
            >
              <Columns className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Artifact-Led Display Grid / List */}
      <div className="flex-1">
        {sortedEntries.length === 0 ? (
          /* Empty State */
          <div className="text-center py-20 px-6 rounded-3xl border border-dashed border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)]">
            <Crown className="w-12 h-12 text-amber-500 mx-auto mb-4 opacity-40" />
            <h3 className="text-base font-serif font-semibold text-[var(--theme-text-primary)]">
              {activeTierObj
                ? `No works in ${activeTierObj.name} yet`
                : 'Your Personal Canon is waiting for its first work'}
            </h3>
            <p className="text-xs text-[var(--theme-text-secondary)] max-w-md mx-auto mt-1 leading-relaxed">
              {searchQuery || activeCategoryFilter !== 'all'
                ? 'No canon works match your active filters. Try broadening your query.'
                : 'Induct the cultural works that matter most to you across films, books, architecture, and music.'}
            </p>

            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs transition-all shadow-md hover:shadow-amber-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Artifact</span>
            </button>
          </div>
        ) : (
          /* Artifacts View */
          <div
            className={clsx(
              activeLayout === 'grid' && 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5',
              activeLayout === 'editorial' && 'space-y-3',
              activeLayout === 'minimal' && 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3'
            )}
          >
            {sortedEntries.map((entry, idx) => (
              <CanonCard
                key={entry.id}
                entry={entry}
                layout={activeLayout}
                onMoveUp={sortOption === 'rank' ? () => handleMoveRank(idx, 'up') : undefined}
                onMoveDown={sortOption === 'rank' ? () => handleMoveRank(idx, 'down') : undefined}
                canMoveUp={idx > 0}
                canMoveDown={idx < sortedEntries.length - 1}
              />
            ))}
          </div>
        )}
      </div>

      {/* 5. Modals & Pickers */}
      <CanonEntryEditorModal
        isOpen={isCanonModalOpen}
        onClose={closeCanonEditor}
        entry={editingEntry}
        artifact={editingArtifact}
      />

      <TierManagerModal
        isOpen={isTierManagerOpen}
        onClose={closeTierManager}
      />

      <ArtifactPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        title="Add to Personal Canon"
        onSelect={(artifact) => {
          setIsPickerOpen(false);
          openCanonEditor(artifact);
        }}
      />
    </div>
  );
}

export default PersonalCanon;
