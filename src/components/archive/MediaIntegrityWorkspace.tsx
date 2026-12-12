import React, { useState, useEffect } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveFinding } from '../../types/archive';
import { musicDB } from '../../utils/musicDB';
import {
  Image as ImageIcon,
  Music,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Edit2,
  Save,
  HardDrive,
  FileCheck
} from 'lucide-react';
import clsx from 'clsx';

export const MediaIntegrityWorkspace: React.FC = () => {
  const { findings, repairMetadata, updateFindingStatus } = useArchiveStore();

  const mediaFindings = findings.filter(f => f.category === 'media');

  // Audio integrity state from client-side IndexedDB
  const [audioAudit, setAudioAudit] = useState<{
    totalTracks: number;
    healthyTracks: number;
    missingBlobs: number;
    isLoading: boolean;
  }>({
    totalTracks: 0,
    healthyTracks: 0,
    missingBlobs: 0,
    isLoading: true
  });

  // Image replacement state
  const [editingFindingId, setEditingFindingId] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Audit IndexedDB local audio
  const runAudioAudit = async () => {
    setAudioAudit(prev => ({ ...prev, isLoading: true }));
    try {
      const songs = await musicDB.getAllSongs();
      let missing = 0;
      for (const song of songs) {
        if (song.blobId) {
          const blob = await musicDB.getBlob(song.blobId);
          if (!blob) missing++;
        } else {
          missing++;
        }
      }
      setAudioAudit({
        totalTracks: songs.length,
        healthyTracks: songs.length - missing,
        missingBlobs: missing,
        isLoading: false
      });
    } catch (e) {
      console.error('Audio audit failed:', e);
      setAudioAudit({ totalTracks: 0, healthyTracks: 0, missingBlobs: 0, isLoading: false });
    }
  };

  useEffect(() => {
    runAudioAudit();
  }, []);

  const handleSaveArtwork = async (finding: ArchiveFinding) => {
    if (!finding.content_id || !newImageUrl.trim()) return;
    setIsSaving(true);

    await repairMetadata({
      contentId: finding.content_id,
      fields: {
        image_url: newImageUrl.trim()
      },
      findingId: finding.id
    });

    setIsSaving(false);
    setEditingFindingId(null);
    setNewImageUrl('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Local Audio Storage Diagnostic Card */}
      <div className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--theme-text-primary)]">
                Local Audio Storage (IndexedDB)
              </h3>
              <p className="text-xs text-[var(--theme-text-secondary)]">
                Verifies offline binary audio blobs stored in browser database
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={runAudioAudit}
            disabled={audioAudit.isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-elevated)] text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors self-end sm:self-center"
          >
            <RefreshCw className={clsx('w-3.5 h-3.5', audioAudit.isLoading && 'animate-spin')} />
            <span>Re-verify Audio Blobs</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[var(--theme-border-subtle)]">
          <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)]">
            <span className="text-[11px] text-[var(--theme-text-secondary)]">Total Local Tracks</span>
            <div className="text-lg font-bold text-[var(--theme-text-primary)] mt-0.5">
              {audioAudit.totalTracks}
            </div>
          </div>

          <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)]">
            <span className="text-[11px] text-[var(--theme-text-secondary)]">Intact Offline Audio</span>
            <div className="text-lg font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{audioAudit.healthyTracks}</span>
            </div>
          </div>

          <div className="bg-[var(--theme-surface-elevated)] p-3 rounded-xl border border-[var(--theme-border-subtle)]">
            <span className="text-[11px] text-[var(--theme-text-secondary)]">Missing Blobs</span>
            <div className={clsx('text-lg font-bold mt-0.5', audioAudit.missingBlobs > 0 ? 'text-rose-400' : 'text-[var(--theme-text-secondary)]')}>
              {audioAudit.missingBlobs}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Artwork & Media Findings */}
      {mediaFindings.length === 0 ? (
        <div className="text-center py-14 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <FileCheck className="w-10 h-10 text-[var(--theme-text-secondary)] mx-auto mb-3 opacity-40" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            All media references are valid
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            Every artifact in your library has properly structured artwork references and media paths.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mediaFindings.map(finding => {
            const isEditing = editingFindingId === finding.id;
            const post = finding.content;

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-border-strong)] transition-all shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-300 border-amber-500/30">
                      {finding.severity}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--theme-text-primary)]">
                      {finding.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {!isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateFindingStatus(finding.id, 'dismissed')}
                          className="px-2.5 py-1 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFindingId(finding.id);
                            setNewImageUrl(post?.image_url || '');
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-xs font-medium text-[var(--theme-text-primary)] hover:border-violet-500 transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-violet-400" />
                          <span>Attach Artwork</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingFindingId(null)}
                        className="px-2.5 py-1 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[var(--theme-text-secondary)] mb-3">
                  {finding.explanation}
                </p>

                {/* Inline Artwork Editor */}
                {isEditing ? (
                  <div className="bg-[var(--theme-surface-elevated)] border border-violet-500/30 rounded-xl p-4 space-y-3 animate-fadeIn">
                    <label className="block text-xs font-semibold text-[var(--theme-text-secondary)]">
                      New Artwork Image URL or Path
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="https://images.unsplash.com/... or data:..."
                        value={newImageUrl}
                        onChange={e => setNewImageUrl(e.target.value)}
                        className="flex-1 bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-3 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                      <button
                        type="button"
                        disabled={isSaving || !newImageUrl.trim()}
                        onClick={() => handleSaveArtwork(finding)}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSaving ? 'Saving...' : 'Save & Resolve'}</span>
                      </button>
                    </div>

                    {newImageUrl.trim() && (
                      <div className="pt-2 flex items-center gap-3">
                        <span className="text-[11px] text-[var(--theme-text-secondary)]">Preview:</span>
                        <img
                          src={newImageUrl}
                          alt="Preview"
                          className="w-12 h-14 object-cover rounded-md border border-[var(--theme-border-subtle)] bg-neutral-900"
                          onError={e => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-xs text-[var(--theme-text-secondary)] bg-[var(--theme-surface-elevated)] p-2.5 rounded-xl border border-[var(--theme-border-subtle)]">
                    <div className="w-10 h-10 rounded-md border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] shrink-0">
                      <ImageIcon className="w-4 h-4 opacity-40" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[var(--theme-text-primary)] truncate">
                        {post?.title || 'Untitled'}
                      </div>
                      <div className="text-[11px] opacity-75">
                        Category: {post?.category || 'uncategorized'} • Type: {post?.type}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
