import React, { useState } from 'react';
import { Dialog } from '../dialog/Dialog';
import { ARCHIVE_CATEGORIES, type ArchiveCategory } from '../../types/archive';
import { useArchiveStore } from '../../store/useArchiveStore';
import {
  Copy,
  FileText,
  Image,
  GitBranch,
  FolderMinus,
  Palette,
  RefreshCw,
  CheckSquare,
  Square
} from 'lucide-react';

interface ScanControlsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_ICONS: Record<ArchiveCategory, React.ReactNode> = {
  duplicates: <Copy className="w-5 h-5" />,
  metadata: <FileText className="w-5 h-5" />,
  media: <Image className="w-5 h-5" />,
  relationships: <GitBranch className="w-5 h-5" />,
  unlinked: <FolderMinus className="w-5 h-5" />,
  palettes: <Palette className="w-5 h-5" />
};

export const ScanControlsModal: React.FC<ScanControlsModalProps> = ({ isOpen, onClose }) => {
  const { triggerScan, isScanning } = useArchiveStore();
  const [selectedCategories, setSelectedCategories] = useState<ArchiveCategory[]>(
    ARCHIVE_CATEGORIES.map(c => c.key)
  );

  const toggleCategory = (key: ArchiveCategory) => {
    if (selectedCategories.includes(key)) {
      setSelectedCategories(selectedCategories.filter(k => k !== key));
    } else {
      setSelectedCategories([...selectedCategories, key]);
    }
  };

  const selectAll = () => {
    setSelectedCategories(ARCHIVE_CATEGORIES.map(c => c.key));
  };

  const deselectAll = () => {
    setSelectedCategories([]);
  };

  const handleStartScan = async () => {
    if (selectedCategories.length === 0) return;
    await triggerScan(selectedCategories);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Run Archive Diagnostics"
      description="Choose the integrity scopes to inspect. All scans are read-only and will never alter or delete your data automatically."
      size="expanded"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
            >
              Select All
            </button>
            <span className="text-[var(--theme-text-secondary)] opacity-40">•</span>
            <button
              type="button"
              onClick={deselectAll}
              className="text-xs text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
            >
              Clear
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isScanning}
              className="px-4 py-2 text-sm text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleStartScan}
              disabled={isScanning || selectedCategories.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-medium text-sm transition-all shadow-md hover:shadow-violet-600/25"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Scanning Archive...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Run Diagnostics ({selectedCategories.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-2">
        {ARCHIVE_CATEGORIES.map(cat => {
          const isSelected = selectedCategories.includes(cat.key);
          return (
            <div
              key={cat.key}
              onClick={() => toggleCategory(cat.key)}
              className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-3.5 ${
                isSelected
                  ? 'border-violet-500/50 bg-violet-500/10'
                  : 'border-[var(--theme-border-subtle)] bg-[var(--theme-surface-subtle)] opacity-70 hover:opacity-100'
              }`}
            >
              <div className="mt-0.5 text-violet-400">
                {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-gray-500" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[var(--theme-text-secondary)]">{CATEGORY_ICONS[cat.key]}</span>
                  <span className="font-semibold text-sm text-[var(--theme-text-primary)]">
                    {cat.label}
                  </span>
                </div>
                <p className="text-xs text-[var(--theme-text-secondary)] leading-relaxed">
                  {cat.fullExplanation}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
};
