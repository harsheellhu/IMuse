import React, { useState } from 'react';
import { Download, Check, Loader2 } from 'lucide-react';
import { downloadImageAsFormat, DownloadFormat } from '../../utils/imageOptimization';
import { Dialog } from '../dialog/Dialog';
import clsx from 'clsx';

export interface ImageDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title: string;
  creator?: string;
}

export function ImageDownloadModal({
  isOpen,
  onClose,
  imageUrl,
  title,
  creator
}: ImageDownloadModalProps) {
  const [selectedFormat, setSelectedFormat] = useState<DownloadFormat>('webp');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadSuccess(false);

    try {
      await downloadImageAsFormat(imageUrl, title, selectedFormat);
      setDownloadSuccess(true);
      setTimeout(() => {
        setDownloadSuccess(false);
        onClose();
      }, 1400);
    } catch (err) {
      console.error('Failed to download image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const formats: { id: DownloadFormat; label: string; tag: string; description: string }[] = [
    {
      id: 'webp',
      label: 'WebP',
      tag: 'Recommended',
      description: 'Ultra-lightweight, 80% smaller load with sharp details'
    },
    {
      id: 'jpg',
      label: 'JPG / JPEG',
      tag: 'Universal',
      description: 'Standard format, compatible with all devices and editors'
    },
    {
      id: 'png',
      label: 'PNG',
      tag: 'Lossless',
      description: 'High-fidelity lossless raster quality'
    }
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="compact"
      title="Download Artwork"
      description="Select preferred raster fidelity or optimized format"
      headerIcon={<Download className="w-4 h-4 text-accent-primary" />}
    >
      {/* Artwork Info Snippet */}
      <div className="mb-5 flex items-center gap-3.5 bg-surface/60 p-3 rounded-xl border border-border-subtle/50">
        <div className="w-14 h-14 rounded-lg overflow-hidden bg-surface shrink-0 border border-border-subtle/40">
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-serif text-sm font-medium text-text-primary truncate">
            {title || 'Untitled Image'}
          </h4>
          <p className="text-[11px] text-text-secondary truncate mt-0.5">
            {creator ? `${creator}` : 'High Resolution Visual'}
          </p>
        </div>
      </div>

      {/* Format Selection */}
      <div className="space-y-2 mb-6">
        <label className="text-[10px] tracking-[0.2em] uppercase text-text-muted font-mono font-medium block mb-2">
          Select Download Format
        </label>
        {formats.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSelectedFormat(f.id)}
            className={clsx(
              "w-full text-left p-3 rounded-xl border transition-all duration-200 flex items-center justify-between cursor-pointer",
              selectedFormat === f.id
                ? "border-accent-primary bg-accent-soft/40 shadow-xs"
                : "border-border-subtle hover:border-text-muted/40 bg-surface/30 hover:bg-surface/60"
            )}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-text-primary">
                  .{f.label}
                </span>
                <span className={clsx(
                  "text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full font-medium",
                  f.id === 'webp' 
                    ? "bg-accent-soft text-accent-primary"
                    : "bg-surface text-text-muted border border-border-subtle"
                )}>
                  {f.tag}
                </span>
              </div>
              <p className="text-[11px] text-text-secondary mt-1 font-light">
                {f.description}
              </p>
            </div>
            <div className={clsx(
              "w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-3",
              selectedFormat === f.id
                ? "border-accent-primary bg-accent-primary text-accent-contrast"
                : "border-border-strong"
            )}>
              {selectedFormat === f.id && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </div>
          </button>
        ))}
      </div>

      {/* Action Trigger */}
      <button
        type="button"
        onClick={handleDownload}
        disabled={isDownloading}
        className={clsx(
          "w-full py-3.5 px-6 rounded-full font-medium text-xs tracking-[0.15em] uppercase flex items-center justify-center gap-2.5 transition-all duration-300 shadow-md cursor-pointer",
          downloadSuccess
            ? "bg-emerald-600 text-white"
            : "bg-text-primary text-bg-base hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
        )}
      >
        {isDownloading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Preparing .{selectedFormat.toUpperCase()}...</span>
          </>
        ) : downloadSuccess ? (
          <>
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Downloaded as .{selectedFormat.toUpperCase()}!</span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4" />
            <span>Download as .{selectedFormat.toUpperCase()}</span>
          </>
        )}
      </button>
      <p className="text-[10px] text-text-muted/70 text-center mt-3 font-light">
        File is generated and downloaded to your device only when chosen.
      </p>
    </Dialog>
  );
}
