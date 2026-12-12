import React, { useState, useEffect } from 'react';
import { Crown, Sparkles, Check, Trash2, Layers, AlertCircle, Bookmark } from 'lucide-react';
import { Dialog } from '../dialog/Dialog';
import { useCanonStore } from '../../store/useCanonStore';
import type { CanonEntry, CanonTier } from '../../types/canon';
import { OptimizedImage } from '../ui/OptimizedImage';
import { showConfirm } from '../dialog';
import clsx from 'clsx';

interface CanonEntryEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry?: CanonEntry | null;
  artifact?: any | null;
}

export function CanonEntryEditorModal({ isOpen, onClose, entry, artifact }: CanonEntryEditorModalProps) {
  const {
    tiers,
    addEntryToCanon,
    updateEntry,
    removeEntryFromCanon,
    isArtifactInCanon
  } = useCanonStore();

  const activeArtifact = entry?.artifact || artifact;
  const contentId = activeArtifact?.id;
  const isCurrentlyInCanon = entry ? true : (contentId ? isArtifactInCanon(contentId) : false);

  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [personalRank, setPersonalRank] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  // Initialize or reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      if (entry) {
        setSelectedTierId(entry.tierId || (tiers[0]?.id ?? ''));
        setPersonalRank(entry.personalRank || 0);
        setNote(entry.reflection?.whyItMatters || '');
      } else {
        setSelectedTierId(tiers[0]?.id || '');
        setPersonalRank(0);
        setNote('');
      }
    }
  }, [isOpen, entry, tiers]);

  if (!activeArtifact) return null;

  const resolvedImage = activeArtifact.imageUrl || activeArtifact.coverImage || activeArtifact.posterImage;

  const handleSave = async () => {
    if (!contentId) return;
    setIsSaving(true);

    try {
      if (entry) {
        // Update existing Canon entry tier & position
        await updateEntry(entry.id, {
          tierId: selectedTierId,
          personalRank: Number(personalRank) || 0
        });
      } else {
        // Add new artifact to Personal Canon
        await addEntryToCanon(contentId, selectedTierId, {
          personalRank: Number(personalRank) || 0,
          reflection: note.trim() ? { whyItMatters: note.trim() } : undefined
        });
      }
      onClose();
    } catch (err) {
      console.error('Failed to save canon membership:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!entry) return;

    const confirmed = await showConfirm({
      title: 'Remove from Personal Canon?',
      message: `"${activeArtifact.title || 'This item'}" will be removed from your Canon hierarchy. The source artifact remains preserved in your library.`,
      confirmText: 'Remove Membership',
      variant: 'danger'
    });

    if (confirmed) {
      await removeEntryFromCanon(entry.id);
      onClose();
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="standard"
      title={isCurrentlyInCanon ? 'Personal Canon Membership' : 'Add to Personal Canon'}
      description="Designate this work's role in your personal cultural canon. Original library records are never altered."
      headerIcon={<Crown className="w-4 h-4 text-amber-500" />}
      footer={
        <div className="flex items-center justify-between w-full">
          {entry ? (
            <button
              type="button"
              onClick={handleRemove}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove from Canon</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-3.5 py-2 text-xs font-medium text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !selectedTierId}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-semibold text-xs tracking-wide transition-all shadow-md hover:shadow-amber-500/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Preserving...' : isCurrentlyInCanon ? 'Update Tier' : 'Confirm Membership'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-6 py-2">
        {/* 1. Artifact Preview Card */}
        <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)]">
          {resolvedImage ? (
            <div className="w-14 h-18 rounded-xl overflow-hidden bg-neutral-900 border border-[var(--theme-border-subtle)] shrink-0">
              <OptimizedImage
                src={resolvedImage}
                alt={activeArtifact.title || ''}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-14 h-18 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
              No Cover
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]">
                {activeArtifact.category || activeArtifact.type || 'Artifact'}
              </span>
              {isCurrentlyInCanon && (
                <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-md">
                  In Canon
                </span>
              )}
            </div>
            <h4 className="font-bold text-sm text-[var(--theme-text-primary)] leading-tight truncate">
              {activeArtifact.title || 'Untitled'}
            </h4>
            <p className="text-xs text-[var(--theme-text-secondary)] truncate mt-0.5">
              by <span className="font-semibold text-[var(--theme-text-primary)]">{activeArtifact.creator || 'Unknown Creator'}</span>
            </p>
          </div>
        </div>

        {/* 2. Tier Selection Options */}
        <div className="space-y-2.5">
          <label className="block text-xs uppercase font-bold tracking-wider text-[var(--theme-text-secondary)]">
            Select Canon Tier
          </label>

          <div className="space-y-2">
            {tiers.map((tier) => {
              const isSelected = selectedTierId === tier.id;
              const tierColor = tier.color || '#F59E0B';

              return (
                <div
                  key={tier.id}
                  onClick={() => setSelectedTierId(tier.id)}
                  className={clsx(
                    'p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5',
                    isSelected
                      ? 'border-amber-500/60 bg-amber-500/10 shadow-xs'
                      : 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:border-[var(--theme-border-strong)]'
                  )}
                >
                  <div
                    className={clsx(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                      isSelected ? 'border-amber-400 bg-amber-400 text-black' : 'border-neutral-500'
                    )}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: tierColor }}
                      />
                      <span className="font-bold text-xs text-[var(--theme-text-primary)]">
                        {tier.name}
                      </span>
                    </div>
                    {tier.description && (
                      <p className="text-[11px] text-[var(--theme-text-secondary)] leading-relaxed">
                        {tier.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Optional Personal Introductory Note */}
        <div>
          <label className="block text-xs uppercase font-bold tracking-wider text-[var(--theme-text-secondary)] mb-1.5">
            Personal Note (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="A brief note on why this work belongs in your canon..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full p-3 text-xs bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-xl text-[var(--theme-text-primary)] placeholder-[var(--theme-text-secondary)] focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
      </div>
    </Dialog>
  );
}
