import React, { useEffect, useState } from 'react';
import { useArchiveStore } from '../store/useArchiveStore';
import { HealthBreakdownCard } from '../components/archive/HealthBreakdownCard';
import { ScanControlsModal } from '../components/archive/ScanControlsModal';
import { MergeReviewModal } from '../components/archive/MergeReviewModal';
import { DuplicateReviewWorkspace } from '../components/archive/DuplicateReviewWorkspace';
import { MetadataRepairWorkspace } from '../components/archive/MetadataRepairWorkspace';
import { MediaIntegrityWorkspace } from '../components/archive/MediaIntegrityWorkspace';
import { RelationshipIntegrityWorkspace } from '../components/archive/RelationshipIntegrityWorkspace';
import { UnlinkedArtifactWorkspace } from '../components/archive/UnlinkedArtifactWorkspace';
import { PaletteAuditWorkspace } from '../components/archive/PaletteAuditWorkspace';
import { MergeHistoryWorkspace } from '../components/archive/MergeHistoryWorkspace';
import { ARCHIVE_CATEGORIES, type ArchiveCategory } from '../types/archive';
import {
  ShieldCheck,
  RefreshCw,
  Copy,
  FileText,
  Image,
  GitBranch,
  FolderMinus,
  Palette,
  History,
  Activity,
  AlertTriangle,
  Sliders,
  CheckCircle2,
  Clock
} from 'lucide-react';
import clsx from 'clsx';

type ArchiveWorkspaceTab = 'overview' | 'duplicates' | 'metadata' | 'media' | 'relationships' | 'unlinked' | 'palettes' | 'merges';

