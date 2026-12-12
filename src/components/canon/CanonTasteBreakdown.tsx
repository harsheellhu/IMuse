import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { PieChart, BarChart3, Clock, Users, Sparkles, Palette, Layers, Award } from 'lucide-react';
import { useCanonStore } from '../../store/useCanonStore';
import clsx from 'clsx';

export function CanonTasteBreakdown() {
  const { stats, loadStats, entries } = useCanonStore();

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (!stats || stats.totalEntries === 0) {
    return (
      <div className="py-20 text-center border border-dashed border-border-subtle rounded-3xl bg-surface/20 space-y-4">
        <BarChart3 className="w-12 h-12 text-accent-primary mx-auto opacity-40" />
        <h3 className="font-serif text-2xl text-text-primary">Not Enough Canon Data Yet</h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto font-light">
          Induct and evaluate more cultural artifacts into your canon to generate your visual taste breakdown.
        </p>
      </div>
    );
  }

  const { totalEntries, categories, tiers, dimensions, creators, decades } = stats;

  return (
    <div className="space-y-12">
      {/* Top Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-surface/50 border border-border-subtle space-y-1">
          <span className="text-[10px] uppercase tracking-widest text-text-muted font-semibold block">
            Canon Depth
          </span>
          <div className="font-serif text-3xl md:text-4xl text-text-primary font-light">
            {totalEntries}
          </div>
          <p className="text-[11px] text-text-secondary font-light">Curated artifacts</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface/50 border border-border-subtle space-y-1">
          <span className="text-[10px] uppercase tracking-widest text-text-muted font-semibold block">
            Cultural Fields
          </span>
          <div className="font-serif text-3xl md:text-4xl text-accent-primary font-light">
            {categories.length}
          </div>
          <p className="text-[11px] text-text-secondary font-light">Distinct categories</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface/50 border border-border-subtle space-y-1">
          <span className="text-[10px] uppercase tracking-widest text-text-muted font-semibold block">
            Evaluations
          </span>
          <div className="font-serif text-3xl md:text-4xl text-emerald-400 font-light">
            {dimensions.length}
          </div>
          <p className="text-[11px] text-text-secondary font-light">Active dimensions</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface/50 border border-border-subtle space-y-1">
          <span className="text-[10px] uppercase tracking-widest text-text-muted font-semibold block">
            Eras Spanned
          </span>
          <div className="font-serif text-3xl md:text-4xl text-amber-400 font-light">
            {decades.length > 0 ? decades.length : '—'}
          </div>
          <p className="text-[11px] text-text-secondary font-light">Decades represented</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 1. Category Distribution */}
        <div className="p-6 rounded-3xl bg-surface/40 border border-border-subtle space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-accent-primary" />
              <h3 className="font-serif text-xl text-text-primary font-light">
                Category Distribution
              </h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{categories.length} categories</span>
          </div>

          <div className="space-y-4">
            {categories.map((c) => {
              const percent = Math.round((c.count / totalEntries) * 100);
              return (
                <div key={c.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text-primary capitalize">{c.category}</span>
                    <span className="text-text-secondary font-mono">
                      {c.count} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-bg-base overflow-hidden border border-border-subtle/40">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-accent-primary"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Tier Distribution */}
        <div className="p-6 rounded-3xl bg-surface/40 border border-border-subtle space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" />
              <h3 className="font-serif text-xl text-text-primary font-light">
                Tier Organization
              </h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{tiers.length} tiers</span>
          </div>

          <div className="space-y-4">
            {tiers.map((t) => {
              const percent = totalEntries > 0 ? Math.round((t.count / totalEntries) * 100) : 0;
              return (
                <div key={t.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text-primary flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                      {t.name}
                    </span>
                    <span className="text-text-secondary font-mono">
                      {t.count} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-bg-base overflow-hidden border border-border-subtle/40">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: t.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Evaluation Dimension Averages */}
      <div className="p-6 md:p-8 rounded-3xl bg-surface/40 border border-border-subtle space-y-6">
        <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="font-serif text-xl text-text-primary font-light">
                Dimension Averages
              </h3>
              <p className="text-xs text-text-muted font-light mt-0.5">
                Calculated only where ratings have been explicitly provided by you (1–10 scale).
              </p>
            </div>
          </div>
        </div>

        {dimensions.length === 0 ? (
          <p className="text-xs text-text-muted italic py-6 text-center">
            No multidimensional evaluations recorded yet. Edit a canon entry to begin evaluating dimensions.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            {dimensions.map((dim) => {
              const label = dim.dimension.replace('_', ' ');
              const percentage = Math.round((dim.average_score / 10) * 100);

              return (
                <div
                  key={dim.dimension}
                  className="p-4 rounded-2xl bg-surface/60 border border-border-subtle space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-primary capitalize truncate">
                      {label}
                    </span>
                    <span className="font-serif text-base font-bold text-accent-primary">
                      {dim.average_score} <span className="text-xs font-normal text-text-muted">/ 10</span>
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-bg-base overflow-hidden border border-border-subtle/40">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-accent-primary/70 to-accent-primary"
                    />
                  </div>

                  <p className="text-[10px] text-text-muted">
                    Based on {dim.rated_count} {dim.rated_count === 1 ? 'entry' : 'entries'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 4. Frequently Appearing Creators */}
        <div className="p-6 rounded-3xl bg-surface/40 border border-border-subtle space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-accent-primary" />
              <h3 className="font-serif text-xl text-text-primary font-light">
                Recurring Creators & Directors
              </h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{creators.length} creators</span>
          </div>

          {creators.length === 0 ? (
            <p className="text-xs text-text-muted italic py-4">No creator metadata recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {creators.map((c, i) => (
                <div
                  key={c.creator}
                  className="p-3 rounded-xl bg-surface/50 border border-border-subtle flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-text-muted text-[11px] w-4">{i + 1}.</span>
                    <span className="font-serif text-sm font-medium text-text-primary">
                      {c.creator}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-bg-elevated text-text-secondary text-[11px] font-mono">
                    {c.count} {c.count === 1 ? 'work' : 'works'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 5. Chronological Representation (Decades) */}
        <div className="p-6 rounded-3xl bg-surface/40 border border-border-subtle space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent-primary" />
              <h3 className="font-serif text-xl text-text-primary font-light">
                Eras & Movements
              </h3>
            </div>
            <span className="text-xs text-text-muted font-mono">From metadata</span>
          </div>

          {decades.length === 0 ? (
            <p className="text-xs text-text-muted italic py-4">No release or publication year metadata available.</p>
          ) : (
            <div className="space-y-3">
              {decades.map((d) => {
                const maxCount = Math.max(...decades.map((item) => item.count));
                const barWidth = Math.round((d.count / maxCount) * 100);

                return (
                  <div key={d.decade} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-medium text-text-primary">{d.decade}</span>
                      <span className="text-text-muted font-mono">
                        {d.count} {d.count === 1 ? 'work' : 'works'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-bg-base overflow-hidden border border-border-subtle/40">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${barWidth}%` }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-amber-400/80"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
