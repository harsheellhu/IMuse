/**
 * iMuse Semantic Dialog Tokens & Glass Surface Engine
 * 
 * Defines the appearance modes, visual tokens, and dynamic CSS variable
 * calculations for the Liquid Glass and Dynamic Dialog System.
 */

export type DialogAppearance = 'classic' | 'liquid-glass' | 'dynamic-adaptive' | 'fluid-experimental';
export type DialogBlur = 'none' | 'subtle' | 'medium' | 'deep' | 'ultra';
export type DialogOpacity = 'low' | 'balanced' | 'high' | 'translucent';
export type DialogRadius = 'sharp' | 'subtle' | 'rounded' | 'soft' | 'pebble';
export type DialogShadow = 'subtle' | 'balanced' | 'deep' | 'glow';
export type DialogMobilePresentation = 'auto' | 'bottom-sheet' | 'modal' | 'fullscreen';
export type DialogWidthPreference = 'compact' | 'balanced' | 'wide';
export type DialogTintIntensity = 'subtle' | 'balanced' | 'rich';
export type DialogAnimationIntensity = 'static' | 'minimal' | 'smooth' | 'fluid';

export interface DialogCustomization {
  appearance: DialogAppearance;
  blur: DialogBlur;
  opacity: DialogOpacity;
  radius: DialogRadius;
  shadow: DialogShadow;
  mobilePresentation: DialogMobilePresentation;
  widthPreference: DialogWidthPreference;
  tintIntensity: DialogTintIntensity;
  animationIntensity: DialogAnimationIntensity;
}

export const DEFAULT_DIALOG_SETTINGS: DialogCustomization = {
  appearance: 'liquid-glass',
  blur: 'deep',
  opacity: 'balanced',
  radius: 'rounded',
  shadow: 'balanced',
  mobilePresentation: 'auto',
  widthPreference: 'balanced',
  tintIntensity: 'balanced',
  animationIntensity: 'smooth',
};

/**
 * Computes CSS variables based on dialog customization, active theme luminance, and theme accents.
 */
