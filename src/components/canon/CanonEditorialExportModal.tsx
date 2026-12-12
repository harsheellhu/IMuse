import React, { useState } from 'react';
import { BookOpen, Printer, Copy, Download, Check, Sparkles } from 'lucide-react';
import { Dialog } from '../dialog/Dialog';
import { useCanonStore } from '../../store/useCanonStore';
import { OptimizedImage } from '../ui/OptimizedImage';
import clsx from 'clsx';

interface CanonEditorialExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CanonEditorialExportModal({ isOpen, onClose }: CanonEditorialExportModalProps) {
  const { entries, tiers } = useCanonStore();

  const [title, setTitle] = useState('Personal Cultural Canon');
  const [subtitle, setSubtitle] = useState('An archive of what stays with me.');
  const [selectedTierFilter, setSelectedTierFilter] = useState<string>('all');
  const [copied, setCopied] = useState(false);

  const filteredEntries = selectedTierFilter === 'all'
    ? entries
    : entries.filter((e) => e.tierId === selectedTierFilter);

  // Group by tier
  const tierGroups = tiers
    .map((tier) => ({
      tier,
      items: filteredEntries.filter((e) => e.tierId === tier.id)
    }))
    .filter((g) => g.items.length > 0);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    const exportData = {
      title,
      subtitle,
      exportedAt: new Date().toISOString(),
      entryCount: filteredEntries.length,
      tiers: tiers,
      entries: filteredEntries.map((e) => ({
        id: e.id,
        title: e.artifact.title,
        type: e.artifact.type,
        category: e.artifact.category,
        creator: e.artifact.creator,
        imageUrl: e.artifact.imageUrl,
        tier: e.tier?.name,
        evaluations: e.evaluations,
        reflection: e.reflection
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imuse-personal-canon-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = () => {
    let md = `# ${title}\n*${subtitle}*\n\n`;
    for (const group of tierGroups) {
      md += `## ${group.tier.name}\n> ${group.tier.description}\n\n`;
      for (const item of group.items) {
        md += `### ${item.artifact.title}\n`;
        if (item.artifact.creator) md += `**Creator:** ${item.artifact.creator}  \n`;
        md += `**Category:** ${item.artifact.category || item.artifact.type}  \n`;
        if (item.reflection?.whyItMatters) {
          md += `\n*Why it matters:*\n> ${item.reflection.whyItMatters}\n\n`;
        }
        if (item.evaluations && item.evaluations.length > 0) {
          const rated = item.evaluations.filter((ev) => ev.score !== null);
          if (rated.length > 0) {
            md += `**Evaluations:** ` + rated.map((r) => `${r.dimension.replace('_', ' ')}: ${r.score}/10`).join(' · ') + '\n\n';
          }
        }
        md += '---\n\n';
      }
    }

    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="fullscreen"
      title="Personal Canon Catalogue Export"
      description="Preview and export your curated cultural universe as a print-ready catalogue or digital archive."
      headerIcon={<BookOpen className="w-4 h-4 text-accent-primary" />}
      bodyClassName="p-0 flex flex-col h-full bg-bg-base"
    >
      {/* Top Toolbar */}
      <div className="p-4 border-b border-border-subtle bg-surface/70 flex flex-wrap items-center justify-between gap-4 shrink-0 no-print">
        <div className="flex items-center gap-4 flex-wrap">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-9 px-3 text-sm font-serif font-medium bg-bg-base border border-border-subtle rounded-lg text-text-primary outline-none focus:border-accent-primary min-w-[240px]"
            placeholder="Catalogue Title"
          />
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="h-9 px-3 text-xs bg-bg-base border border-border-subtle rounded-lg text-text-secondary outline-none focus:border-accent-primary min-w-[260px]"
            placeholder="Catalogue Subtitle"
          />

          <select
            value={selectedTierFilter}
            onChange={(e) => setSelectedTierFilter(e.target.value)}
            className="h-9 px-3 text-xs bg-bg-base border border-border-subtle rounded-lg text-text-secondary outline-none focus:border-accent-primary cursor-pointer"
          >
            <option value="all">All Tiers ({entries.length} artifacts)</option>
            {tiers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-lg bg-surface border border-border-subtle hover:border-text-primary/40 text-text-primary transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJSON}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-lg bg-surface border border-border-subtle hover:border-text-primary/40 text-text-primary transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download JSON</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-text-primary text-bg-base font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Catalogue</span>
          </button>
        </div>
      </div>

      {/* Catalogue Preview (Print-ready document) */}
      <div className="flex-1 overflow-y-auto p-8 md:p-16 max-w-4xl mx-auto w-full space-y-16 print:p-0 print:max-w-none">
        {/* Cover / Masthead */}
        <div className="text-center pb-12 border-b border-border-subtle/80 space-y-3">
          <span className="text-[10px] uppercase tracking-[0.4em] text-accent-primary font-semibold">
            IMuse Curated Archive
          </span>
          <h1 className="font-serif text-4xl md:text-5xl font-light text-text-primary tracking-tight">
            {title}
          </h1>
          <p className="text-sm font-light text-text-secondary max-w-lg mx-auto italic font-serif">
            "{subtitle}"
          </p>
          <div className="pt-2 text-[11px] text-text-muted">
            {filteredEntries.length} Curated Cultural Artifacts · Generated {new Date().toLocaleDateString()}
          </div>
        </div>

        {/* Tier Groupings */}
        {tierGroups.map(({ tier, items }) => (
          <section key={tier.id} className="space-y-8 break-inside-avoid">
            <div className="border-b border-border-subtle pb-3 flex items-baseline justify-between">
              <div>
                <h2 className="font-serif text-2xl text-text-primary flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: tier.color || '#F59E0B' }}
                  />
                  {tier.name}
                </h2>
                <p className="text-xs text-text-muted font-light mt-0.5">{tier.description}</p>
              </div>
              <span className="text-xs text-text-muted font-mono">{items.length} works</span>
            </div>

            <div className="space-y-10">
              {items.map((entry) => {
                const img = entry.artifact.imageUrl || entry.artifact.coverImage || entry.artifact.posterImage;
                const rated = entry.evaluations?.filter((e) => e.score !== null) || [];

                return (
                  <article
                    key={entry.id}
                    className="p-6 rounded-2xl bg-surface/30 border border-border-subtle/70 grid grid-cols-1 md:grid-cols-3 gap-6 break-inside-avoid"
                  >
                    {/* Artwork image */}
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-bg-secondary shrink-0">
                      <OptimizedImage
                        src={img}
                        alt={entry.artifact.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Metadata & Reflection */}
                    <div className="md:col-span-2 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-widest text-accent-primary font-semibold">
                            {entry.artifact.category || entry.artifact.type}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl text-text-primary font-medium mt-1">
                          {entry.artifact.title}
                        </h3>
                        {entry.artifact.creator && (
                          <p className="text-xs text-text-secondary font-light">
                            {entry.artifact.creator}
                          </p>
                        )}

                        {/* Reflections */}
                        {entry.reflection?.whyItMatters && (
                          <div className="mt-3">
                            <span className="text-[10px] uppercase tracking-wider text-text-muted font-medium block">
                              Why It Matters
                            </span>
                            <p className="text-xs text-text-secondary font-serif italic mt-0.5 leading-relaxed">
                              "{entry.reflection.whyItMatters}"
                            </p>
                          </div>
                        )}

                        {entry.reflection?.favoriteMoment && (
                          <div className="mt-2 text-xs text-text-secondary font-light">
                            <strong className="font-medium text-text-primary">Key Moment: </strong>
                            {entry.reflection.favoriteMoment}
                          </div>
                        )}
                      </div>

                      {/* Evaluations */}
                      {rated.length > 0 && (
                        <div className="pt-3 border-t border-border-subtle/40 flex flex-wrap gap-2 text-[11px]">
                          {rated.map((ev) => (
                            <span
                              key={ev.dimension}
                              className="px-2 py-0.5 rounded bg-bg-elevated text-text-secondary border border-border-subtle"
                            >
                              {ev.dimension.replace('_', ' ')}: <strong className="text-text-primary">{ev.score}/10</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
