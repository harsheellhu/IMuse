import React from 'react';
import { Check, Image as ImageIcon } from 'lucide-react';
import { OptimizedImage } from '../ui/OptimizedImage';
import { Dialog } from '../dialog/Dialog';

interface CoverPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: any[];
  currentCover: string;
  onSelectCover: (imageUrl: string) => void;
}

export function CoverPickerModal({ isOpen, onClose, items, currentCover, onSelectCover }: CoverPickerModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="expanded"
      title="Select Collection Cover"
      description="Choose an artwork from this collection's matching artifacts"
      headerIcon={<ImageIcon className="w-4 h-4 text-accent-primary" />}
      bodyClassName="p-6 max-h-[75vh]"
    >
      {items.length === 0 ? (
        <div className="py-16 text-center text-text-muted font-serif italic text-sm">
          No matching artifacts available to choose a cover from.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {items.map((item, idx) => {
            const imgUrl = item.imageUrl || item.image_url || item.coverImage;
            if (!imgUrl) return null;
            const isSelected = currentCover === imgUrl;

            return (
              <button
                key={item.id || idx}
                type="button"
                onClick={() => {
                  onSelectCover(imgUrl);
                  onClose();
                }}
                className={`group relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer text-left ${
                  isSelected 
                    ? 'border-accent-primary ring-2 ring-accent-primary/30 shadow-lg scale-[1.02]' 
                    : 'border-border-subtle hover:border-text-secondary/60 hover:scale-[1.01]'
                }`}
              >
                <OptimizedImage
                  src={imgUrl}
                  alt={item.title || 'Artifact'}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                  <span className="text-[11px] text-white font-medium line-clamp-1">{item.title}</span>
                </div>
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-accent-primary text-accent-contrast p-1 rounded-full shadow-md">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