export function getDialogCssVariables(
  settings: DialogCustomization,
  isDark: boolean,
  accentColor: string = '#38BDF8',
  themeId: string = 'default'
): Record<string, string> {
  const isTron = themeId === 'tron';
  const isPaper = themeId === 'paper' || themeId === 'ivory';

  // 1. Blur values
  let blurPx = '20px';
  switch (settings.blur) {
    case 'none': blurPx = '0px'; break;
    case 'subtle': blurPx = '8px'; break;
    case 'medium': blurPx = '16px'; break;
    case 'deep': blurPx = '24px'; break;
    case 'ultra': blurPx = '36px'; break;
  }

  // If Classic mode, blur is disabled/minimal
  if (settings.appearance === 'classic') {
    blurPx = '0px';
  }

  // 2. Corner Radius
  let radiusPx = '16px';
  switch (settings.radius) {
    case 'sharp': radiusPx = '0px'; break;
    case 'subtle': radiusPx = '8px'; break;
    case 'rounded': radiusPx = '16px'; break;
    case 'soft': radiusPx = '24px'; break;
    case 'pebble': radiusPx = '32px'; break;
  }

  // 3. Opacity & Tint
  let bgAlpha = 0.82;
  switch (settings.opacity) {
    case 'low': bgAlpha = 0.94; break;       // More opaque
    case 'balanced': bgAlpha = 0.82; break;  // Balanced frosted glass
    case 'high': bgAlpha = 0.70; break;      // Translucent
    case 'translucent': bgAlpha = 0.55; break; // Highly see-through
  }

  if (settings.appearance === 'classic') {
    bgAlpha = 0.98; // Solid surface
  }

  // Tint calculation
  let surfaceBg: string;
  let fallbackBg: string;
  let borderColor: string;
  let innerHighlight: string;
  let specularGradient: string;
  let shadowStyle: string;
  let backdropBg: string;
  let backdropBlur = settings.appearance === 'classic' ? '4px' : '16px';

  if (isTron) {
    // Tron neon glass aesthetic
    surfaceBg = `rgba(3, 12, 24, ${bgAlpha})`;
    fallbackBg = '#020810';
    borderColor = 'rgba(0, 255, 255, 0.35)';
    innerHighlight = 'inset 0 1px 1px 0 rgba(0, 255, 255, 0.4), inset 0 0 16px 0 rgba(0, 255, 255, 0.08)';
    specularGradient = 'linear-gradient(135deg, rgba(0, 255, 255, 0.12) 0%, rgba(0, 255, 255, 0.02) 40%, transparent 100%)';
    shadowStyle = '0 24px 64px -12px rgba(0, 0, 0, 0.9), 0 0 28px -4px rgba(0, 255, 255, 0.25)';
    backdropBg = 'rgba(1, 4, 9, 0.82)';
  } else if (isDark) {
    // Premium dark obsidian/graphite glass
    let tintRgb = '18, 18, 20';
    if (settings.tintIntensity === 'subtle') tintRgb = '14, 14, 15';
    if (settings.tintIntensity === 'rich') tintRgb = '22, 22, 26';

    surfaceBg = `rgba(${tintRgb}, ${bgAlpha})`;
    fallbackBg = '#121214';
    borderColor = settings.appearance === 'classic' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.12)';
    innerHighlight = settings.appearance === 'classic' 
      ? 'none' 
      : 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.2), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.3)';
    specularGradient = 'linear-gradient(145deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0.01) 45%, transparent 100%)';
    
    switch (settings.shadow) {
      case 'subtle':
        shadowStyle = '0 12px 30px -8px rgba(0, 0, 0, 0.5), 0 4px 12px -2px rgba(0, 0, 0, 0.3)';
        break;
      case 'deep':
        shadowStyle = '0 32px 72px -16px rgba(0, 0, 0, 0.95), 0 12px 24px -6px rgba(0, 0, 0, 0.6)';
        break;
      case 'glow':
        shadowStyle = `0 24px 60px -12px rgba(0, 0, 0, 0.85), 0 0 35px -5px ${accentColor}30`;
        break;
      case 'balanced':
      default:
        shadowStyle = '0 24px 50px -12px rgba(0, 0, 0, 0.75), 0 8px 16px -4px rgba(0, 0, 0, 0.4)';
        break;
    }

    backdropBg = 'rgba(0, 0, 0, 0.75)';
  } else {
    // Light / Ivory / Paper frosted glass
    let tintRgb = '255, 255, 255';
    if (isPaper) tintRgb = '250, 248, 242';
    else if (settings.tintIntensity === 'rich') tintRgb = '248, 249, 252';

    surfaceBg = `rgba(${tintRgb}, ${bgAlpha})`;
    fallbackBg = isPaper ? '#FAF8F2' : '#FFFFFF';
    borderColor = settings.appearance === 'classic' ? 'rgba(0, 0, 0, 0.15)' : 'rgba(0, 0, 0, 0.08)';
    innerHighlight = settings.appearance === 'classic'
      ? 'none'
      : 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.9), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.04)';
    specularGradient = 'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.3) 50%, rgba(255, 255, 255, 0) 100%)';
    
    switch (settings.shadow) {
      case 'subtle':
        shadowStyle = '0 10px 24px -6px rgba(0, 0, 0, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.04)';
        break;
      case 'deep':
        shadowStyle = '0 30px 60px -12px rgba(0, 0, 0, 0.18), 0 10px 20px -4px rgba(0, 0, 0, 0.08)';
        break;
      case 'glow':
        shadowStyle = `0 20px 48px -10px rgba(0, 0, 0, 0.12), 0 0 25px -4px ${accentColor}25`;
        break;
      case 'balanced':
      default:
        shadowStyle = '0 20px 40px -8px rgba(0, 0, 0, 0.1), 0 6px 12px -2px rgba(0, 0, 0, 0.05)';
        break;
    }

    backdropBg = isPaper ? 'rgba(44, 42, 38, 0.5)' : 'rgba(15, 23, 42, 0.45)';
  }

  // Animation timing
  let animDuration = '0.35s';
  let animEasing = 'cubic-bezier(0.16, 1, 0.3, 1)';
  switch (settings.animationIntensity) {
    case 'static': animDuration = '0.001s'; break;
    case 'minimal': animDuration = '0.2s'; break;
    case 'smooth': animDuration = '0.35s'; break;
    case 'fluid': animDuration = '0.5s'; break;
  }

  return {
    '--dialog-appearance': settings.appearance,
    '--dialog-surface-bg': surfaceBg,
    '--dialog-surface-fallback': fallbackBg,
    '--dialog-border-color': borderColor,
    '--dialog-blur-radius': blurPx,
    '--dialog-corner-radius': radiusPx,
    '--dialog-inner-highlight': innerHighlight,
    '--dialog-specular-gradient': specularGradient,
    '--dialog-shadow': shadowStyle,
    '--dialog-backdrop-bg': backdropBg,
    '--dialog-backdrop-blur': backdropBlur,
    '--dialog-anim-duration': animDuration,
    '--dialog-anim-easing': animEasing,
    '--dialog-saturation': settings.appearance === 'fluid-experimental' ? '140%' : '120%',
  };
}

/**
 * Injects or updates dialog tokens on document root.
 */
export function applyDialogTokensToRoot(
  settings: DialogCustomization,
  isDark: boolean,
  accentColor: string = '#38BDF8',
  themeId: string = 'default'
) {
  if (typeof window === 'undefined' || !window.document) return;
  const root = window.document.documentElement;

  const vars = getDialogCssVariables(settings, isDark, accentColor, themeId);
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  // Class for scoping and CSS rule targeting
  root.setAttribute('data-dialog-appearance', settings.appearance);
}
