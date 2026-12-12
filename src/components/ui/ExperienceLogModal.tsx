import React, { useState } from 'react';
import { Calendar, MapPin, Clock, BookOpen } from 'lucide-react';
import { Post } from '../../types';
import { experiencesApi } from '../../api/experiences';
import { Dialog } from '../dialog/Dialog';

interface ExperienceLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  content: Post;
}

export function ExperienceLogModal({ isOpen, onClose, content }: ExperienceLogModalProps) {
  const [step, setStep] = useState(1);
  const [eventType, setEventType] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [locationName, setLocationName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setStep(1);
    setEventType('');
    setDate('');
    setTime('');
    setLocationName('');
    onClose();
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      
      let datePrecision: 'exact' | 'day' = 'day';
      let finalEventAt = new Date().toISOString();
      
      if (date) {
        const d = new Date(date);
        if (time) {
          const [hours, minutes] = time.split(':');
          d.setHours(parseInt(hours, 10), parseInt(minutes, 10));
          datePrecision = 'exact';
        }
        finalEventAt = d.toISOString();
      }

      await experiencesApi.logEvent('new', {
        contentId: content.id,
        eventType,
        eventAt: finalEventAt,
        datePrecision,
        locationName: locationName || undefined,
      });

      handleClose();
    } catch (error) {
      console.error('Failed to log experience:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEventTypes = () => {
    switch (content.type) {
      case 'book': return [
        { label: 'Started reading', value: 'STARTED_READING' },
        { label: 'Finished reading', value: 'FINISHED_READING' },
        { label: 'Read', value: 'READ' }
      ];
      case 'film':
      case 'tv-show':
      case 'tv_show': return [
        { label: 'Watched', value: 'WATCHED' }, 
        { label: 'Rewatched', value: 'REWATCHED' }
      ];
      case 'place': return [{ label: 'Visited', value: 'VISITED' }, { label: 'Revisited', value: 'REVISITED' }];
      case 'song':
      case 'audio': return [{ label: 'Listened', value: 'LISTENED' }];
      default: return [
        { label: 'Discovered', value: 'DISCOVERED' },
        { label: 'Saved', value: 'SAVED' },
        { label: 'Experienced', value: 'EXPERIENCED' }
      ];
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      size="compact"
      title="Log Cultural Experience"
      description="Record when and where you engaged with this artifact"
      headerIcon={<BookOpen className="w-4 h-4 text-accent-primary" />}
    >
      <div className="space-y-5">
        {/* Artifact Snippet */}
        <div className="flex items-center gap-3.5 p-3 rounded-xl bg-surface/60 border border-border-subtle/50">
          {content.imageUrl && (
            <img src={content.imageUrl} alt={content.title} className="w-12 h-12 object-cover rounded-lg shadow-sm border border-border-subtle/40 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <h4 className="font-serif text-sm font-medium text-text-primary truncate">{content.title}</h4>
            <p className="text-[10px] uppercase tracking-widest text-text-muted font-mono mt-0.5">{content.type}</p>
          </div>
        </div>

        {/* Step 1: Action Type */}
        {step === 1 && (
          <div className="space-y-3">
            <h5 className="text-xs text-text-secondary font-mono uppercase tracking-wider">How did you experience this?</h5>
            <div className="grid grid-cols-1 gap-2">
              {getEventTypes().map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => { setEventType(type.value); setStep(2); }}
                  className="px-4 py-3 text-left rounded-xl border border-border-subtle hover:border-accent-primary bg-surface/40 hover:bg-surface/80 transition-all text-xs font-medium text-text-primary cursor-pointer flex items-center justify-between group"
                >
                  <span>{type.label}</span>
                  <span className="text-text-muted group-hover:text-accent-primary transition-colors text-xs">→</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Time and Location */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-text-secondary flex items-center gap-2 font-medium">
                <Calendar className="w-3.5 h-3.5 text-accent-primary" /> When? (Optional)
              </label>
              <input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-primary focus:outline-none focus:border-accent-primary transition-colors"
              />
            </div>
            
            {date && (
              <div className="space-y-2">
                <label className="text-xs text-text-secondary flex items-center gap-2 font-medium">
                  <Clock className="w-3.5 h-3.5 text-accent-primary" /> Time? (Optional)
                </label>
                <input 
                  type="time" 
                  value={time} 
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-primary focus:outline-none focus:border-accent-primary transition-colors"
                />
              </div>
            )}

            {['VISITED', 'WATCHED', 'REWATCHED', 'REVISITED'].includes(eventType) && (
              <div className="space-y-2">
                <label className="text-xs text-text-secondary flex items-center gap-2 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-accent-primary" /> Location? (Optional)
                </label>
                <input 
                  type="text"
                  placeholder="e.g. Athens, Greece or Home"
                  value={locationName} 
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full bg-surface/80 border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-primary focus:outline-none focus:border-accent-primary transition-colors placeholder:text-text-muted/60"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-border-subtle/50">
              <button 
                type="button"
                onClick={() => setStep(1)} 
                className="px-4 py-2 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                Back
              </button>
              <button 
                type="button"
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="px-6 py-2 bg-text-primary text-bg-base rounded-full text-xs uppercase tracking-wider font-medium hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Recording...' : 'Log Entry'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