export default function ArchiveIntelligence() {
  const {
    overview,
    fetchOverview,
    fetchFindings,
    triggerScan,
    isScanning,
    scanProgressText,
    isLoadingOverview,
    isScanCategoryModalOpen,
    setIsScanCategoryModalOpen,
    setCategoryFilter
  } = useArchiveStore();

  const [activeTab, setActiveTab] = useState<ArchiveWorkspaceTab>('overview');

  useEffect(() => {
    fetchOverview();
    fetchFindings(1);
  }, [fetchOverview, fetchFindings]);

  const handleTabChange = (tab: ArchiveWorkspaceTab) => {
    setActiveTab(tab);
    if (tab === 'overview' || tab === 'merges') {
      setCategoryFilter('all');
    } else {
      setCategoryFilter(tab as ArchiveCategory);
    }
  };

  const counts = overview?.countsByCategory || {
    duplicates: 0,
    metadata: 0,
    media: 0,
    relationships: 0,
    unlinked: 0,
    palettes: 0
  };

  return (
    <div className="w-full h-full max-w-[1600px] mx-auto px-6 md:px-12 py-10 md:py-16 flex flex-col min-h-screen">
      {/* 1. Header & Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-[var(--theme-text-primary)]">
              Archive Intelligence
            </h1>
          </div>
          <p className="text-sm text-[var(--theme-text-secondary)] max-w-2xl leading-relaxed">
            Personal digital librarian and archive maintenance workspace. Detect duplicates, inspect metadata completeness, repair broken links, and preserve your cultural universe with transparent, reversible tools.
          </p>
        </div>

        {/* Global Scan Triggers */}
        <div className="flex items-center gap-3 self-start md:self-center shrink-0">
          <button
            type="button"
            onClick={() => setIsScanCategoryModalOpen(true)}
            disabled={isScanning}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] text-xs font-medium text-[var(--theme-text-primary)] transition-all"
            title="Choose specific diagnostic checks"
          >
            <Sliders className="w-4 h-4 text-violet-400" />
            <span>Targeted Scan...</span>
          </button>

          <button
            type="button"
            onClick={() => triggerScan()}
            disabled={isScanning}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-medium text-xs transition-all shadow-md hover:shadow-violet-600/25"
          >
            <RefreshCw className={clsx('w-4 h-4', isScanning && 'animate-spin')} />
            <span>{isScanning ? (scanProgressText || 'Scanning...') : 'Run Full Diagnostics'}</span>
          </button>
        </div>
      </div>

      {/* 2. Last Scan Status Banner */}
      {overview?.lastScan && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] text-xs text-[var(--theme-text-secondary)]">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-violet-400" />
            <span>
              Last scanned: <strong className="text-[var(--theme-text-primary)]">{new Date(overview.lastScan.started_at).toLocaleString()}</strong>
            </span>
            <span className="opacity-40">•</span>
            <span>Duration: {overview.lastScan.duration_ms}ms</span>
            <span className="opacity-40">•</span>
            <span>{overview.lastScan.records_inspected} items inspected</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Status: Complete</span>
          </div>
        </div>
      )}

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 border-b border-[var(--theme-border-subtle)] no-scrollbar">
        <button
          type="button"
          onClick={() => handleTabChange('overview')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'overview'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <Activity className="w-4 h-4" />
          <span>Health Overview</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('duplicates')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'duplicates'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <Copy className="w-4 h-4" />
          <span>Duplicates</span>
          {counts.duplicates > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'duplicates' ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-300')}>
              {counts.duplicates}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('metadata')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'metadata'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <FileText className="w-4 h-4" />
          <span>Metadata</span>
          {counts.metadata > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'metadata' ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-300')}>
              {counts.metadata}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('media')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'media'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <Image className="w-4 h-4" />
          <span>Media Integrity</span>
          {counts.media > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'media' ? 'bg-white/20 text-white' : 'bg-rose-500/20 text-rose-300')}>
              {counts.media}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('relationships')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'relationships'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <GitBranch className="w-4 h-4" />
          <span>Relationships</span>
          {counts.relationships > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'relationships' ? 'bg-white/20 text-white' : 'bg-rose-500/20 text-rose-300')}>
              {counts.relationships}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('unlinked')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'unlinked'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <FolderMinus className="w-4 h-4" />
          <span>Unlinked</span>
          {counts.unlinked > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'unlinked' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300')}>
              {counts.unlinked}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('palettes')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'palettes'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <Palette className="w-4 h-4" />
          <span>Color Palettes</span>
          {counts.palettes > 0 && (
            <span className={clsx('px-1.5 py-0.2 rounded-full text-[10px]', activeTab === 'palettes' ? 'bg-white/20 text-white' : 'bg-teal-500/20 text-teal-300')}>
              {counts.palettes}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('merges')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all',
            activeTab === 'merges'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-surface-subtle)]'
          )}
        >
          <History className="w-4 h-4" />
          <span>Merge History</span>
        </button>
      </div>

      {/* 4. Active Tab Content */}
      <div className="flex-1">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Health Breakdown & Scoring */}
            <HealthBreakdownCard
              score={overview?.healthScore ?? 100}
              scoreFactors={overview?.scoreFactors}
              totalArtifacts={overview?.totalArtifacts ?? 0}
              accessibleRecords={overview?.accessibleRecords ?? 0}
            />

            {/* Diagnostic Categories Grid */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--theme-text-secondary)] mb-4">
                Diagnostic Workspaces & Findings
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ARCHIVE_CATEGORIES.map(cat => {
                  const count = counts[cat.key] || 0;

                  return (
                    <div
                      key={cat.key}
                      onClick={() => handleTabChange(cat.key as ArchiveWorkspaceTab)}
                      className="bg-[var(--theme-surface-subtle)] hover:bg-[var(--theme-surface-elevated)] border border-[var(--theme-border-subtle)] hover:border-violet-500/40 rounded-2xl p-5 cursor-pointer transition-all shadow-xs group flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-violet-400">
                            {cat.key === 'duplicates' && <Copy className="w-5 h-5" />}
                            {cat.key === 'metadata' && <FileText className="w-5 h-5" />}
                            {cat.key === 'media' && <Image className="w-5 h-5" />}
                            {cat.key === 'relationships' && <GitBranch className="w-5 h-5" />}
                            {cat.key === 'unlinked' && <FolderMinus className="w-5 h-5" />}
                            {cat.key === 'palettes' && <Palette className="w-5 h-5" />}
                          </span>

                          <span
                            className={clsx(
                              'text-xs font-bold px-2.5 py-0.5 rounded-full border',
                              count === 0
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                            )}
                          >
                            {count} {count === 1 ? 'issue' : 'issues'}
                          </span>
                        </div>

                        <h4 className="font-bold text-sm text-[var(--theme-text-primary)] group-hover:text-violet-300 transition-colors mb-1">
                          {cat.label}
                        </h4>
                        <p className="text-xs text-[var(--theme-text-secondary)] leading-relaxed">
                          {cat.shortDescription}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[var(--theme-border-subtle)] flex items-center justify-between text-[11px] text-violet-400 font-medium">
                        <span>Open Workspace</span>
                        <span>→</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'duplicates' && <DuplicateReviewWorkspace />}
        {activeTab === 'metadata' && <MetadataRepairWorkspace />}
        {activeTab === 'media' && <MediaIntegrityWorkspace />}
        {activeTab === 'relationships' && <RelationshipIntegrityWorkspace />}
        {activeTab === 'unlinked' && <UnlinkedArtifactWorkspace />}
        {activeTab === 'palettes' && <PaletteAuditWorkspace />}
        {activeTab === 'merges' && <MergeHistoryWorkspace />}
      </div>

      {/* 5. Modals */}
      <ScanControlsModal
        isOpen={isScanCategoryModalOpen}
        onClose={() => setIsScanCategoryModalOpen(false)}
      />

      <MergeReviewModal />
    </div>
  );
}
