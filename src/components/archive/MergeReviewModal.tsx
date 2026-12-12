import React, { useState, useEffect } from 'react';
import { Dialog } from '../dialog/Dialog';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveArtifact } from '../../types/archive';
import {
  ArrowRight,
  Check,
  ShieldCheck,
  AlertTriangle,
  Folder,
  Compass,
  Star,
  Tag,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import clsx from 'clsx';

export const MergeReviewModal: React.FC = () => {
  const { isMergeModalOpen, closeMergeModal, mergeTargetFinding, executeMerge } = useArchiveStore();

  const primary: ArchiveArtifact | null = mergeTargetFinding?.content || null;
  const candidate: ArchiveArtifact | null = mergeTargetFinding?.candidateContent || null;

  // Selected canonical survivor: 'primary' or 'candidate'
  const [survivingSide, setSurvivingSide] = useState<'primary' | 'candidate'>('primary');

  // Field resolutions
  const [chosenTitle, setChosenTitle] = useState<string>('');
  const [chosenCreator, setChosenCreator] = useState<string>('');
  const [chosenDescriptionMode, setChosenDescriptionMode] = useState<'primary' | 'candidate' | 'combine'>('combine');
  const [chosenImage, setChosenImage] = useState<string>('');
  const [chosenCategory, setChosenCategory] = useState<string>('');
  const [combineTags, setCombineTags] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [mergeError, setMergeError] = useState<string | null>(null);

  // Initialize field resolution defaults when modal opens
  useEffect(() => {
    if (primary && candidate) {
      setSurvivingSide('primary');
      setChosenTitle(primary.title || candidate.title || '');
      setChosenCreator(primary.creator || candidate.creator || '');
      setChosenDescriptionMode('combine');
      setChosenImage(primary.image_url || candidate.image_url || '');
      setChosenCategory(primary.category || candidate.category || '');
      setCombineTags(true);
      setMergeError(null);
    }
  }, [primary, candidate]);

  if (!primary || !candidate) {
    return null;
  }

  const differingFields: string[] = mergeTargetFinding?.evidence?.differingFields || [];

  const handleExecute = async () => {
    const surviving = survivingSide === 'primary' ? primary : candidate;
    const merged = survivingSide === 'primary' ? candidate : primary;

    setIsSubmitting(true);
    setMergeError(null);

    // Compute final description
    let finalDesc = surviving.description || '';
    if (chosenDescriptionMode === 'combine') {
      const otherDesc = merged.description || '';
      if (finalDesc && otherDesc && finalDesc !== otherDesc) {
        finalDesc = `${finalDesc}\n\n[Merged Note]: ${otherDesc}`;
      } else if (!finalDesc) {
        finalDesc = otherDesc;
      }
    } else if (chosenDescriptionMode === 'candidate') {
      finalDesc = candidate.description || '';
    } else {
      finalDesc = primary.description || '';
    }

    const payload = {
      survivingId: surviving.id,
      mergedId: merged.id,
      findingId: mergeTargetFinding?.id,
      fieldResolutions: {
        title: chosenTitle || surviving.title,
        creator: chosenCreator || surviving.creator,
        description: finalDesc,
        image_url: chosenImage || surviving.image_url,
        category: chosenCategory || surviving.category
      },
      combineTags,
      preserveNotes: chosenDescriptionMode === 'combine'
    };

    const success = await executeMerge(payload);
    setIsSubmitting(false);

    if (!success) {
      setMergeError('Merge failed. Please try again.');
    }
  };

  return (
    <Dialog
      isOpen={isMergeModalOpen}
      onClose={closeMergeModal}
      title="Safe Cultural Merge Workspace"
      description="Review candidate artifacts side by side, select the canonical surviving record, and resolve conflicting fields. No data is lost: relationships, collections, and notes are preserved."
      size="fullscreen"
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-4">
          <div className="flex items-center gap-2 text-xs text-[var(--theme-text-secondary)]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Atomic SQLite transaction • Safe snapshot recorded in reversible merge history</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeMergeModal}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecute}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-medium text-sm transition-all shadow-md hover:shadow-violet-600/25"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Merging Artifacts...' : 'Confirm & Execute Merge'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-6 max-w-5xl mx-auto py-2">
        {mergeError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {mergeError}
          </div>
        )}

        {/* 1. Surviving Artifact Selector Header */}
        <div className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-xl p-4 flex items-center justify-between">
          <div className="text-sm font-semibold text-[var(--theme-text-primary)]">
            Step 1: Choose the Surviving (Canonical) Artifact
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setSurvivingSide('primary')}
              className={clsx(
                'px-3 py-1.5 rounded-lg border font-medium transition-all flex items-center gap-1.5',
                survivingSide === 'primary'
                  ? 'border-violet-500 bg-violet-500/15 text-violet-300 shadow-sm'
                  : 'border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]'
              )}
            >
              {survivingSide === 'primary' && <Check className="w-3.5 h-3.5" />}
              <span>Keep Record A as Canonical</span>
            </button>

            <button
              type="button"
              onClick={() => setSurvivingSide('candidate')}
              className={clsx(
                'px-3 py-1.5 rounded-lg border font-medium transition-all flex items-center gap-1.5',
                survivingSide === 'candidate'
                  ? 'border-violet-500 bg-violet-500/15 text-violet-300 shadow-sm'
                  : 'border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]'
              )}
            >
              {survivingSide === 'candidate' && <Check className="w-3.5 h-3.5" />}
              <span>Keep Record B as Canonical</span>
            </button>
          </div>
        </div>

        {/* 2. Side-by-Side Artifact Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Record A */}
          <div
            className={clsx(
              'border rounded-2xl p-5 transition-all flex flex-col',
              survivingSide === 'primary'
                ? 'border-violet-500/60 bg-violet-500/5 shadow-md ring-1 ring-violet-500/20'
                : 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] opacity-85'
            )}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]">
                Record A (ID: {primary.id.slice(0, 10)}...)
              </span>
              {survivingSide === 'primary' && (
                <span className="text-xs font-bold text-violet-400 bg-violet-500/20 px-2.5 py-1 rounded-md flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Canonical Survivor
                </span>
              )}
            </div>

            <div className="flex gap-4 items-start mb-4">
              {primary.image_url ? (
                <img
                  src={primary.image_url}
                  alt={primary.title}
                  className="w-24 h-28 object-cover rounded-xl border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                  onError={e => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-24 h-28 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-xs text-[var(--theme-text-secondary)] shrink-0">
                  No Artwork
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base text-[var(--theme-text-primary)] leading-snug mb-1">
                  {primary.title}
                </h3>
                <div className="text-xs text-[var(--theme-text-secondary)] mb-2">
                  by <span className="font-semibold text-[var(--theme-text-primary)]">{primary.creator || 'Unknown'}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)] border border-[var(--theme-border-subtle)]">
                    {primary.category || 'Uncategorized'}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)] border border-[var(--theme-border-subtle)]">
                    Type: {primary.type}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-[var(--theme-text-secondary)] bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)] flex-1 leading-relaxed mb-3">
              {primary.description || <span className="italic opacity-60">No description recorded.</span>}
            </div>

            {/* Tags */}
            {Array.isArray(primary.tags) && primary.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-auto">
                {primary.tags.map(t => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Record B */}
          <div
            className={clsx(
              'border rounded-2xl p-5 transition-all flex flex-col',
              survivingSide === 'candidate'
                ? 'border-violet-500/60 bg-violet-500/5 shadow-md ring-1 ring-violet-500/20'
                : 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] opacity-85'
            )}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]">
                Record B (ID: {candidate.id.slice(0, 10)}...)
              </span>
              {survivingSide === 'candidate' && (
                <span className="text-xs font-bold text-violet-400 bg-violet-500/20 px-2.5 py-1 rounded-md flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Canonical Survivor
                </span>
              )}
            </div>

            <div className="flex gap-4 items-start mb-4">
              {candidate.image_url ? (
                <img
                  src={candidate.image_url}
                  alt={candidate.title}
                  className="w-24 h-28 object-cover rounded-xl border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                  onError={e => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-24 h-28 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-xs text-[var(--theme-text-secondary)] shrink-0">
                  No Artwork
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base text-[var(--theme-text-primary)] leading-snug mb-1">
                  {candidate.title}
                </h3>
                <div className="text-xs text-[var(--theme-text-secondary)] mb-2">
                  by <span className="font-semibold text-[var(--theme-text-primary)]">{candidate.creator || 'Unknown'}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)] border border-[var(--theme-border-subtle)]">
                    {candidate.category || 'Uncategorized'}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--theme-surface-elevated)] text-[var(--theme-text-secondary)] border border-[var(--theme-border-subtle)]">
                    Type: {candidate.type}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-[var(--theme-text-secondary)] bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)] flex-1 leading-relaxed mb-3">
              {candidate.description || <span className="italic opacity-60">No description recorded.</span>}
            </div>

            {/* Tags */}
            {Array.isArray(candidate.tags) && candidate.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-auto">
                {candidate.tags.map(t => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Field Resolution & Customization */}
        <div className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <h4 className="text-sm font-bold text-[var(--theme-text-primary)]">
              Step 2: Field Conflict Resolution
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title Choice */}
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-secondary)] mb-1">
                Resolved Title
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chosenTitle}
                  onChange={e => setChosenTitle(e.target.value)}
                  className="flex-1 bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-lg px-3 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>
              <div className="flex gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setChosenTitle(primary.title)}
                  className="text-[10px] text-violet-400 hover:underline"
                >
                  Use A's Title
                </button>
                <span className="text-gray-500 text-[10px]">•</span>
                <button
                  type="button"
                  onClick={() => setChosenTitle(candidate.title)}
                  className="text-[10px] text-violet-400 hover:underline"
                >
                  Use B's Title
                </button>
              </div>
            </div>

            {/* Creator Choice */}
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-secondary)] mb-1">
                Resolved Creator / Author
              </label>
              <input
                type="text"
                value={chosenCreator}
                onChange={e => setChosenCreator(e.target.value)}
                className="w-full bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] rounded-lg px-3 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
              <div className="flex gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setChosenCreator(primary.creator)}
                  className="text-[10px] text-violet-400 hover:underline"
                >
                  Use A's Creator
                </button>
                <span className="text-gray-500 text-[10px]">•</span>
                <button
                  type="button"
                  onClick={() => setChosenCreator(candidate.creator)}
                  className="text-[10px] text-violet-400 hover:underline"
                >
                  Use B's Creator
                </button>
              </div>
            </div>
          </div>

          {/* Description Mode */}
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-secondary)] mb-2">
              Description & Personal Notes
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setChosenDescriptionMode('combine')}
                className={clsx(
                  'p-2.5 rounded-xl border text-left text-xs transition-all flex items-start gap-2',
                  chosenDescriptionMode === 'combine'
                    ? 'border-violet-500 bg-violet-500/15 text-[var(--theme-text-primary)]'
                    : 'border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]'
                )}
              >
                <Check className={clsx('w-3.5 h-3.5 mt-0.5', chosenDescriptionMode === 'combine' ? 'text-violet-400' : 'opacity-0')} />
                <div>
                  <div className="font-semibold">Combine Both Notes</div>
                  <div className="text-[10px] opacity-75">Merges descriptions together so neither is lost</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChosenDescriptionMode('primary')}
                className={clsx(
                  'p-2.5 rounded-xl border text-left text-xs transition-all flex items-start gap-2',
                  chosenDescriptionMode === 'primary'
                    ? 'border-violet-500 bg-violet-500/15 text-[var(--theme-text-primary)]'
                    : 'border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]'
                )}
              >
                <Check className={clsx('w-3.5 h-3.5 mt-0.5', chosenDescriptionMode === 'primary' ? 'text-violet-400' : 'opacity-0')} />
                <div>
                  <div className="font-semibold">Keep Record A's Only</div>
                  <div className="text-[10px] opacity-75">Use primary artifact's text</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChosenDescriptionMode('candidate')}
                className={clsx(
                  'p-2.5 rounded-xl border text-left text-xs transition-all flex items-start gap-2',
                  chosenDescriptionMode === 'candidate'
                    ? 'border-violet-500 bg-violet-500/15 text-[var(--theme-text-primary)]'
                    : 'border-[var(--theme-border-subtle)] text-[var(--theme-text-secondary)]'
                )}
              >
                <Check className={clsx('w-3.5 h-3.5 mt-0.5', chosenDescriptionMode === 'candidate' ? 'text-violet-400' : 'opacity-0')} />
                <div>
                  <div className="font-semibold">Keep Record B's Only</div>
                  <div className="text-[10px] opacity-75">Use candidate artifact's text</div>
                </div>
              </button>
            </div>
          </div>

          {/* Tags handling */}
          <div className="pt-2 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[var(--theme-text-primary)] font-medium">
              <input
                type="checkbox"
                checked={combineTags}
                onChange={e => setCombineTags(e.target.checked)}
                className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500 border-gray-600"
              />
              <span>Combine unique tags from both records</span>
            </label>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
