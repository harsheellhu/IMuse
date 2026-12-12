import React, { useState, useRef, useEffect } from 'react';
import { Image as ImageIcon, Save, Loader2, Music } from 'lucide-react';
import { Song } from '../../types';
import { musicDB } from '../../utils/musicDB';
import clsx from 'clsx';
import { useSettingsStore } from '../../store/useSettingsStore';
import { Dialog } from '../dialog/Dialog';
import { showAlert } from '../dialog';

interface EditSongModalProps {
  song: Song;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function EditSongModal({ song, isOpen, onClose, onSave }: EditSongModalProps) {
  const { appearance } = useSettingsStore();
  const isTron = appearance === 'tron';

  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist);
  const [album, setAlbum] = useState(song.album || '');
  const [genre, setGenre] = useState(song.genre || '');
  const [year, setYear] = useState(song.year?.toString() || '');
  const [artworkUrl, setArtworkUrl] = useState<string | undefined>(song.artworkUrl);
  
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset form when song changes
  useEffect(() => {
    if (isOpen) {
      setTitle(song.title);
      setArtist(song.artist);
      setAlbum(song.album || '');
      setGenre(song.genre || '');
      setYear(song.year?.toString() || '');
      setArtworkUrl(song.artworkUrl);
    }
  }, [song, isOpen]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setArtworkUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!title.trim() || !artist.trim()) return;

    setIsSaving(true);
    try {
      await musicDB.updateSong(song.id, {
        title: title.trim(),
        artist: artist.trim(),
        album: album.trim() || undefined,
        genre: genre.trim() || undefined,
        year: year ? parseInt(year, 10) : undefined,
        artworkUrl,
      });
      onSave();
      onClose();
    } catch (err) {
      console.error('Failed to update song metadata:', err);
      showAlert({
        title: 'Save Failed',
        message: 'Failed to update song metadata. Please try again.',
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="standard"
      title="Edit Song Details"
      description="Update metadata and album artwork in your local music archive"
      headerIcon={<Music className="w-4 h-4 text-accent-primary" />}
      footer={
        <>
          <button 
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleSave}
            disabled={isSaving || !title.trim() || !artist.trim()}
            className={clsx(
              "px-5 py-2 rounded-full text-xs font-medium uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md",
              isTron 
                ? "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/50 disabled:opacity-50" 
                : "bg-text-primary text-bg-base hover:opacity-90 disabled:opacity-50"
            )}
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Artwork Editor */}
        <div className="flex flex-col items-center gap-3">
          <div 
            className={clsx(
              "relative w-32 h-32 rounded-xl overflow-hidden group cursor-pointer border border-border-subtle shadow-md",
              !artworkUrl && "bg-surface flex items-center justify-center"
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            {artworkUrl ? (
              <img src={artworkUrl} alt="Artwork" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-8 h-8 text-text-muted" />
            )}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <span className="text-white text-[11px] font-medium px-2.5 py-1 bg-black/50 rounded-full backdrop-blur-sm">Change Image</span>
            </div>
          </div>
          <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
          
          {artworkUrl && (
            <button 
              type="button"
              onClick={() => setArtworkUrl(undefined)}
              className="text-xs text-text-muted hover:text-red-400 transition-colors cursor-pointer"
            >
              Remove Artwork
            </button>
          )}
        </div>

        {/* Form Fields */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-mono tracking-widest text-text-secondary uppercase">Title *</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              className={clsx(
                "w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs outline-none transition-colors",
                isTron ? "focus:border-cyan-500/50 text-cyan-50" : "focus:border-accent-primary text-text-primary"
              )}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-mono tracking-widest text-text-secondary uppercase">Artist *</label>
            <input 
              type="text" 
              value={artist} 
              onChange={(e) => setArtist(e.target.value)}
              className={clsx(
                "w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs outline-none transition-colors",
                isTron ? "focus:border-cyan-500/50 text-cyan-50" : "focus:border-accent-primary text-text-primary"
              )}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono tracking-widest text-text-secondary uppercase">Album</label>
              <input 
                type="text" 
                value={album} 
                onChange={(e) => setAlbum(e.target.value)}
                className={clsx(
                  "w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs outline-none transition-colors",
                  isTron ? "focus:border-cyan-500/50 text-cyan-50" : "focus:border-accent-primary text-text-primary"
                )}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono tracking-widest text-text-secondary uppercase">Year</label>
              <input 
                type="number" 
                value={year} 
                onChange={(e) => setYear(e.target.value)}
                className={clsx(
                  "w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs outline-none transition-colors",
                  isTron ? "focus:border-cyan-500/50 text-cyan-50" : "focus:border-accent-primary text-text-primary"
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
