import React, { useState } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveFinding } from '../../types/archive';
import {
  GitBranch,
  Trash2,
  CheckCircle2,
  Folder,
  Compass,
  Star,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import clsx from 'clsx';

export const RelationshipIntegrityWorkspace: React.FC = () => {
  const { findings, repairRelationship, updateFindingStatus } = useArchiveStore();

  const relationshipFindings = findings.filter(f => f.category === 'relationships');
  const [cleaningId, setCleaningId] = useState<string | null>(null);

  const handleCleanReference = async (finding: ArchiveFinding) => {
    const evidence = finding.evidence || {};
    const refType = evidence.type;
    const refId = evidence.referenceId;

    if (!refType || !refId) return;

    setCleaningId(finding.id);
    await repairRelationship({
      type: refType,
      id: refId,
      findingId: finding.id
    });
    setCleaningId(null);
  };

  return (
    <div className="space-y-6">
      {relationshipFindings.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-70" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            Relational Integrity Fully Verified
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            All foreign keys across collections, cultural trails, and personal canon are intact with zero orphaned references.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {relationshipFindings.map(finding => {
            const evidence = finding.evidence || {};
            const refType = evidence.type;
            const refId = evidence.referenceId;
            const isCleaning = cleaningId === finding.id;

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-border-strong)] transition-all shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-rose-500/10 text-rose-300 border-rose-500/30">
                      {finding.severity}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--theme-text-primary)]">
                      {finding.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => updateFindingStatus(finding.id, 'dismissed')}
                      className="px-2.5 py-1 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
                    >
                      Dismiss
                    </button>

                    <button
                      type="button"
                      disabled={isCleaning}
                      onClick={() => handleCleanReference(finding)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isCleaning ? 'Cleaning...' : 'Remove Orphaned Reference'}</span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--theme-text-secondary)] mb-4">
                  {finding.explanation}
                </p>

                <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-secondary)] flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[var(--theme-text-primary)]">Relationship Type:</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)]">
                      {refType}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[var(--theme-text-primary)]">Orphaned Target ID:</span>
                    <code className="px-1.5 py-0.5 rounded bg-[var(--theme-surface-subtle)] font-mono text-[11px]">
                      {evidence.orphanedContentId || 'unknown'}
                    </code>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
