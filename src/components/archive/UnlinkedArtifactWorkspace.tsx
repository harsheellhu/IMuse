import React, { useState, useEffect } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import { collectionsApi } from '../../api/collections';
import type { Collection } from '../../types';
import type { ArchiveFinding } from '../../types/archive';
import {
  FolderMinus,
  FolderPlus,
  Check,
  CheckCircle2,
  Folder,
  Tag,
  Sparkles
} from 'lucide-react';
import clsx from 'clsx';

export const UnlinkedArtifactWorkspace: React.FC = () => {
  const { findings, repairUnlinked, updateFindingStatus, selectedFindingIds, toggleSelectFinding } = useArchiveStore();

  const unlinkedFindings = findings.filter(f => f.category === 'unlinked');

  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [linkingId, setLinkingId] = useState<string | null>(null);

  useEffect(() => {
    collectionsApi.getAll().then(cols => {
      setCollections(cols);
      if (cols.length > 0) {
        setSelectedCollectionId(cols[0].id);
      }
    }).catch(err => {
      console.error('Failed to load collections:', err);
    });
  }, []);

  const handleLinkItem = async (finding: ArchiveFinding) => {
    if (!finding.content_id || !selectedCollectionId) return;

    setLinkingId(finding.id);
    await repairUnlinked({
      contentId: finding.content_id,
      collectionId: selectedCollectionId,
      findingId: finding.id
    });
    setLinkingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top action helper bar */}
      {collections.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--theme-surface-subtle)] p-4 rounded-2xl border border-[var(--theme-border-subtle)]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--theme-text-secondary)]">
              Target Collection for Quick Assignment:
            </span>
            <select
              value={selectedCollectionId}
              onChange={e => setSelectedCollectionId(e.target.value)}
              className="bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              {collections.map(c => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-[var(--theme-text-secondary)]">
            {unlinkedFindings.length} uncurated artifact{unlinkedFindings.length === 1 ? '' : 's'}
          </div>
        </div>
      )}

      {unlinkedFindings.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-70" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            All artifacts are organized & curated
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            Every cultural work belongs to at least one collection, narrative trail, or personal canon.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {unlinkedFindings.map(finding => {
            const post = finding.content;
            const isLinking = linkingId === finding.id;

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-border-strong)] transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {post?.image_url ? (
                    <img
                      src={post.image_url}
                      alt={post.title}
                      className="w-14 h-16 object-cover rounded-xl border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                      onError={e => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-14 h-16 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
                      No Art
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-[var(--theme-text-primary)] truncate">
                      {post?.title || finding.title}
                    </h4>
                    <div className="text-xs text-[var(--theme-text-secondary)] mt-0.5 truncate">
                      by <span className="font-semibold text-[var(--theme-text-primary)]">{post?.creator || 'Unknown'}</span> • {post?.category || 'uncategorized'}
                    </div>

                    <div className="flex flex-wrap gap-1 mt-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        0 Collections
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                        0 Trails
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        Not in Canon
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => updateFindingStatus(finding.id, 'dismissed', 'Intentionally left unlinked')}
                    className="px-3 py-1.5 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
                  >
                    Keep Standalone
                  </button>

                  <button
                    type="button"
                    disabled={isLinking || !selectedCollectionId}
                    onClick={() => handleLinkItem(finding)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>{isLinking ? 'Adding...' : 'Add to Collection'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
