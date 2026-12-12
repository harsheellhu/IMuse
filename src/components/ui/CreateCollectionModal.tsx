import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { collectionsApi } from '../../api/collections';
import { Dialog } from '../dialog/Dialog';
import { FolderPlus } from 'lucide-react';

export function CreateCollectionModal() {
  const { isCreateCollectionOpen, setCreateCollectionOpen } = useStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) return;
    setCreateCollectionOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    
    try {
      setIsSubmitting(true);
      const newCollection = await collectionsApi.create({ title: title.trim(), description: description.trim(), is_private: isPrivate });
      useStore.setState((state) => ({ collections: [newCollection, ...state.collections] }));
      setCreateCollectionOpen(false);
      setTitle('');
      setDescription('');
      setIsPrivate(false);
    } catch (err) {
      console.error('Failed to create collection:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isCreateCollectionOpen}
      onClose={handleClose}
      size="compact"
      title="Create Collection"
      description="Organize your artifacts into a curated gallery or archival record"
      headerIcon={<FolderPlus className="w-4 h-4 text-accent-primary" />}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-[10px] uppercase tracking-widest text-text-muted font-mono mb-2">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 1970s Brutalist Architecture"
            className="w-full h-11 px-4 rounded-xl bg-surface/80 border border-border-subtle focus:border-accent-primary text-sm text-text-primary outline-none transition-all placeholder:text-text-muted/60"
            required
            autoFocus
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-widest text-text-muted font-mono mb-2">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional curation notes or thematic focus..."
            className="w-full h-24 p-3.5 rounded-xl bg-surface/80 border border-border-subtle focus:border-accent-primary text-sm text-text-primary outline-none transition-all resize-none placeholder:text-text-muted/60 leading-relaxed"
          />
        </div>

        <div className="flex items-center gap-3 mt-1 p-2 rounded-lg bg-surface/40 border border-border-subtle/40">
          <input
            type="checkbox"
            id="private-collection"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="w-4 h-4 rounded text-accent-primary focus:ring-accent-primary/40 cursor-pointer"
          />
          <label htmlFor="private-collection" className="text-xs text-text-primary cursor-pointer select-none">
            Keep this collection private
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-border-subtle/50">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !title.trim()}
            className="px-6 py-2.5 rounded-full bg-text-primary text-bg-base flex items-center justify-center text-xs uppercase tracking-[0.15em] font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
