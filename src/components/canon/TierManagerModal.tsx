import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Check, Sparkles, Layers, ArrowUp, ArrowDown, AlertTriangle } from 'lucide-react';
import { Dialog } from '../dialog/Dialog';
import { useCanonStore } from '../../store/useCanonStore';
import type { CanonTier } from '../../types/canon';
import { showConfirm } from '../dialog';
import clsx from 'clsx';

interface TierManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PALETTE_COLORS = [
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Purple
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#EF4444', // Red
  '#06B6D4', // Cyan
  '#EAB308', // Yellow
  '#D97706', // Ochre
  '#6366F1'  // Indigo
];

export function TierManagerModal({ isOpen, onClose }: TierManagerModalProps) {
  const { tiers, entries, createTier, updateTier, deleteTierWithOptions, reorderTiers } = useCanonStore();
  const [editingTierId, setEditingTierId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formColor, setFormColor] = useState('#8B5CF6');

  const [isCreating, setIsCreating] = useState(false);

  // Deletion resolution state
  const [tierToDelete, setTierToDelete] = useState<CanonTier | null>(null);
  const [deleteAction, setDeleteAction] = useState<'move' | 'unassigned' | 'remove'>('move');
  const [targetTierId, setTargetTierId] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);

  const startEdit = (tier: CanonTier) => {
    setEditingTierId(tier.id);
    setFormName(tier.name);
    setFormDesc(tier.description || '');
    setFormColor(tier.color || '#8B5CF6');
    setIsCreating(false);
    setTierToDelete(null);
  };

  const startCreate = () => {
    setIsCreating(true);
    setEditingTierId(null);
    setFormName('');
    setFormDesc('');
    setFormColor('#8B5CF6');
    setTierToDelete(null);
  };

  const handleSaveEdit = async () => {
    if (!formName.trim()) return;

    if (isCreating) {
      await createTier({
        name: formName.trim(),
        description: formDesc.trim(),
        color: formColor
      });
      setIsCreating(false);
    } else if (editingTierId) {
      await updateTier(editingTierId, {
        name: formName.trim(),
        description: formDesc.trim(),
        color: formColor
      });
      setEditingTierId(null);
    }
  };

  const initiateDelete = (tier: CanonTier) => {
    const tierEntriesCount = entries.filter((e) => e.tierId === tier.id).length;
    const remainingTiers = tiers.filter((t) => t.id !== tier.id);

    if (tierEntriesCount === 0) {
      // Empty tier can be directly confirmed
      showConfirm({
        title: `Delete Tier "${tier.name}"?`,
        message: 'This empty tier will be permanently removed. No artifacts are affected.',
        confirmText: 'Delete Tier',
        variant: 'danger'
      }).then((confirmed) => {
        if (confirmed) {
          deleteTierWithOptions(tier.id, 'remove');
          if (editingTierId === tier.id) setEditingTierId(null);
        }
      });
    } else {
      // Tier has entries: open explicit resolution prompt
      setTierToDelete(tier);
      setDeleteAction('move');
      setTargetTierId(remainingTiers[0]?.id || '');
      setIsCreating(false);
      setEditingTierId(null);
    }
  };

  const handleConfirmDeleteWithStrategy = async () => {
    if (!tierToDelete) return;
    setIsDeleting(true);

    try {
      await deleteTierWithOptions(tierToDelete.id, deleteAction, targetTierId);
      setTierToDelete(null);
    } catch (err) {
      console.error('Failed to delete tier:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tiers.length) return;

    const newTiers = [...tiers];
    const [moved] = newTiers.splice(index, 1);
    newTiers.splice(targetIndex, 0, moved);

    const reorderedPayload = newTiers.map((t, idx) => ({ id: t.id, rankOrder: idx + 1 }));
    await reorderTiers(reorderedPayload);
  };

  const countForTier = (id: string) => entries.filter((e) => e.tierId === id).length;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="standard"
      title="Manage Canon Tiers"
      description="Customize tier names, descriptions, visual accent colors, ordering, or create custom tiers."
      headerIcon={<Layers className="w-4 h-4 text-amber-500" />}
      bodyClassName="p-6 space-y-6 max-h-[75vh] overflow-y-auto"
    >
      {/* 1. Deletion Resolution Prompt */}
      {tierToDelete && (
        <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 space-y-4 animate-fadeIn">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
            <AlertTriangle className="w-4 h-4" />
            <span>Resolve Tier Membership for "{tierToDelete.name}"</span>
          </div>

          <p className="text-xs text-[var(--theme-text-secondary)] leading-relaxed">
            This tier contains <strong className="text-[var(--theme-text-primary)]">{countForTier(tierToDelete.id)}</strong> cultural artifact(s). Please choose how to handle their membership:
          </p>

          <div className="space-y-2 text-xs">
            {/* Move to another tier */}
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-elevated)] cursor-pointer">
              <input
                type="radio"
                name="deleteAction"
                value="move"
                checked={deleteAction === 'move'}
                onChange={() => setDeleteAction('move')}
                className="mt-0.5 text-amber-500 focus:ring-amber-500"
              />
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-[var(--theme-text-primary)]">Move artifacts to another tier</span>
                {deleteAction === 'move' && (
                  <select
                    value={targetTierId}
                    onChange={(e) => setTargetTierId(e.target.value)}
                    className="mt-1.5 w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-md px-2.5 py-1 text-xs text-[var(--theme-text-primary)] outline-none"
                  >
                    {tiers.filter((t) => t.id !== tierToDelete.id).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </label>

            {/* Unassigned */}
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-elevated)] cursor-pointer">
              <input
                type="radio"
                name="deleteAction"
                value="unassigned"
                checked={deleteAction === 'unassigned'}
                onChange={() => setDeleteAction('unassigned')}
                className="mt-0.5 text-amber-500 focus:ring-amber-500"
              />
              <div>
                <span className="font-semibold text-[var(--theme-text-primary)]">Keep in Canon as Unassigned</span>
                <p className="text-[11px] text-[var(--theme-text-secondary)]">Artifacts remain in Canon without an assigned tier</p>
              </div>
            </label>

            {/* Remove from Canon */}
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-elevated)] cursor-pointer">
              <input
                type="radio"
                name="deleteAction"
                value="remove"
                checked={deleteAction === 'remove'}
                onChange={() => setDeleteAction('remove')}
                className="mt-0.5 text-rose-500 focus:ring-rose-500"
              />
              <div>
                <span className="font-semibold text-rose-300">Remove Canon membership</span>
                <p className="text-[11px] text-[var(--theme-text-secondary)]">Preserves original artifacts in your library, but removes them from Canon</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTierToDelete(null)}
              className="px-3 py-1.5 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting || (deleteAction === 'move' && !targetTierId)}
              onClick={handleConfirmDeleteWithStrategy}
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50"
            >
              {isDeleting ? 'Deleting...' : 'Confirm & Delete Tier'}
            </button>
          </div>
        </div>
      )}

      {/* 2. Create / Edit Form Card */}
      {(isCreating || editingTierId) && !tierToDelete && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/5 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[var(--theme-text-primary)] font-semibold">
              {isCreating ? 'Create Custom Tier' : 'Edit Tier'}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingTierId(null);
              }}
              className="text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[var(--theme-text-secondary)] mb-1">
              Tier Name
            </label>
            <input
              type="text"
              placeholder="e.g. The Formative, The Visionary..."
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg text-[var(--theme-text-primary)] outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[var(--theme-text-secondary)] mb-1">
              Description / Significance
            </label>
            <textarea
              rows={2}
              placeholder="What this tier represents in your cultural spectrum..."
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="w-full p-2.5 text-xs bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg text-[var(--theme-text-primary)] outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[var(--theme-text-secondary)] mb-2">
              Visual Accent Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PALETTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFormColor(c)}
                  style={{ backgroundColor: c }}
                  className={clsx(
                    'w-6 h-6 rounded-full transition-transform cursor-pointer',
                    formColor === c ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-neutral-900' : 'hover:scale-110 opacity-80'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black text-xs font-semibold uppercase tracking-wider transition-all"
            >
              Save Tier
            </button>
          </div>
        </div>
      )}

      {/* 3. Tiers List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-[var(--theme-text-secondary)] font-medium">
            Active Tiers ({tiers.length})
          </span>
          {!isCreating && !editingTierId && !tierToDelete && (
            <button
              type="button"
              onClick={startCreate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] hover:border-[var(--theme-border-strong)] text-[var(--theme-text-primary)] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Tier
            </button>
          )}
        </div>

        <div className="space-y-2">
          {tiers.map((t, idx) => (
            <div
              key={t.id}
              className="p-3.5 rounded-xl border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] transition-colors flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: t.color || '#F59E0B' }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--theme-text-primary)] truncate">
                      {t.name}
                    </span>
                    <span className="text-[10px] text-[var(--theme-text-secondary)] px-1.5 py-0.2 rounded-md bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)]">
                      {countForTier(t.id)} items
                    </span>
                    {Boolean(t.isSystem) && (
                      <span className="text-[10px] text-[var(--theme-text-secondary)] px-1.5 py-0.2 rounded-sm bg-neutral-800">
                        Default
                      </span>
                    )}
                  </div>
                  {t.description && (
                    <p className="text-[11px] text-[var(--theme-text-secondary)] truncate font-light mt-0.5">
                      {t.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMoveOrder(idx, 'up')}
                  disabled={idx === 0}
                  className="p-1 rounded text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] disabled:opacity-20 cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveOrder(idx, 'down')}
                  disabled={idx === tiers.length - 1}
                  className="p-1 rounded text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] disabled:opacity-20 cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="p-1.5 rounded-lg text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-elevated)] transition-colors cursor-pointer"
                  title="Edit tier"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                {tiers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => initiateDelete(t)}
                    className="p-1.5 rounded-lg text-[var(--theme-text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Delete tier"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
