import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ListOrdered, Plus, Edit2, Trash2, ArrowUp, ArrowDown, Star, Sparkles, ExternalLink } from 'lucide-react';
import { useCanonStore } from '../../store/useCanonStore';
import { useStore } from '../../store/useStore';
import { OptimizedImage } from '../ui/OptimizedImage';
import { ArtifactPickerModal } from '../ui/ArtifactPickerModal';
import { showConfirm } from '../dialog';
import clsx from 'clsx';

export function CanonTopLists() {
  const { lists, entries, openListEditor, deleteList, addItemToList, reorderListItems, removeItemFromList, addEntryToCanon } = useCanonStore();
  const { openViewer } = useStore();

  const [activeListId, setActiveListId] = useState<string>(lists[0]?.id || '');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  // Fallback to first list if activeListId is not found
  const activeList = lists.find((l) => l.id === activeListId) || lists[0];

  const handleDeleteList = async (listId: string, title: string) => {
    const confirmed = await showConfirm({
      title: `Delete List "${title}"?`,
      message: 'Are you sure you want to delete this list? The artifacts themselves will remain in your canon.',
      confirmText: 'Delete List',
      variant: 'danger'
    });

    if (confirmed) {
      await deleteList(listId);
      const remaining = lists.filter((l) => l.id !== listId);
      if (remaining.length > 0) {
        setActiveListId(remaining[0].id);
      }
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (!activeList) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activeList.items.length) return;

    const items = [...activeList.items];
    const temp = items[index];
    items[index] = items[targetIndex];
    items[targetIndex] = temp;

    const orders = items.map((it, idx) => ({
      canonEntryId: it.canonEntryId,
      rankOrder: idx + 1
    }));

    await reorderListItems(activeList.id, orders);
  };

  const handleAddArtifact = async (artifact: any) => {
    if (!activeList) return;
    let canonEntry = entries.find((e) => e.contentId === artifact.id);
    if (!canonEntry) {
      canonEntry = (await addEntryToCanon(artifact.id)) as any;
    }
    if (canonEntry) {
      await addItemToList(activeList.id, canonEntry.id);
    }
  };

  // If sorted by rating, compute dynamic sort without mutating persisted manual order
  const displayedItems = activeList?.items ? [...activeList.items] : [];
  if (activeList?.sortMode === 'rating') {
    displayedItems.sort((a, b) => {
      const entryA = entries.find((e) => e.id === a.canonEntryId);
      const entryB = entries.find((e) => e.id === b.canonEntryId);

      const scoreA = entryA?.evaluations?.reduce((acc, ev) => acc + (ev.score || 0), 0) || 0;
      const countA = entryA?.evaluations?.filter((ev) => ev.score !== null).length || 1;
      const avgA = scoreA / countA;

      const scoreB = entryB?.evaluations?.reduce((acc, ev) => acc + (ev.score || 0), 0) || 0;
      const countB = entryB?.evaluations?.filter((ev) => ev.score !== null).length || 1;
      const avgB = scoreB / countB;

      return avgB - avgA;
    });
  }

  if (lists.length === 0) {
    return (
      <div className="py-20 text-center border border-dashed border-border-subtle rounded-3xl bg-surface/20 space-y-4">
        <ListOrdered className="w-12 h-12 text-accent-primary mx-auto opacity-40" />
        <h3 className="font-serif text-2xl text-text-primary">No Top Lists Created Yet</h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto font-light">
          Create curated rankings like "Top 10 Films of My Canon" or "Most Formative Literature".
        </p>
        <button
          type="button"
          onClick={() => openListEditor(null)}
          className="px-6 py-2.5 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
        >
          Create First Top List
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Header & List Switcher */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-border-subtle pb-6">
        {/* List Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          {lists.map((l) => {
            const isActive = l.id === (activeList?.id || activeListId);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveListId(l.id)}
                className={clsx(
                  'px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-2',
                  isActive
                    ? 'bg-text-primary text-bg-base font-semibold shadow-xs'
                    : 'bg-surface text-text-secondary hover:text-text-primary border border-border-subtle'
                )}
              >
                <span>{l.title}</span>
                <span className="opacity-70 text-[10px]">({l.items?.length || 0})</span>
              </button>
            );
          })}
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={() => openListEditor(null)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-text-primary hover:border-text-primary/40 transition-colors cursor-pointer shrink-0 self-end md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New List</span>
        </button>
      </div>

      {/* Active List Content */}
      {activeList && (
        <div className="space-y-8">
          {/* List Masthead */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-surface/40 border border-border-subtle">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] uppercase tracking-widest text-accent-primary font-semibold">
                  {activeList.category || 'All Categories'}
                </span>
                <span className="text-text-muted text-xs">·</span>
                <span className="text-xs text-text-muted">
                  Sort: {activeList.sortMode === 'rating' ? 'By Rating' : 'Manual Ranking'}
                </span>
              </div>
              <h2 className="font-serif text-3xl text-text-primary font-light">
                {activeList.title}
              </h2>
              {activeList.description && (
                <p className="text-xs text-text-secondary font-light mt-1.5 max-w-xl leading-relaxed">
                  {activeList.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Artifact
              </button>
              <button
                type="button"
                onClick={() => openListEditor(activeList)}
                className="p-2 rounded-xl bg-surface border border-border-subtle text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                title="Edit list details"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteList(activeList.id, activeList.title)}
                className="p-2 rounded-xl bg-surface border border-border-subtle text-text-secondary hover:text-red-400 transition-colors cursor-pointer"
                title="Delete list"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Ranked Items Table / Cards */}
          {displayedItems.length === 0 ? (
            <div className="p-16 text-center border border-dashed border-border-subtle rounded-3xl bg-surface/20 space-y-3">
              <p className="text-xs text-text-muted">No artifacts added to this list yet.</p>
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="px-5 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-text-primary hover:border-text-primary transition-colors cursor-pointer"
              >
                Browse & Add Items
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedItems.map((item, idx) => {
                const canonEntry = entries.find((e) => e.id === item.canonEntryId);
                const isManual = activeList.sortMode === 'manual';

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="p-4 rounded-2xl border border-border-subtle bg-surface/50 hover:bg-surface/80 transition-colors flex items-center justify-between gap-4 group"
                  >
                    {/* Left: Number & Thumbnail */}
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-bg-elevated flex items-center justify-center font-serif text-sm font-bold text-text-primary shrink-0 border border-border-subtle shadow-xs">
                        {idx + 1}
                      </div>

                      <div
                        className="w-14 h-14 rounded-xl overflow-hidden bg-bg-secondary shrink-0 border border-border-subtle/80 cursor-pointer"
                        onClick={() => {
                          if (canonEntry?.artifact) {
                            openViewer({
                              id: canonEntry.artifact.id,
                              type: (canonEntry.artifact.type as any) || 'post',
                              data: canonEntry.artifact
                            });
                          }
                        }}
                      >
                        <OptimizedImage
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4
                            className="font-serif text-base font-medium text-text-primary truncate group-hover:text-accent-primary transition-colors cursor-pointer"
                            onClick={() => {
                              if (canonEntry?.artifact) {
                                openViewer({
                                  id: canonEntry.artifact.id,
                                  type: (canonEntry.artifact.type as any) || 'post',
                                  data: canonEntry.artifact
                                });
                              }
                            }}
                          >
                            {item.title}
                          </h4>
                          {item.tierName && (
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-medium hidden sm:inline-block"
                              style={{
                                backgroundColor: `${item.tierColor || '#F59E0B'}20`,
                                color: item.tierColor || '#F59E0B'
                              }}
                            >
                              {item.tierName}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-text-secondary font-light truncate mt-0.5">
                          {item.creator ? `${item.creator} · ` : ''}
                          <span className="uppercase tracking-widest text-[10px] text-text-muted">
                            {item.category || item.type}
                          </span>
                        </p>

                        {/* Note or Reflection */}
                        {item.note ? (
                          <p className="text-xs text-text-secondary/80 italic line-clamp-1 mt-1 font-serif">
                            "{item.note}"
                          </p>
                        ) : canonEntry?.reflection?.whyItMatters ? (
                          <p className="text-xs text-text-secondary/70 italic line-clamp-1 mt-1 font-serif">
                            "{canonEntry.reflection.whyItMatters}"
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Right: Controls & Rating */}
                    <div className="flex items-center gap-3 shrink-0">
                      {isManual && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-20 hover:bg-bg-elevated transition-colors cursor-pointer"
                            title="Rank higher"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 'down')}
                            disabled={idx === displayedItems.length - 1}
                            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-20 hover:bg-bg-elevated transition-colors cursor-pointer"
                            title="Rank lower"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => removeItemFromList(activeList.id, item.canonEntryId)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        title="Remove from list"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Artifact Picker to add into active list */}
      {isPickerOpen && (
        <ArtifactPickerModal
          isOpen={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          onSelect={(art) => {
            handleAddArtifact(art);
            setIsPickerOpen(false);
          }}
          title="Add Artifact to Top List"
        />
      )}
    </div>
  );
}
