import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Layers, Sliders, Maximize2, RotateCcw, 
  ChevronDown, ChevronUp, Eye, Check, Smartphone, 
  Square, Shield, Droplets, Sun, Moon, Cpu
} from 'lucide-react';
import { 
  useSettingsStore, 
  DialogAppearance, 
  DialogBlur, 
  DialogOpacity, 
  DialogRadius, 
  DialogShadow,
  DialogMobilePresentation,
  DialogWidthPreference,
  DialogTintIntensity,
  DialogAnimationIntensity
} from '../../store/useSettingsStore';
import { Dialog } from '../dialog/Dialog';
import { ConfirmDialog } from '../dialog/ConfirmDialog';
import clsx from 'clsx';

export function DialogAppearanceSettings() {
  const { dialogSettings, setDialogAppearance, setDialogCustomization, resetDialogCustomization } = useSettingsStore();
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  // Live Sample Dialog state
  const [sampleDialogType, setSampleDialogType] = useState<'none' | 'confirm' | 'form' | 'media'>('none');
  const [sampleFormTitle, setSampleFormTitle] = useState('Atmospheric Architecture');
  const [sampleFormTag, setSampleFormTag] = useState('Design Exhibition');

  const modes: {
    id: DialogAppearance;
    title: string;
    subtitle: string;
    description: string;
    icon: React.ReactNode;
    features: string[];
    badge?: string;
  }[] = [
    {
      id: 'classic',
      title: 'Classic',
      subtitle: 'Solid & Restrained',
      description: 'Solid surfaces with clear borders, minimal transparency, and familiar reliable modal styling.',
      icon: <Shield className="w-5 h-5" />,
      features: ['Zero distracting blurs', 'Crisp high-contrast borders', 'Fastest rendering performance', 'Predictable layout boundaries'],
    },
    {
      id: 'liquid-glass',
      title: 'Liquid Glass',
      subtitle: 'Premium Frosted Surface',
      description: 'Physical translucent frosted-glass with adaptive background blur, layered edge highlights, and soft luminosity.',
      icon: <Droplets className="w-5 h-5 text-sky-400" />,
      features: ['Physical refractive sheen', 'Multi-layer specular highlights', 'Adaptive theme tinting', 'Fluid entrance & exit easing'],
      badge: 'Signature',
    },
    {
      id: 'dynamic-adaptive',
      title: 'Dynamic Adaptive',
      subtitle: 'Context-Sensitive Layout',
      description: 'Dimensions intelligently adapt to content; small alerts stay compact, complex editors expand, and mobile turns to bottom sheets.',
      icon: <Sliders className="w-5 h-5 text-emerald-400" />,
      features: ['Content-driven sizing', 'Ergonomic mobile bottom sheets', 'Scrollable internal regions', 'Contextual controls layout'],
    },
    {
      id: 'fluid-experimental',
      title: 'Fluid Experimental',
      subtitle: 'Expressive Glass Morph',
      description: 'An expressive fusion of liquid glass, deeper ambient shadows, subtle scale morphing, and refractive gradients.',
      icon: <Sparkles className="w-5 h-5 text-purple-400" />,
      features: ['Deep chromatic refraction', 'Morphing scale transitions', 'Layered surface depth', 'Restrained experimental sheen'],
      badge: 'Experimental',
    },
  ];

  return (
    <div className="bg-surface/30 rounded-3xl p-6 md:p-8 space-y-6 border border-border-subtle">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-accent-soft text-accent-primary flex items-center justify-center">
              <Droplets className="w-4 h-4" />
            </div>
            <h2 className="text-heading text-xl font-serif text-text-primary">
              Dialog Appearance & Glass Surfaces
            </h2>
          </div>
          <p className="text-xs text-text-muted mt-1 leading-relaxed max-w-2xl">
            Configure how dialogs, modals, confirmation windows, and floating interaction surfaces render across iMuse.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border-subtle bg-surface hover:bg-background-elevated text-text-secondary hover:text-text-primary text-xs transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isAdvancedOpen ? 'Hide Tuning' : 'Advanced Tuning'}</span>
            {isAdvancedOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={resetDialogCustomization}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border-subtle text-text-muted hover:text-text-primary text-xs transition-colors cursor-pointer"
            title="Reset dialog settings to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Selectable Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {modes.map((mode) => {
          const isSelected = dialogSettings.appearance === mode.id;

          return (
            <div
              key={mode.id}
              onClick={() => setDialogAppearance(mode.id)}
              className={clsx(
                'group relative rounded-2xl p-5 border text-left transition-all duration-300 flex flex-col justify-between cursor-pointer overflow-hidden',
                isSelected
                  ? 'border-accent-primary ring-2 ring-accent-primary/20 bg-background-elevated shadow-lg'
                  : 'border-border-subtle hover:border-text-muted/40 bg-surface/40 hover:bg-surface/70'
              )}
            >
              {/* Badge */}
              {mode.badge && (
                <div className="absolute top-3 right-3 text-[9px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-full bg-accent-soft text-accent-primary font-semibold">
                  {mode.badge}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className={clsx(
                    'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
                    isSelected ? 'bg-accent-primary text-accent-contrast shadow-sm' : 'bg-surface border border-border-subtle text-text-muted'
                  )}>
                    {mode.icon}
                  </div>
                  <div>
                    <h3 className="font-serif text-sm font-semibold text-text-primary tracking-tight">
                      {mode.title}
                    </h3>
                    <p className="text-[10px] text-text-muted uppercase tracking-wider font-mono">
                      {mode.subtitle}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-text-secondary font-light leading-relaxed mb-4">
                  {mode.description}
                </p>
              </div>

              {/* Feature Highlights */}
              <div className="space-y-1.5 pt-3 border-t border-border-subtle/50">
                {mode.features.map((feat, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[11px] text-text-muted">
                    <Check className={clsx("w-3 h-3 shrink-0", isSelected ? "text-accent-primary" : "opacity-40")} />
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Advanced Expandable Tuning Panel */}
      <AnimatePresence>
        {isAdvancedOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-4 border-t border-border-subtle space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-xs uppercase tracking-widest text-text-secondary font-mono font-semibold">
                  Physical Surface Customization
                </h4>
                <span className="text-[11px] text-text-muted">
                  Fine-tune radius, blur, opacity, and mobile adaptation
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Corner Radius */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Corner Radius
                  </label>
                  <div className="grid grid-cols-5 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['sharp', 'subtle', 'rounded', 'soft', 'pebble'] as DialogRadius[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setDialogCustomization({ radius: r })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.radius === r
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-text-muted px-1">
                    <span>0px</span>
                    <span>16px</span>
                    <span>32px</span>
                  </div>
                </div>

                {/* 2. Glass Blur */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Glass Blur Radius
                  </label>
                  <div className="grid grid-cols-5 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['none', 'subtle', 'medium', 'deep', 'ultra'] as DialogBlur[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setDialogCustomization({ blur: b })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.blur === b
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-text-muted px-1">
                    <span>None</span>
                    <span>16px</span>
                    <span>36px</span>
                  </div>
                </div>

                {/* 3. Surface Opacity */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Surface Opacity
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['low', 'balanced', 'high', 'translucent'] as DialogOpacity[]).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setDialogCustomization({ opacity: op })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.opacity === op
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {op === 'low' ? 'Opaque' : op}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-text-muted px-1">
                    <span>94%</span>
                    <span>82%</span>
                    <span>55%</span>
                  </div>
                </div>

                {/* 4. Shadow Depth */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Shadow & Ambient Depth
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['subtle', 'balanced', 'deep', 'glow'] as DialogShadow[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDialogCustomization({ shadow: s })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.shadow === s
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-text-muted px-1">
                    <span>Subtle</span>
                    <span>Balanced</span>
                    <span>Glow</span>
                  </div>
                </div>
              </div>

              {/* Row 2: Mobile Adaptation, Width, Tint, Animation */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
                {/* Mobile Presentation */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Mobile Adaptation
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {[
                      { id: 'auto', label: 'Adaptive Sheet' },
                      { id: 'modal', label: 'Centered Modal' },
                      { id: 'fullscreen', label: 'Fullscreen' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDialogCustomization({ mobilePresentation: opt.id as any })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono transition-all cursor-pointer text-center truncate px-1',
                          dialogSettings.mobilePresentation === opt.id
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Width Preference */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Width Preference
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['compact', 'balanced', 'wide'] as DialogWidthPreference[]).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setDialogCustomization({ widthPreference: w })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.widthPreference === w
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Surface Tint */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Surface Tint
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['subtle', 'balanced', 'rich'] as DialogTintIntensity[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDialogCustomization({ tintIntensity: t })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.tintIntensity === t
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Animation Easing */}
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-wider text-text-muted font-mono block">
                    Animation Speed
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-surface p-1 rounded-xl border border-border-subtle">
                    {(['static', 'minimal', 'smooth', 'fluid'] as DialogAnimationIntensity[]).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setDialogCustomization({ animationIntensity: a })}
                        className={clsx(
                          'py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all cursor-pointer',
                          dialogSettings.animationIntensity === a
                            ? 'bg-accent-primary text-accent-contrast font-bold shadow-xs'
                            : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Interactive Verification & Preview Suite */}
      <div className="p-4 rounded-2xl bg-surface/50 border border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-serif font-medium text-text-primary block">
            Interactive Surface Test
          </span>
          <p className="text-[11px] text-text-muted mt-0.5">
            Test the live glass appearance on sample real-world dialog variants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSampleDialogType('confirm')}
            className="px-3 py-1.5 rounded-full border border-border-subtle bg-background-elevated hover:bg-surface text-xs text-text-primary transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-amber-500" />
            <span>Compact Confirm</span>
          </button>

          <button
            type="button"
            onClick={() => setSampleDialogType('form')}
            className="px-3 py-1.5 rounded-full border border-border-subtle bg-background-elevated hover:bg-surface text-xs text-text-primary transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Sliders className="w-3.5 h-3.5 text-accent-primary" />
            <span>Standard Form</span>
          </button>

          <button
            type="button"
            onClick={() => setSampleDialogType('media')}
            className="px-3 py-1.5 rounded-full border border-border-subtle bg-background-elevated hover:bg-surface text-xs text-text-primary transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Expanded Media</span>
          </button>
        </div>
      </div>

      {/* 1. Live Sample: Compact Confirm Dialog */}
      <ConfirmDialog
        isOpen={sampleDialogType === 'confirm'}
        onClose={() => setSampleDialogType('none')}
        onConfirm={() => {
          setSampleDialogType('none');
        }}
        title="Delete Artifact Entry?"
        message="This is a live test of the compact dialog variant. In Liquid Glass or Dynamic Adaptive modes, note the frosted translucency and specular rim reflection."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
      />

      {/* 2. Live Sample: Standard Form Dialog */}
      <Dialog
        isOpen={sampleDialogType === 'form'}
        onClose={() => setSampleDialogType('none')}
        size="standard"
        title="Live Form Verification"
        description="Verify vertical spacing, input readability, and tactile button feedback."
        footer={
          <>
            <button
              type="button"
              onClick={() => setSampleDialogType('none')}
              className="px-4 py-2 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setSampleDialogType('none')}
              className="px-5 py-2 rounded-full bg-text-primary text-bg-base text-xs uppercase tracking-wider font-medium hover:opacity-90 transition-all cursor-pointer"
            >
              Save Sample
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-[10px] uppercase tracking-widest text-text-muted font-mono block mb-1.5">
              Exhibition Title
            </label>
            <input
              type="text"
              value={sampleFormTitle}
              onChange={(e) => setSampleFormTitle(e.target.value)}
              className="w-full h-10 px-4 rounded-xl bg-surface/80 border border-border-subtle focus:border-accent-primary text-xs text-text-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-widest text-text-muted font-mono block mb-1.5">
              Curator Notes
            </label>
            <textarea
              rows={3}
              defaultValue="Testing the legibility of body text against the liquid glass background. Text must remain crisp and perfectly readable across both light and dark themes."
              className="w-full p-3 rounded-xl bg-surface/80 border border-border-subtle focus:border-accent-primary text-xs text-text-primary outline-none transition-all resize-none leading-relaxed"
            />
          </div>
        </div>
      </Dialog>

      {/* 3. Live Sample: Expanded Media Dialog */}
      <Dialog
        isOpen={sampleDialogType === 'media'}
        onClose={() => setSampleDialogType('none')}
        size="expanded"
        title="Brutalist Concrete Pavilion — Architectural Study"
        description="Expanded media layout preview with image and descriptive metadata"
        footer={
          <button
            type="button"
            onClick={() => setSampleDialogType('none')}
            className="px-5 py-2 rounded-full bg-text-primary text-bg-base text-xs uppercase tracking-wider font-medium hover:opacity-90 transition-all cursor-pointer"
          >
            Close Preview
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-surface border border-border-subtle">
            <img
              src="https://images.unsplash.com/photo-1513694203232-719a280e022f"
              alt="Sample artwork"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent-primary font-mono font-medium">
                Architecture
              </span>
              <span className="text-[10px] text-text-muted font-mono">1974 • Brutalism</span>
            </div>
            <h4 className="font-serif text-lg text-text-primary font-medium">
              Geometrical Rhythm & Monolithic Form
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed font-light">
              This expanded dialog variant provides ample room for high-resolution cultural artifacts, extended archival curation descriptions, and collection relationship maps.
            </p>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
