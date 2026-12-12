import React, { useState } from 'react';
import { useArchiveStore } from '../../store/useArchiveStore';
import type { ArchiveFinding } from '../../types/archive';
import { extractPaletteFromImageUrl } from '../../utils/colorSearch';
import {
  Palette,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  FileCheck,
  Check
} from 'lucide-react';
import clsx from 'clsx';

export const PaletteAuditWorkspace: React.FC = () => {
  const { findings, repairMetadata, updateFindingStatus } = useArchiveStore();

  const paletteFindings = findings.filter(f => f.category === 'palettes');

  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [extractedPalettes, setExtractedPalettes] = useState<Record<string, string[]>>({});
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);

  const handleExtractSingle = async (finding: ArchiveFinding) => {
    const post = finding.content;
    if (!post?.image_url || !finding.content_id) return;

    setExtractingId(finding.id);
    try {
      const colors = await extractPaletteFromImageUrl(post.image_url);
      if (colors.length > 0) {
        setExtractedPalettes(prev => ({ ...prev, [finding.id]: colors }));

        await repairMetadata({
          contentId: finding.content_id,
          fields: {
            metadata: {
              palette: {
                primary: colors[0],
                secondary: colors[1] || colors[0],
                accent: colors[2] || colors[0],
                colors
              }
            }
          },
          findingId: finding.id
        });
      } else {
        await updateFindingStatus(finding.id, 'dismissed', 'Could not extract palette from remote image');
      }
    } catch (e) {
      console.error('Palette extraction error:', e);
    } finally {
      setExtractingId(null);
    }
  };

  const handleBatchExtract = async () => {
    setIsBatchProcessing(true);
    for (const finding of paletteFindings) {
      const post = finding.content;
      if (post?.image_url && finding.content_id) {
        try {
          const colors = await extractPaletteFromImageUrl(post.image_url);
          if (colors.length > 0) {
            await repairMetadata({
              contentId: finding.content_id,
              fields: {
                metadata: {
                  palette: {
                    primary: colors[0],
                    secondary: colors[1] || colors[0],
                    accent: colors[2] || colors[0],
                    colors
                  }
                }
              },
              findingId: finding.id
            });
          }
        } catch (_) {}
      }
    }
    setIsBatchProcessing(false);
  };

  return (
    <div className="space-y-6">
      {paletteFindings.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--theme-surface-subtle)] p-4 rounded-2xl border border-[var(--theme-border-subtle)]">
          <div>
            <h3 className="text-sm font-bold text-[var(--theme-text-primary)]">
              Ambient Color Palette Cache
            </h3>
            <p className="text-xs text-[var(--theme-text-secondary)] mt-0.5">
              Cached dominant palettes give your cultural rooms and slideshows instant 0ms ambient lighting.
            </p>
          </div>

          <button
            type="button"
            disabled={isBatchProcessing}
            onClick={handleBatchExtract}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm shrink-0 self-end sm:self-center"
          >
            {isBatchProcessing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Extracting Swatches...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Extract All ({paletteFindings.length})</span>
              </>
            )}
          </button>
        </div>
      )}

      {paletteFindings.length === 0 ? (
        <div className="text-center py-16 bg-[var(--theme-surface-subtle)] rounded-2xl border border-[var(--theme-border-subtle)]">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-70" />
          <h3 className="text-sm font-semibold text-[var(--theme-text-primary)]">
            All visual artwork has cached palettes
          </h3>
          <p className="text-xs text-[var(--theme-text-secondary)] max-w-sm mx-auto mt-1">
            Every visual artifact has its chromatic profile extracted for ambient lighting and color search.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paletteFindings.map(finding => {
            const post = finding.content;
            const isExtracting = extractingId === finding.id;
            const swatches = extractedPalettes[finding.id];

            return (
              <div
                key={finding.id}
                className="bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-[var(--theme-border-strong)] transition-all shadow-sm"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  {post?.image_url ? (
                    <img
                      src={post.image_url}
                      alt={post.title}
                      className="w-12 h-14 object-cover rounded-xl border border-[var(--theme-border-subtle)] shrink-0 bg-neutral-900"
                      onError={e => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-12 h-14 rounded-xl border border-dashed border-[var(--theme-border-subtle)] flex items-center justify-center text-[10px] text-[var(--theme-text-secondary)] shrink-0">
                      No Art
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-[var(--theme-text-primary)] truncate">
                      {post?.title || finding.title}
                    </h4>
                    <div className="text-[11px] text-[var(--theme-text-secondary)] mt-0.5 truncate">
                      {post?.creator || 'Unknown'} • {post?.category || 'visual'}
                    </div>

                    {swatches && (
                      <div className="flex items-center gap-1.5 mt-2">
                        {swatches.map((c, i) => (
                          <div
                            key={i}
                            className="w-4 h-4 rounded-full border border-white/20 shadow-xs"
                            style={{ backgroundColor: c }}
                            title={c}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={() => handleExtractSingle(finding)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] hover:border-violet-500 text-xs font-medium text-[var(--theme-text-primary)] transition-all"
                  >
                    {isExtracting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Palette className="w-3.5 h-3.5 text-violet-400" />
                    )}
                    <span>{isExtracting ? 'Extracting...' : 'Extract Swatches'}</span>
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
