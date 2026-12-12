import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Sparkles, Filter, Search, Plus, Layers, ArrowRight, Quote } from 'lucide-react';
import { useCanonStore } from '../../store/useCanonStore';
import { useStore } from '../../store/useStore';
import { CanonCard } from './CanonCard';
import { OptimizedImage } from '../ui/OptimizedImage';
import { ArtifactPickerModal } from '../ui/ArtifactPickerModal';
import clsx from 'clsx';

export function CanonHallOfFame() {
  const {
    entries,
    tiers,
    activeTierFilter,
    activeCategoryFilter,
    searchQuery,
    setActiveTierFilter,
    setActiveCategoryFilter,
    setSearchQuery,
    openCanonEditor,
    openTierManager
  } = useCanonStore();

  const { openViewer } = useStore();
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  // Identify featured centerpiece
  const featuredEntry = entries.find((e) => e.isFeatured) || entries[0];

  // Available categories
  const categories = ['all', 'Film', 'Literature', 'Visual', 'Travel', 'Place', 'Architecture', 'Music', 'TV'];

  // Filtering
  const filteredEntries = entries.filter((entry) => {
    // Tier filter
    if (activeTierFilter !== 'all' && entry.tierId !== activeTierFilter) {
      return false;
    }

    // Category filter
    if (activeCategoryFilter !== 'all') {
      const cat = entry.artifact.category || entry.artifact.type;
      if (!cat.toLowerCase().includes(activeCategoryFilter.toLowerCase())) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const title = (entry.artifact.title || '').toLowerCase();
      const creator = (entry.artifact.creator || '').toLowerCase();
      const desc = (entry.artifact.description || '').toLowerCase();
      const why = (entry.reflection?.whyItMatters || '').toLowerCase();
      return title.includes(q) || creator.includes(q) || desc.includes(q) || why.includes(q);
    }

    return true;
  });

  // Group by tier if viewing 'all' tiers and no search active
  const isTierGrouped = activeTierFilter === 'all' && !searchQuery.trim();

  const handleInductArtifact = (artifact: any) => {
    openCanonEditor(artifact);
  };

  return (
    <div className="space-y-16">
      {/* Featured Centerpiece Hero Showcase (if available and no filter active) */}
      {featuredEntry && activeTierFilter === 'all' && activeCategoryFilter === 'all' && !searchQuery.trim() && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-3xl overflow-hidden border border-border-subtle bg-surface/30 shadow-2xl group cursor-pointer"
          onClick={() =>
            openViewer({
              id: featuredEntry.artifact.id,
              type: (featuredEntry.artifact.type as any) || 'post',
              data: featuredEntry.artifact
            })
          }
        >
          {/* Ambient Blurred Background of Artwork */}
          <div
            className="absolute inset-0 opacity-20 dark:opacity-25 blur-3xl scale-125 pointer-events-none transition-transform duration-1000 group-hover:scale-130"
            style={{
              backgroundImage: `url(${featuredEntry.artifact.imageUrl || featuredEntry.artifact.coverImage || featuredEntry.artifact.posterImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          />

          <div className="relative z-10 p-8 md:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left 5 Cols: Large Artwork */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[360px] aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative">
                <OptimizedImage
                  src={featuredEntry.artifact.imageUrl || featuredEntry.artifact.coverImage || featuredEntry.artifact.posterImage}
                  alt={featuredEntry.artifact.title}
                  optimizeOptions={{ width: 800, quality: 85, format: 'webp' }}
                  className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
                />
              </div>
            </div>

            {/* Right 7 Cols: Editorial Reflections & Details */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <Crown className="w-3.5 h-3.5" /> Canon Centerpiece
                </span>
                {featuredEntry.tier && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md"
                    style={{
                      backgroundColor: `${featuredEntry.tier.color}20`,
                      color: featuredEntry.tier.color,
                      borderColor: `${featuredEntry.tier.color}40`,
                      borderWidth: '1px'
                    }}
                  >
                    {featuredEntry.tier.name}
                  </span>
                )}
                <span className="text-xs uppercase tracking-widest text-text-muted">
                  {featuredEntry.artifact.category || featuredEntry.artifact.type}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-3xl md:text-5xl font-light text-text-primary tracking-tight leading-tight group-hover:text-accent-primary transition-colors">
                  {featuredEntry.artifact.title}
                </h2>
                {featuredEntry.artifact.creator && (
                  <p className="text-sm md:text-base text-text-secondary font-light mt-1">
                    {featuredEntry.artifact.creator}
                  </p>
                )}
              </div>

              {/* Reflection Excerpt */}
              {featuredEntry.reflection?.whyItMatters && (
                <div className="border-l-2 border-accent-primary/60 pl-4 py-1">
                  <p className="font-serif italic text-base md:text-lg text-text-secondary/90 leading-relaxed font-light">
                    "{featuredEntry.reflection.whyItMatters}"
                  </p>
                </div>
              )}

              {/* Private Quote Excerpt */}
              {featuredEntry.reflection?.privateQuotes && featuredEntry.reflection.privateQuotes.length > 0 && (
                <div className="flex items-start gap-2.5 text-xs text-text-muted italic bg-surface/50 p-3 rounded-xl border border-border-subtle max-w-xl">
                  <Quote className="w-4 h-4 text-accent-primary shrink-0 mt-0.5" />
                  <div>
                    <span>"{featuredEntry.reflection.privateQuotes[0].quote}"</span>
                    {featuredEntry.reflection.privateQuotes[0].source && (
                      <span className="block text-[11px] text-text-secondary not-italic mt-0.5">
                        — {featuredEntry.reflection.privateQuotes[0].source}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-4 flex-wrap">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCanonEditor(featuredEntry);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer shadow-sm flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Reflect & Evaluate</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openViewer({
                      id: featuredEntry.artifact.id,
                      type: (featuredEntry.artifact.type as any) || 'post',
                      data: featuredEntry.artifact
                    })
                  }
                  className="px-4 py-2.5 rounded-xl bg-surface border border-border-subtle text-xs text-text-primary hover:border-text-primary/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Explore Universe</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Filter & Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search across your canon by title, creator, or reflection..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-surface/70 border border-border-subtle rounded-xl text-xs text-text-primary outline-none focus:border-accent-primary transition-colors placeholder:text-text-muted/60"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 self-end md:self-auto">
            <button
              type="button"
              onClick={openTierManager}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs bg-surface border border-border-subtle hover:border-text-primary/40 text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Manage Tiers</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Induct Artifact</span>
            </button>
          </div>
        </div>

        {/* Tier Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          <button
            type="button"
            onClick={() => setActiveTierFilter('all')}
            className={clsx(
              'px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer',
              activeTierFilter === 'all'
                ? 'bg-text-primary text-bg-base font-semibold shadow-xs'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border-subtle'
            )}
          >
            All Tiers ({entries.length})
          </button>

          {tiers.map((t) => {
            const count = entries.filter((e) => e.tierId === t.id).length;
            const isSelected = activeTierFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTierFilter(t.id)}
                className={clsx(
                  'px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5',
                  isSelected
                    ? 'font-semibold shadow-xs'
                    : 'bg-surface text-text-secondary hover:text-text-primary border border-border-subtle'
                )}
                style={
                  isSelected
                    ? {
                        backgroundColor: t.color,
                        color: '#000000'
                      }
                    : undefined
                }
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: t.color || '#F59E0B' }}
                />
                <span>{t.name}</span>
                <span className="opacity-70 text-[10px]">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-0.5">
          {categories.map((cat) => {
            const isSelected = activeCategoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategoryFilter(cat)}
                className={clsx(
                  'px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer capitalize',
                  isSelected
                    ? 'bg-text-primary/10 text-text-primary font-semibold border border-text-primary/30'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Either Tier-Grouped or Unified */}
      {filteredEntries.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-border-subtle rounded-3xl bg-surface/20 space-y-4">
          <Sparkles className="w-10 h-10 text-accent-primary mx-auto opacity-40" />
          <h3 className="font-serif text-2xl text-text-primary">No artifacts match your canon filter</h3>
          <p className="text-xs text-text-secondary max-w-sm mx-auto font-light">
            Try adjusting your tier, category, or search filters, or induct an artifact into your canon.
          </p>
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
          >
            Browse Library to Induct
          </button>
        </div>
      ) : isTierGrouped ? (
        /* TIER-GROUPED SECTIONS */
        <div className="space-y-16">
          {tiers.map((tier) => {
            const tierEntries = filteredEntries.filter((e) => e.tierId === tier.id);
            if (tierEntries.length === 0) return null;

            return (
              <section key={tier.id} className="space-y-6">
                {/* Section Header */}
                <div className="flex items-baseline justify-between border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: tier.color || '#F59E0B' }}
                    />
                    <div>
                      <h3 className="font-serif text-2xl text-text-primary font-light">
                        {tier.name}
                      </h3>
                      <p className="text-xs text-text-secondary font-light mt-0.5">
                        {tier.description}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-text-muted font-mono">
                    {tierEntries.length} {tierEntries.length === 1 ? 'work' : 'works'}
                  </span>
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {tierEntries.map((entry) => (
                    <CanonCard key={entry.id} entry={entry} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* UNIFIED GRID (when filtered by tier, category, or search) */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredEntries.map((entry) => (
            <CanonCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      {/* Artifact Picker Modal */}
      {isPickerOpen && (
        <ArtifactPickerModal
          isOpen={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          onSelect={(art) => {
            setIsPickerOpen(false);
            handleInductArtifact(art);
          }}
          title="Induct Artifact into Personal Canon"
        />
      )}
    </div>
  );
}
