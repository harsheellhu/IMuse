import React, { useState } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveFinding } from '../../types/archive';
import {
  FileText,
  Check,
  X,
  Edit3,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Info,
  Calendar,
  User,
  Tag,
  Save
} from 'lucide-react';
import clsx from 'clsx';

export const MetadataRepairWorkspace: React.FC = () => {
  const { findings, repairMetadata, updateFindingStatus, selectedFindingIds, toggleSelectFinding, batchUpdateStatus } = useArchiveStore();

  const metadataFindings = findings.filter(f => f.category === 'metadata');

  // Currently editing finding state
  const [editingFindingId, setEditingFindingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    title: string;
    creator: string;
    year: string;
    category: string;
    tags: string;
    description: string;
  }>({
    title: '',
    creator: '',
    year: '',
    category: '',
    tags: '',
    description: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = (finding: ArchiveFinding) => {
    setEditingFindingId(finding.id);
    const post = finding.content;
    const meta = post?.metadata || {};
    const tagsArr = Array.isArray(post?.tags) ? post.tags : [];

    setEditForm({
      title: post?.title || '',
      creator: post?.creator || '',
      year: meta.year ? String(meta.year) : '',
      category: post?.category || '',
      tags: tagsArr.join(', '),
      description: post?.description || ''
    });
  };

  const handleQuickCleanTitle = (cleanTitle: string) => {
    setEditForm(prev => ({ ...prev, title: cleanTitle }));
  };

  const handleSaveRepair = async (finding: ArchiveFinding) => {
    if (!finding.content_id) return;
    setIsSaving(true);

    const tagsArray = editForm.tags
      .split(',')
      .map(t => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    const payload = {
      contentId: finding.content_id,
      fields: {
        title: editForm.title.trim(),
        creator: editForm.creator.trim(),
        year: editForm.year ? Number(editForm.year) : undefined,
        category: editForm.category.trim(),
        tags: tagsArray,
        description: editForm.description.trim()
      },
      findingId: finding.id
    };

    await repairMetadata(payload);
    setIsSaving(false);
    setEditingFindingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Batch toolbar if items selected */}
      {selectedFindingIds.length > 0 && (
        <div className="flex items-center justify-between bg-violet-500/10 border border-violet-500/30 p-3 rounded-xl">
          <div className="text-xs font-semibold text-violet-300">
            {selectedFindingIds.length} finding{selectedFindingIds.length === 1 ? '' : 's'} selected
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => batchUpdateStatus('dismissed')}
              className="px-3 py-1.5 rounded-lg border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-elevated)] transition-colors"
            >
              Dismiss Selected
            </button>
            <button
              onClick={() => batchUpdateStatus('resolved')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
            >
              Mark Resolved
            </button>
          </div>
        </div>
      )}

      {metadataFindings.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <FileText className="w-10 h-10 text-[var(--theme-text-secondary)] mx-auto mb-3 opacity-40" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            All metadata is verified & complete
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            No missing creator attributions, release dates, or spam titles detected.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {metadataFindings.map(finding => {
            const isEditing = editingFindingId === finding.id;
            const post = finding.content;
            const evidence = finding.evidence || {};
            const missingFields: string[] = evidence.missingFields || [];
            const issues: string[] = evidence.issues || [];
            const cleanedTitleSuggestion = evidence.cleanedTitle;

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-border-strong)] transition-all shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedFindingIds.includes(finding.id)}
                      onChange={() => toggleSelectFinding(finding.id)}
                      className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500 border-gray-600"
                    />
                    <span
                      className={clsx(
                        'text-xs font-semibold px-2 py-0.5 rounded-full border',
                        finding.severity === 'critical'
                          ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                          : finding.severity === 'warning'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                          : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                      )}
                    >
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
                          onClick={() => startEditing(finding)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] text-xs font-medium text-[var(--theme-text-primary)] hover:border-violet-500 transition-all"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-violet-400" />
                          <span>Repair Details</span>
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

                {/* Issues pills */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {missingFields.map(f => (
                    <span key={f} className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Missing: {f}
                    </span>
                  ))}
                  {issues.map(iss => (
                    <span key={iss} className="text-[11px] px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20">
                      {iss}
                    </span>
                  ))}
                </div>

                {/* Inline Quick Repair Form */}
                {isEditing ? (
                  <div className="bg-[var(--theme-surface-elevated)] border border-violet-500/30 rounded-xl p-4 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Quick Metadata Repair
                      </span>
                      {cleanedTitleSuggestion && (
                        <button
                          type="button"
                          onClick={() => handleQuickCleanTitle(cleanedTitleSuggestion)}
                          className="text-[11px] text-violet-400 hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          Clean Promotional Junk: "{cleanedTitleSuggestion}"
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--theme-text-secondary)] mb-1">
                          Title
                        </label>
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                          className="w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--theme-text-secondary)] mb-1">
                          Creator / Author / Director
                        </label>
                        <input
                          type="text"
                          value={editForm.creator}
                          onChange={e => setEditForm({ ...editForm, creator: e.target.value })}
                          className="w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--theme-text-secondary)] mb-1">
                          Release Year
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 1982"
                          value={editForm.year}
                          onChange={e => setEditForm({ ...editForm, year: e.target.value })}
                          className="w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--theme-text-secondary)] mb-1">
                          Tags (comma separated)
                        </label>
                        <input
                          type="text"
                          placeholder="sci-fi, classic, cyberpunk"
                          value={editForm.tags}
                          onChange={e => setEditForm({ ...editForm, tags: e.target.value })}
                          className="w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--theme-text-secondary)] mb-1">
                        Synopsis / Personal Notes
                      </label>
                      <textarea
                        rows={2}
                        value={editForm.description}
                        onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                        className="w-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--theme-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingFindingId(null)}
                        className="px-3 py-1.5 text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveRepair(finding)}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-all shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSaving ? 'Saving...' : 'Save & Resolve Finding'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 text-xs text-[var(--theme-text-secondary)] bg-[var(--theme-surface-elevated)] p-2.5 rounded-xl border border-[var(--theme-border-subtle)]">
                    {post?.image_url && (
                      <img
                        src={post.image_url}
                        alt=""
                        className="w-10 h-10 object-cover rounded-md border border-[var(--theme-border-subtle)] shrink-0"
                        onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[var(--theme-text-primary)] truncate">
                        {post?.title || 'Untitled'}
                      </div>
                      <div className="truncate text-[11px] opacity-80">
                        {post?.creator ? `Creator: ${post.creator}` : 'No creator'} • {post?.category || 'uncategorized'}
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
