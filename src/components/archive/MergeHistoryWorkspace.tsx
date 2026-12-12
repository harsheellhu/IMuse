import React, { useEffect, useState } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import {
  History,
  Undo2,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  Sparkles
} from 'lucide-react';
import clsx from 'clsx';

export const MergeHistoryWorkspace: React.FC = () => {
  const { merges, fetchMerges, undoMerge, isLoadingMerges } = useArchiveStore();
  const [undoingId, setUndoingId] = useState<string | null>(null);

  useEffect(() => {
    fetchMerges();
  }, [fetchMerges]);

  const handleUndo = async (mergeId: string) => {
    setUndoingId(mergeId);
    await undoMerge(mergeId);
    setUndoingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-[var(--theme-surface-subtle)] p-4 rounded-2xl border border-[var(--theme-border-subtle)]">
        <div>
          <h3 className="text-sm font-bold text-[var(--theme-text-primary)]">
            Reversible Cultural Merge Audit Log
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] mt-0.5">
            Every merge operation is snapshot-backed. You can safely restore original records and relationships at any time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMerges()}
          disabled={isLoadingMerges}
          className="px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-elevated)] text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
        >
          Refresh Log
        </button>
      </div>

      {merges.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <History className="w-10 h-10 text-[var(--theme-text-secondary)] mx-auto mb-3 opacity-40" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            No merge operations recorded yet
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            When you safely merge duplicate cultural items, their rollback snapshots will be tracked here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {merges.map(item => {
            const isUndone = item.status === 'undone';
            const isUndoing = undoingId === item.id;

            return (
              <div
                key={item.id}
                className={clsx(
                  'border rounded-2xl p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4',
                  isUndone
                    ? 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] opacity-60'
                    : 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:border-[var(--theme-border-strong)]'
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={clsx(
                        'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border',
                        isUndone
                          ? 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      )}
                    >
                      {isUndone ? 'Rolled Back' : 'Active Merge'}
                    </span>
                    <span className="text-xs text-[var(--theme-text-secondary)]">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--theme-text-primary)]">
                    <span className="px-2 py-0.5 rounded bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)]">
                      {item.mergedTitle || item.mergedId}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span>Merged into</span>
                    <span className="text-violet-400 font-bold px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/20">
                      {item.survivingTitle || item.survivingId}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 self-end sm:self-center">
                  {!isUndone ? (
                    <button
                      type="button"
                      disabled={isUndoing}
                      onClick={() => handleUndo(item.id)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium transition-all"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>{isUndoing ? 'Restoring...' : 'Undo Merge'}</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[var(--theme-text-secondary)] italic">
                      Restored {item.undoneAt ? new Date(item.undoneAt).toLocaleDateString() : ''}
                    </span>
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
