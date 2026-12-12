/**
 * Unit Test Suite for iMuse Liquid Glass & Dynamic Dialog System
 */

import {
  DEFAULT_DIALOG_SETTINGS,
  getDialogCssVariables,
  DialogCustomization,
  DialogAppearance,
} from '../../theme/dialogTokens';
import { useGlobalDialogStore, showConfirm, showAlert, showPrompt } from '../../components/dialog/useGlobalDialog';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

console.log('--- RUNNING DIALOG SYSTEM TEST SUITE ---');

// 1. Test Default Settings
console.log('Testing Default Dialog Settings...');
assert(DEFAULT_DIALOG_SETTINGS.appearance === 'liquid-glass', 'Default appearance should be liquid-glass');
assert(DEFAULT_DIALOG_SETTINGS.blur === 'deep', 'Default blur should be deep');
assert(DEFAULT_DIALOG_SETTINGS.opacity === 'balanced', 'Default opacity should be balanced');
assert(DEFAULT_DIALOG_SETTINGS.radius === 'rounded', 'Default radius should be rounded');
assert(DEFAULT_DIALOG_SETTINGS.shadow === 'balanced', 'Default shadow should be balanced');
console.log('✓ Default settings pass');

// 2. Test Classic Appearance Mode
console.log('Testing Classic Appearance Mode...');
const classicVars = getDialogCssVariables(
  { ...DEFAULT_DIALOG_SETTINGS, appearance: 'classic' },
  true,
  '#38BDF8',
  'default'
);
assert(classicVars['--dialog-appearance'] === 'classic', 'Appearance token must match classic');
assert(classicVars['--dialog-blur-radius'] === '0px', 'Classic mode must have 0px blur for performance and clarity');
assert(classicVars['--dialog-inner-highlight'] === 'none', 'Classic mode must not have glossy inner highlights');
console.log('✓ Classic mode tests pass');

// 3. Test Liquid Glass Mode on Dark Themes
console.log('Testing Liquid Glass on Dark Themes...');
const liquidDarkVars = getDialogCssVariables(
  DEFAULT_DIALOG_SETTINGS,
  true,
  '#00FFFF',
  'obsidian'
);
assert(liquidDarkVars['--dialog-appearance'] === 'liquid-glass', 'Appearance must be liquid-glass');
assert(liquidDarkVars['--dialog-blur-radius'] === '24px', 'Deep blur must calculate 24px');
assert(liquidDarkVars['--dialog-surface-bg'].includes('rgba'), 'Surface background must be a translucent RGBA surface');
assert(liquidDarkVars['--dialog-specular-gradient'].includes('linear-gradient'), 'Specular highlight gradient must be present');
console.log('✓ Liquid Glass dark mode tests pass');

// 4. Test Liquid Glass on Light Themes (Paper / Ivory)
console.log('Testing Liquid Glass on Light Themes...');
const liquidPaperVars = getDialogCssVariables(
  DEFAULT_DIALOG_SETTINGS,
  false,
  '#2C2A26',
  'paper'
);
assert(liquidPaperVars['--dialog-surface-bg'].includes('250, 248, 242'), 'Paper theme should have warm paper tinted glass');
assert(liquidPaperVars['--dialog-border-color'].includes('rgba(0, 0, 0'), 'Light theme should use dark-alpha border for high contrast');
console.log('✓ Liquid Glass light/paper mode tests pass');

// 5. Test Tron Theme Glass Styling
console.log('Testing Tron Cyan Glass Styling...');
const tronVars = getDialogCssVariables(
  DEFAULT_DIALOG_SETTINGS,
  true,
  '#00FFFF',
  'tron'
);
assert(tronVars['--dialog-border-color'].includes('0, 255, 255'), 'Tron theme must have cyan reflective borders');
assert(tronVars['--dialog-inner-highlight'].includes('0, 255, 255'), 'Tron theme must have cyan inner highlights');
console.log('✓ Tron theme glass tests pass');

// 6. Test Radius and Blur variations
console.log('Testing Radius and Blur token variations...');
const sharpVars = getDialogCssVariables({ ...DEFAULT_DIALOG_SETTINGS, radius: 'sharp', blur: 'none' }, true);
assert(sharpVars['--dialog-corner-radius'] === '0px', 'Sharp radius must be 0px');
assert(sharpVars['--dialog-blur-radius'] === '0px', 'None blur must be 0px');

const pebbleVars = getDialogCssVariables({ ...DEFAULT_DIALOG_SETTINGS, radius: 'pebble', blur: 'ultra' }, true);
assert(pebbleVars['--dialog-corner-radius'] === '32px', 'Pebble radius must be 32px');
assert(pebbleVars['--dialog-blur-radius'] === '36px', 'Ultra blur must be 36px');
console.log('✓ Radius and Blur variations pass');

// 7. Test Global Dialog Store (Confirm, Alert, Prompt)
console.log('Testing Global Dialog Imperative Store...');
let confirmPromise = showConfirm({
  title: 'Test Delete',
  message: 'Are you sure?',
  confirmText: 'Yes',
  cancelText: 'No',
});
assert(useGlobalDialogStore.getState().confirmOpen === true, 'confirmOpen must be true');
assert(useGlobalDialogStore.getState().confirmOptions.title === 'Test Delete', 'Title must match');
useGlobalDialogStore.getState().closeConfirm(true);
confirmPromise.then((result) => {
  assert(result === true, 'Confirm resolution should be true');
});

let promptPromise = showPrompt({
  title: 'Name Preset',
  defaultValue: 'My Preset',
});
assert(useGlobalDialogStore.getState().promptOpen === true, 'promptOpen must be true');
useGlobalDialogStore.getState().closePrompt('New Preset Name');
promptPromise.then((val) => {
  assert(val === 'New Preset Name', 'Prompt resolution should match input value');
});

console.log('✓ Global Dialog Imperative Store tests pass');

console.log('--- ALL DIALOG SYSTEM TESTS PASSED CLEANLY ---');
