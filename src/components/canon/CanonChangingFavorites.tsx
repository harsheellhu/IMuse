import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, History, ArrowRight, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { useCanonStore } from '../../store/useCanonStore';
import { useStore } from '../../store/useStore';
import { OptimizedImage } from '../ui/OptimizedImage';
import clsx from 'clsx';

export function CanonChangingFavorites() {
  const { history, loadHistory } = useCanonStore();
  const { openViewer } = useStore();

  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (history.length > 0 && selectedYear === null) {
      setSelectedYear(history[0].year);
    }
  }, [history, selectedYear]);

  if (history.length === 0) {
    return (
      <div className="py-20 text-center border border-dashed border-border-subtle rounded-3xl bg-surface/20 space-y-4">
        <History className="w-12 h-12 text-accent-primary mx-auto opacity-40" />
        <h3 className="font-serif text-2xl text-text-primary">No Recorded History Snapshots</h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto font-light">
          As you induct works and refine tiers over time, genuine dated snapshots will be recorded here.
        </p>
      </div>
    );
  }

  const activeGroup = history.find((g) => g.year === selectedYear) || history[0];

  return (
    <div className="space-y-10">
      {/* Editorial Introduction */}
      <div className="p-6 md:p-8 rounded-3xl bg-surface/40 border border-border-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-accent-primary font-semibold flex items-center gap-1.5 mb-1">
            <History className="w-3.5 h-3.5" /> Historical Canon Evolution
          </span>
          <h2 className="font-serif text-3xl text-text-primary font-light">
            Changing Favorites
          </h2>
          <p className="text-xs text-text-secondary font-light mt-1 max-w-xl leading-relaxed">
            Your cultural canon evolves as your taste matures. Compare your inductees and tier shifts across genuine historical recording periods.
          </p>
        </div>

        {/* Year Selector Tabs */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-surface border border-border-subtle shrink-0">
          {history.map((g) => {
            const isSelected = (selectedYear || history[0].year) === g.year;
            return (
              <button
                key={g.year}
                type="button"
                onClick={() => setSelectedYear(g.year)}
                className={clsx(
                  'px-4 py-2 rounded-xl text-xs font-serif font-medium transition-all cursor-pointer',
                  isSelected
                    ? 'bg-text-primary text-bg-base font-bold shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Canon in {g.year}
              </button>
            );
          })}
        </div>
      </div>

      {/* Snapshot Details for Active Year */}
      {activeGroup && (
        <div className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-border-subtle pb-4">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl font-light text-text-primary">
                Year {activeGroup.year} Archive
              </span>
              <span className="text-xs text-text-muted">
                ({activeGroup.events.length} recorded changes)
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs text-text-secondary font-mono">
              <span>{activeGroup.inductionsCount} Inductions</span>
              {activeGroup.tierChangesCount > 0 && (
                <span>{activeGroup.tierChangesCount} Tier Shifts</span>
              )}
            </div>
          </div>

          {/* Timeline of Recorded Events */}
          <div className="space-y-4">
            {activeGroup.events.map((ev) => {
              const isInducted = ev.action === 'inducted';
              const isTierChanged = ev.action === 'tier_changed';

              return (
                <div
                  key={ev.id}
                  className="p-5 rounded-2xl border border-border-subtle bg-surface/50 hover:bg-surface/80 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group cursor-pointer"
                  onClick={() =>
                    openViewer({
                      id: ev.content_id,
                      type: (ev.type as any) || 'post',
                      data: {
                        id: ev.content_id,
                        title: ev.title,
                        imageUrl: ev.image_url,
                        category: ev.category,
                        creator: ev.creator,
                        type: ev.type
                      }
                    })
                  }
                >
                  {/* Left: Thumbnail & Content */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-bg-secondary shrink-0 border border-border-subtle/80 shadow-xs">
                      <OptimizedImage
                        src={ev.image_url}
                        alt={ev.title}
                        className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] uppercase tracking-widest text-accent-primary font-medium">
                          {ev.category || ev.type}
                        </span>
                        <span className="text-text-muted text-[10px]">·</span>
                        <span className="text-[11px] text-text-muted font-mono">
                          {new Date(ev.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      <h4 className="font-serif text-lg font-medium text-text-primary truncate group-hover:text-accent-primary transition-colors">
                        {ev.title}
                      </h4>

                      {ev.creator && (
                        <p className="text-xs text-text-secondary font-light truncate">
                          {ev.creator}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Action & Tier Badge */}
                  <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
                    {isInducted && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-secondary">Inducted into</span>
                        {ev.new_tier_name && (
                          <span
                            className="px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md"
                            style={{
                              backgroundColor: `${ev.new_tier_color || '#F59E0B'}20`,
                              color: ev.new_tier_color || '#F59E0B',
                              border: `1px solid ${ev.new_tier_color || '#F59E0B'}40`
                            }}
                          >
                            {ev.new_tier_name}
                          </span>
                        )}
                      </div>
                    )}

                    {isTierChanged && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-text-muted">Elevated from</span>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                          style={{
                            backgroundColor: `${ev.previous_tier_color || '#8B5CF6'}15`,
                            color: ev.previous_tier_color || '#8B5CF6'
                          }}
                        >
                          {ev.previous_tier_name || 'Previous Tier'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-text-muted" />
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${ev.new_tier_color || '#F59E0B'}25`,
                            color: ev.new_tier_color || '#F59E0B'
                          }}
                        >
                          {ev.new_tier_name || 'New Tier'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
