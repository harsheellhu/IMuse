import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, AlertTriangle, Info, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import clsx from 'clsx';
import type { ScoreFactors } from '../../types/archive';

interface HealthBreakdownCardProps {
  score: number;
  scoreFactors?: ScoreFactors;
  totalArtifacts: number;
  accessibleRecords: number;
}

export const HealthBreakdownCard: React.FC<HealthBreakdownCardProps> = ({
  score,
  scoreFactors,
  totalArtifacts,
  accessibleRecords
}) => {
  const [showFormula, setShowFormula] = useState(false);

  // Score color tiers
  const getScoreColor = (val: number) => {
    if (val >= 85) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (val >= 70) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  const getScoreBadge = (val: number) => {
    if (val >= 85) return { label: 'Optimal Health', bg: 'bg-emerald-500/20 text-emerald-300' };
    if (val >= 70) return { label: 'Good • Minor Issues', bg: 'bg-amber-500/20 text-amber-300' };
    return { label: 'Needs Maintenance', bg: 'bg-rose-500/20 text-rose-300' };
  };

  const badge = getScoreBadge(score);

  return (
    <div className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* Left: Score Badge & Title */}
        <div className="flex items-center gap-5">
          <div
            className={clsx(
              'w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 transition-all',
              getScoreColor(score)
            )}
          >
            <span className="text-3xl font-black tracking-tight">{score}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">/ 100</span>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <h2 className="text-lg font-bold text-[var(--theme-text-primary)]">
                Archive Integrity Score
              </h2>
              <span className={clsx('text-xs font-semibold px-2.5 py-0.5 rounded-full', badge.bg)}>
                {badge.label}
              </span>
            </div>
            <p className="text-sm text-[var(--theme-text-secondary)]">
              {accessibleRecords} of {totalArtifacts} cultural items are completely verified & intact.
            </p>
          </div>
        </div>

        {/* Right: Quick Penalty Summary & Formula Toggle */}
        <div className="flex items-center gap-4 self-end md:self-center">
          <button
            onClick={() => setShowFormula(!showFormula)}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] bg-[var(--theme-surface-elevated)] px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Explain Calculation</span>
            {showFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Health Meter Progress Bar */}
      <div className="mt-5 w-full bg-[var(--theme-border-subtle)] h-2 rounded-full overflow-hidden">
        <div
          className={clsx(
            'h-full transition-all duration-700 ease-out',
            score >= 85 ? 'bg-emerald-500' : score >= 70 ? 'bg-amber-500' : 'bg-rose-500'
          )}
          style={{ width: `${Math.max(2, score)}%` }}
        />
      </div>

      {/* Explanatory Deduction Formula Breakdown */}
      {showFormula && scoreFactors && (
        <div className="mt-6 pt-5 border-t border-[var(--theme-border-subtle)] animate-fadeIn">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary)] mb-3">
            Transparent Health Formula: Base (100) − Deductions
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Critical */}
            <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-rose-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 mb-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Critical Penalties (-5 pts)</span>
              </div>
              <div className="text-base font-bold text-[var(--theme-text-primary)]">
                -{scoreFactors.criticalPenalty} pts
              </div>
              <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5">
                {scoreFactors.criticalCount} severe issue{scoreFactors.criticalCount === 1 ? '' : 's'} (broken relational foreign keys, unreadable data)
              </div>
            </div>

            {/* Warning */}
            <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-amber-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Warning Penalties (-2 pts)</span>
              </div>
              <div className="text-base font-bold text-[var(--theme-text-primary)]">
                -{scoreFactors.warningPenalty} pts
              </div>
              <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5">
                {scoreFactors.warningCount} warning{scoreFactors.warningCount === 1 ? '' : 's'} (high-confidence duplicates, missing crucial metadata, missing artwork)
              </div>
            </div>

            {/* Info */}
            <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-blue-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 mb-1">
                <Info className="w-3.5 h-3.5" />
                <span>Info Penalties (-0.5 pts)</span>
              </div>
              <div className="text-base font-bold text-[var(--theme-text-primary)]">
                -{scoreFactors.infoPenalty} pts
              </div>
              <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5">
                {scoreFactors.infoCount} advisory issue{scoreFactors.infoCount === 1 ? '' : 's'} (unlinked items, unextracted palettes, lower-confidence duplicates)
              </div>
            </div>
          </div>

          <div className="mt-3 text-xs text-[var(--theme-text-secondary)] italic">
            Exact formula: <code className="text-xs bg-[var(--theme-surface-elevated)] px-1.5 py-0.5 rounded font-mono">max(0, 100 - (critical * 5 + warning * 2 + info * 0.5))</code>
          </div>
        </div>
      )}
    </div>
  );
};
