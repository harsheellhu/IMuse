import React, { useState, useEffect } from 'react';
import { ListOrdered, Plus, Trash2, ArrowUp, ArrowDown, Sparkles, Star } from 'lucide-react';
import { Dialog } from '../dialog/Dialog';
import { useCanonStore } from '../../store/useCanonStore';
import { CanonList, CanonEntry } from '../../types/canon';
import { ArtifactPickerModal } from '../ui/ArtifactPickerModal';
import { OptimizedImage } from '../ui/OptimizedImage';
import clsx from 'clsx';

interface TopListEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  list?: CanonList | null;
}

export function TopListEditorModal({ isOpen, onClose, list }: TopListEditorModalProps) {
  const { entries, createList, updateList, addItemToList, reorderListItems, removeItemFromList } = useCanonStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('All');
  const [sortMode, setSortMode] = useState<'manual' | 'rating'>('manual');

  // Item picker state
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (list) {
        setTitle(list.title || '');
        setDescription(list.description || '');
        setCategory(list.category || 'All');
        setSortMode(list.sortMode || 'manual');
      } else {
        setTitle('');
        setDescription('');
        setCategory('All');
        setSortMode('manual');
      }
    }
  }, [isOpen, list]);

  const handleSaveMeta = async () => {
    if (!title.trim()) return;

    if (list) {
      await updateList(list.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        sortMode
      });
    } else {
      await createList({
        title: title.trim(),
        description: description.trim(),
        category,
        sortMode
      });
    }
    onClose();
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (!list) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.items.length) return;

    const items = [...list.items];
    const temp = items[index];
    items[index] = items[targetIndex];
    items[targetIndex] = temp;

    const orders = items.map((it, idx) => ({
      canonEntryId: it.canonEntryId,
      rankOrder: idx + 1
    }));

    await reorderListItems(list.id, orders);
  };

  const handleRemoveItem = async (canonEntryId: string) => {
    if (!list) return;
    await removeItemFromList(list.id, canonEntryId);
  };

  const handleAddArtifact = async (artifact: any) => {
    if (!list) return;

    // Find if already a canon entry or add to canon
    let canonEntry = entries.find((e) => e.contentId === artifact.id);
    if (!canonEntry) {
      canonEntry = (await useCanonStore.getState().addEntryToCanon(artifact.id)) as any;
    }

    if (canonEntry) {
      await addItemToList(list.id, canonEntry.id);
    }
  };

  const categories = ['All', 'Film', 'Literature', 'Visual', 'Travel', 'Music', 'Architecture'];

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        size="expanded"
        title={list ? 'Edit Top List' : 'Create New Top List'}
        description="Curate a ranked personal list across cinema, literature, places, architecture, or music."
        headerIcon={<ListOrdered className="w-4 h-4 text-accent-primary" />}
        bodyClassName="p-6 space-y-6 max-h-[75vh] overflow-y-auto"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Metadata */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-text-primary font-medium mb-1.5">
                List Title
              </label>
              <input
                type="text"
                placeholder="e.g. Top 10 Films of My Canon, Most Meaningful Books..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-surface border border-border-subtle rounded-xl text-text-primary outline-none focus:border-accent-primary font-medium"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-text-primary font-medium mb-1.5">
                Description / Context
              </label>
              <textarea
                rows={3}
                placeholder="Why this list exists and how you evaluate its ordering..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 text-xs bg-surface border border-border-subtle rounded-xl text-text-primary outline-none focus:border-accent-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-text-primary font-medium mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 px-2 text-xs bg-surface border border-border-subtle rounded-xl text-text-primary outline-none focus:border-accent-primary cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c} value={c} className="bg-bg-elevated text-text-primary">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-text-primary font-medium mb-1.5">
                  Sorting Mode
                </label>
                <div className="flex gap-1 h-9 p-0.5 rounded-xl bg-surface border border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setSortMode('manual')}
                    className={clsx(
                      'flex-1 text-[11px] rounded-lg font-medium transition-colors cursor-pointer',
                      sortMode === 'manual' ? 'bg-text-primary text-bg-base font-semibold shadow-xs' : 'text-text-secondary hover:text-text-primary'
                    )}
                  >
                    Manual Rank
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode('rating')}
                    className={clsx(
                      'flex-1 text-[11px] rounded-lg font-medium transition-colors cursor-pointer',
                      sortMode === 'rating' ? 'bg-text-primary text-bg-base font-semibold shadow-xs' : 'text-text-secondary hover:text-text-primary'
                    )}
                  >
                    By Rating
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSaveMeta}
                className="w-full py-2.5 rounded-xl bg-text-primary text-bg-base text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
              >
                {list ? 'Save List Details' : 'Create List'}
              </button>
            </div>
          </div>

          {/* Right Column: Ranked Items (if existing list) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-text-primary font-medium">
                Ranked Items ({list?.items?.length || 0})
              </span>
              {list && (
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-surface border border-border-subtle hover:border-text-primary/40 text-text-primary transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Artifact
                </button>
              )}
            </div>

            {!list ? (
              <div className="p-8 text-center border border-dashed border-border-subtle rounded-2xl bg-surface/20">
                <p className="text-xs text-text-muted">
                  Create the list first to start adding and ranking items.
                </p>
              </div>
            ) : list.items.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border-subtle rounded-2xl bg-surface/20">
                <p className="text-xs text-text-muted mb-3">No artifacts ranked in this list yet.</p>
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(true)}
                  className="px-4 py-2 text-xs rounded-xl bg-surface border border-border-subtle text-text-primary hover:border-text-primary transition-colors"
                >
                  Browse Artifacts to Add
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {list.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-border-subtle bg-surface/60 flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-bg-elevated flex items-center justify-center font-serif text-xs font-bold text-text-primary shrink-0 border border-border-subtle">
                        {idx + 1}
                      </span>
                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-bg-secondary shrink-0">
                        <OptimizedImage
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-text-primary truncate">
                          {item.title}
                        </h4>
                        <p className="text-[10px] text-text-muted truncate">
                          {item.creator || item.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {sortMode === 'manual' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 rounded text-text-muted hover:text-text-primary disabled:opacity-20 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 'down')}
                            disabled={idx === list.items.length - 1}
                            className="p-1 rounded text-text-muted hover:text-text-primary disabled:opacity-20 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.canonEntryId)}
                        className="p-1.5 rounded text-text-muted hover:text-red-400 cursor-pointer"
                        title="Remove from list"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Dialog>

      {/* Artifact Picker to add into this list */}
      {isPickerOpen && (
        <ArtifactPickerModal
          isOpen={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          onSelect={(art) => {
            handleAddArtifact(art);
            setIsPickerOpen(false);
          }}
          title="Select Artifact for Top List"
        />
      )}
    </>
  );
}
