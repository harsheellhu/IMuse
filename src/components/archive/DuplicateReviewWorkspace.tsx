import React, { useState } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveFinding, DuplicateClassification } from '../../types/archive';
import {
  Copy,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Filter,
  Check,
  X,
  ExternalLink,
  Tag
} from 'lucide-react';
import clsx from 'clsx';

export const DuplicateReviewWorkspace: React.FC = () => {
  const {
    findings,
    openMergeModal,
    updateFindingStatus,
    isLoadingFindings,
    activeStatus
  } = useArchiveStore();

  const [confidenceFilter, setConfidenceFilter] = useState<string>('all');
  const [localSearch, setLocalSearch] = useState<string>('');

  // Filter findings to duplicates only
  const duplicateFindings = findings.filter(f => f.category === 'duplicates');

  const filteredDuplicates = duplicateFindings.filter(f => {
    const evidence = f.evidence;
    const confidence = evidence?.confidence || 'possible';
    if (confidenceFilter !== 'all' && confidence !== confidenceFilter) {
      return false;
    }
    if (localSearch.trim()) {
      const q = localSearch.toLowerCase();
      const titleMatch = f.title.toLowerCase().includes(q);
      const explMatch = f.explanation.toLowerCase().includes(q);
      const primaryTitle = f.content?.title?.toLowerCase().includes(q);
      const candidateTitle = f.candidateContent?.title?.toLowerCase().includes(q);
      return titleMatch || explMatch || primaryTitle || candidateTitle;
    }
    return true;
  });

  const getConfidenceBadge = (confidence: DuplicateClassification) => {
    switch (confidence) {
      case 'exact':
        return { label: 'Exact Duplicate', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      case 'very_likely':
        return { label: 'Very Likely Duplicate', bg: 'bg-violet-500/20 text-violet-300 border-violet-500/30' };
      case 'possible':
        return { label: 'Possible Duplicate', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      case 'similar_distinct':
      default:
        return { label: 'Similar but Distinct', bg: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--theme-surface-subtle)] p-3 rounded-2xl border border-[var(--theme-border-subtle)]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--theme-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter duplicate candidate titles or creators..."
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
            className="w-full bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--theme-text-primary)] placeholder-[var(--theme-text-secondary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--theme-text-secondary)]">Confidence:</span>
          <select
            value={confidenceFilter}
            onChange={e => setConfidenceFilter(e.target.value)}
            className="bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl px-3 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none"
          >
            <option value="all">All Confidence Tiers</option>
            <option value="exact">Exact Duplicate</option>
            <option value="very_likely">Very Likely</option>
            <option value="possible">Possible Duplicate</option>
            <option value="similar_distinct">Similar but Distinct</option>
          </select>
        </div>
      </div>

      {/* Findings List */}
      {filteredDuplicates.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <Copy className="w-10 h-10 text-[var(--theme-text-secondary)] mx-auto mb-3 opacity-40" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            No duplicate candidates found
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            {localSearch || confidenceFilter !== 'all'
              ? 'Try adjusting your search query or confidence filter.'
              : 'Your cultural archive is free of unresolved duplicate records.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDuplicates.map(finding => {
            const evidence = finding.evidence || {};
            const confidence: DuplicateClassification = evidence.confidence || 'possible';
            const badge = getConfidenceBadge(confidence);
            const reasons: string[] = evidence.reasons || [];
            const differingFields: string[] = evidence.differingFields || [];

            const primary = finding.content;
            const candidate = finding.candidateContent;

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-border-strong)] transition-all shadow-sm"
              >
                {/* Header row: badge, title, and actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className={clsx('text-xs font-semibold px-2.5 py-1 rounded-full border', badge.bg)}>
                      {badge.label}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--theme-text-primary)]">
                      {finding.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => updateFindingStatus(finding.id, 'dismissed', 'Marked as separate artifacts')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-elevated)] transition-colors"
                      title="Keep these items as separate records"
                    >
                      Keep Separate
                    </button>

                    <button
                      type="button"
                      onClick={() => updateFindingStatus(finding.id, 'snoozed')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-elevated)] transition-colors"
                      title="Snooze finding for later review"
                    >
                      Snooze
                    </button>

                    <button
                      type="button"
                      onClick={() => openMergeModal(finding)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-all shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Review & Merge</span>
                    </button>
                  </div>
                </div>

                {/* Candidate previews side by side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Primary Item Preview */}
                  <div className="bg-[var(--theme-surface-elevated)] p-3.5 rounded-xl border border-[var(--theme-border-subtle)] flex items-start gap-3">
                    {primary?.image_url ? (
                      <img
                        src={primary.image_url}
                        alt={primary.title}
                        className="w-14 h-18 object-cover rounded-lg border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                        onError={e => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-14 h-18 rounded-lg border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
                        No Art
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[var(--theme-text-primary)] truncate">
                        {primary?.title || 'Unknown Title'}
                      </div>
                      <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5 truncate">
                        {primary?.creator || 'Unknown Creator'}
                      </div>
                      <div className="text-[10px] text-[var(--theme-text-secondary)] mt-1 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)]">
                          {primary?.category || 'uncategorized'}
                        </span>
                        <span>ID: {finding.content_id?.slice(0, 8)}...</span>
                      </div>
                    </div>
                  </div>

                  {/* Candidate Item Preview */}
                  <div className="bg-[var(--theme-surface-elevated)] p-3.5 rounded-xl border border-[var(--theme-border-subtle)] flex items-start gap-3">
                    {candidate?.image_url ? (
                      <img
                        src={candidate.image_url}
                        alt={candidate.title}
                        className="w-14 h-18 object-cover rounded-lg border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                        onError={e => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-14 h-18 rounded-lg border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
                        No Art
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[var(--theme-text-primary)] truncate">
                        {candidate?.title || 'Unknown Title'}
                      </div>
                      <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5 truncate">
                        {candidate?.creator || 'Unknown Creator'}
                      </div>
                      <div className="text-[10px] text-[var(--theme-text-secondary)] mt-1 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)]">
                          {candidate?.category || 'uncategorized'}
                        </span>
                        <span>ID: {evidence?.candidateId?.slice(0, 8)}...</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Signals & Differing Fields Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--theme-border-subtle)] text-[11px] text-[var(--theme-text-secondary)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--theme-text-primary)]">Signals:</span>
                    {reasons.map((r, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)]">
                        {r}
                      </span>
                    ))}
                  </div>

                  {differingFields.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span>Differs in:</span>
                      {differingFields.map(f => (
                        <span key={f} className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
