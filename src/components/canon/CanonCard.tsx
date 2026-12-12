import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Crown, Edit3, ExternalLink, Sparkles, MoreVertical, Trash2, ArrowUp, ArrowDown, HelpCircle, AlertCircle } from 'lucide-react';
import type { CanonEntry } from '../../types/canon';
import { useCanonStore } from '../../store/useCanonStore';
import { useStore } from '../../store/useStore';
import { OptimizedImage } from '../ui/OptimizedImage';
import { showConfirm } from '../dialog';
import clsx from 'clsx';

interface CanonCardProps {
  key?: React.Key;
  entry: CanonEntry;
  onEdit?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  className?: string;
  layout?: 'grid' | 'masonry' | 'editorial' | 'minimal';
}

export function CanonCard({
  entry,
  onEdit,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
  className,
  layout = 'grid'
}: CanonCardProps) {
  const { openViewer } = useStore();
  const { tiers, openCanonEditor, moveEntryToTier, removeEntryFromCanon } = useCanonStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isChangingTier, setIsChangingTier] = useState(false);

  const { artifact, tier, createdAt } = entry;
  const isUnavailable = !artifact || artifact.isUnavailable || (!artifact.title && !artifact.type);

  // Formatting date added
  const dateAddedFormatted = createdAt ? new Date(createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }) : '';

  // 1. Missing / Unavailable Artifact Graceful Fallback
  if (isUnavailable) {
    return (
      <div className={clsx(
        'rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 flex flex-col justify-between gap-3 text-left transition-all',
        className
      )}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300">
                Unavailable
              </span>
              {tier && (
                <span className="text-[10px] font-semibold text-[var(--theme-text-secondary)]">
                  Tier: {tier.name}
                </span>
              )}
            </div>
            <h4 className="font-bold text-xs text-[var(--theme-text-primary)]">
              Original Artifact Unavailable
            </h4>
            <p className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5 line-clamp-2">
              Source artifact (ID: {entry.contentId?.slice(0, 12)}...) was removed from your library.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => removeEntryFromCanon(entry.id)}
          className="self-end flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
        >
          <Trash2 className="w-3 h-3" />
          <span>Remove from Canon</span>
        </button>
      </div>
    );
  }

  // 2. Normal Valid Artifact
  const image = artifact.imageUrl || artifact.coverImage || artifact.posterImage;
  const tierColor = tier?.color || '#F59E0B';

  const handleCardClick = () => {
    openViewer({
      id: artifact.id,
      type: (artifact.type as any) || 'post',
      data: artifact
    });
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit();
    } else {
      openCanonEditor(entry);
    }
  };

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);

    const confirmed = await showConfirm({
      title: 'Remove from Personal Canon?',
      message: `"${artifact.title || 'This item'}" will be removed from your Canon hierarchy. The source artifact remains preserved in your library.`,
      confirmText: 'Remove Membership',
      variant: 'danger'
    });

    if (confirmed) {
      await removeEntryFromCanon(entry.id);
    }
  };

  const handleSelectNewTier = async (e: React.MouseEvent, targetTierId: string) => {
    e.stopPropagation();
    await moveEntryToTier(entry.id, targetTierId);
    setIsChangingTier(false);
    setMenuOpen(false);
  };

  // Determine aspect ratio class
  let aspectRatioClass = 'aspect-[4/5]';
  if (artifact.type === 'book' || artifact.type === 'film') {
    aspectRatioClass = 'aspect-[2/3]';
  } else if (artifact.type === 'music') {
    aspectRatioClass = 'aspect-square';
  } else if (artifact.type === 'place') {
    aspectRatioClass = 'aspect-[16/10]';
  }

  // Minimal layout variant
  if (layout === 'minimal') {
    return (
      <div
        onClick={handleCardClick}
        className={clsx(
          'group p-3 rounded-xl border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] transition-all flex items-center justify-between gap-3 cursor-pointer shadow-xs',
          className
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          {image ? (
            <img
              src={image}
              alt={artifact.title}
              className="w-10 h-12 object-cover rounded-md border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
              onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
            />
          ) : (
            <div className="w-10 h-12 rounded-md border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
              Art
            </div>
          )}

          <div className="min-w-0">
            <h4 className="text-xs font-bold text-[var(--theme-text-primary)] truncate">
              {artifact.title}
            </h4>
            <div className="text-[11px] text-[var(--theme-text-secondary)] truncate">
              {artifact.creator || 'Unknown'} • {artifact.category || artifact.type}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tier && (
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 border"
              style={{
                backgroundColor: `${tierColor}15`,
                color: tierColor,
                borderColor: `${tierColor}30`
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tierColor }} />
              {tier.name}
            </span>
          )}

          <button
            type="button"
            onClick={handleEditClick}
            className="p-1 rounded text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]"
            title="Edit Canon Entry"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Editorial / List layout variant
  if (layout === 'editorial') {
    return (
      <div
        onClick={handleCardClick}
        className={clsx(
          'group p-4 rounded-2xl border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer shadow-xs',
          className
        )}
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
          {image ? (
            <img
              src={image}
              alt={artifact.title}
              className="w-16 h-20 object-cover rounded-xl border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900 shadow-sm"
              onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
            />
          ) : (
            <div className="w-16 h-20 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-xs text-[var(--theme-text-secondary)] shrink-0">
              No Cover
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]">
                {artifact.category || artifact.type}
              </span>
              {tier && (
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 border"
                  style={{
                    backgroundColor: `${tierColor}15`,
                    color: tierColor,
                    borderColor: `${tierColor}30`
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tierColor }} />
                  {tier.name}
                </span>
              )}
            </div>

            <h4 className="text-sm font-bold text-[var(--theme-text-primary)] truncate">
              {artifact.title}
            </h4>
            <p className="text-xs text-[var(--theme-text-secondary)] truncate mt-0.5">
              by <span className="font-semibold text-[var(--theme-text-primary)]">{artifact.creator || 'Unknown'}</span>
            </p>
            {dateAddedFormatted && (
              <span className="text-[10px] text-[var(--theme-text-secondary)] opacity-70 mt-1 block">
                Added {dateAddedFormatted}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
          {onMoveUp && (
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={(e) => { e.stopPropagation(); onMoveUp(); }}
              className="p-1.5 rounded-lg text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] disabled:opacity-20"
              title="Move Up in Rank"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={(e) => { e.stopPropagation(); onMoveDown(); }}
              className="p-1.5 rounded-lg text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] disabled:opacity-20"
              title="Move Down in Rank"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleEditClick}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-primary)] hover:border-amber-500 transition-colors"
          >
            <Edit3 className="w-3 h-3 text-amber-500" />
            <span>Edit</span>
          </button>
        </div>
      </div>
    );
  }

  // Default Grid / Masonry Layout Card
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={clsx(
        'group relative flex flex-col rounded-2xl bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] hover:border-[var(--theme-border-strong)] transition-all duration-300 overflow-hidden shadow-xs hover:shadow-lg cursor-pointer',
        className
      )}
      onClick={handleCardClick}
    >
      {/* Artwork Container */}
      <div className={clsx('relative w-full overflow-hidden bg-neutral-900 select-none', aspectRatioClass)}>
        <OptimizedImage
          src={image}
          alt={artifact.title}
          fallbackText={artifact.title}
          optimizeOptions={{ width: 640, quality: 80, format: 'webp' }}
          className="w-full h-full object-cover transform transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-60 group-hover:opacity-40 transition-opacity pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-auto">
          {tier ? (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wide shadow-sm backdrop-blur-md border border-white/10"
              style={{
                backgroundColor: `${tierColor}30`,
                color: tierColor
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tierColor }} />
              {tier.name}
            </span>
          ) : (
            <span className="text-[10px] font-medium text-neutral-400 bg-neutral-900/60 px-2 py-0.5 rounded-full">
              Unassigned
            </span>
          )}

          {/* Context Menu Button */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
                setIsChangingTier(false);
              }}
              className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              title="More actions"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {/* Dropdown Menu */}
            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-8 w-48 rounded-xl bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] shadow-xl p-1.5 z-30 text-xs text-[var(--theme-text-primary)] space-y-1 animate-fadeIn"
              >
                {!isChangingTier ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsChangingTier(true)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--theme-surface-subtle)] flex items-center justify-between"
                    >
                      <span>Move to Tier</span>
                      <span className="text-[10px] text-amber-400 font-bold">→</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        setMenuOpen(false);
                        handleCardClick();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--theme-surface-subtle)] flex items-center gap-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        setMenuOpen(false);
                        handleEditClick(e);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--theme-surface-subtle)] flex items-center gap-2"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Entry</span>
                    </button>

                    <div className="h-px bg-[var(--theme-border-subtle)] my-1" />

                    <button
                      type="button"
                      onClick={handleRemove}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove from Canon</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-1">
                    <div className="px-2 py-1 text-[10px] uppercase font-bold text-[var(--theme-text-secondary)] border-b border-[var(--theme-border-subtle)] mb-1">
                      Choose Tier:
                    </div>
                    {tiers.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => handleSelectNewTier(e, t.id)}
                        className={clsx(
                          'w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--theme-surface-subtle)] text-[11px] flex items-center gap-2',
                          t.id === tier?.id && 'font-bold text-amber-400'
                        )}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color || '#F59E0B' }} />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setIsChangingTier(false)}
                      className="w-full text-left px-2 py-1 text-[10px] text-[var(--theme-text-secondary)] hover:underline mt-1"
                    >
                      ← Back
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Metadata Overlay */}
        <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md border border-white/10 text-white/80">
              {artifact.category || artifact.type}
            </span>
          </div>
          <h3 className="text-sm font-bold text-white leading-snug truncate drop-shadow-md">
            {artifact.title}
          </h3>
          <p className="text-xs text-white/80 truncate drop-shadow-xs">
            by {artifact.creator || 'Unknown'}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
