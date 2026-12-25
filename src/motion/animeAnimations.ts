import {animate, stagger, type JSAnimation} from 'animejs';

/**
 * Anime.js motion layer shared by desktop (Tauri WebView) and mobile (Android WebView).
 * Purpose per animation (R-19):
 * - shell intro: orient on launch from header -> filter controls, top-down hierarchy.
 * - view change: signal context switch between Tasks/Calendar/Focus/Files without layout jump.
 * - editor fields: progressive reading order of form fields after the dialog appears.
 * - check pulse: tactile confirmation that a task's completion state changed.
 * - timer ring: subtle focus cue when the Pomodoro view appears.
 * All target plain elements that motion/react does not animate (motion owns its wrappers' transforms).
 */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function revertAll(anims: JSAnimation[]): () => void {
  return () => { anims.forEach(a => a.revert()); };
}

export function animateShellIntro(root: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const topbar = root.querySelector<HTMLElement>('.td-topbar');
  const filters = Array.from(root.querySelectorAll<HTMLElement>('.td-filters > *'));
  const anims: JSAnimation[] = [];
  if (topbar) anims.push(animate(topbar, {opacity: [0, 1], translateY: [-8, 0], duration: 360, ease: 'outCubic'}));
  if (filters.length) anims.push(animate(filters, {opacity: [0, 1], translateY: [10, 0], duration: 360, delay: stagger(45, {start: 70}), ease: 'outCubic'}));
  return revertAll(anims);
}

export function animateViewChange(el: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  return revertAll([animate(el, {opacity: [0, 1], translateY: [8, 0], duration: 260, ease: 'outCubic'})]);
}

export function animateEditorFields(form: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const fields = Array.from(form.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
  if (!fields.length) return () => {};
  return revertAll([animate(fields, {opacity: [0, 1], translateY: [6, 0], duration: 260, delay: stagger(28, {start: 30}), ease: 'outCubic'})]);
}

export function animateCheckPulse(box: HTMLElement): void {
  if (prefersReducedMotion()) return;
  animate(box, {scale: [1, 1.25, 1], duration: 320, ease: 'outQuad'});
}

export function animatePomoRing(ring: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  return revertAll([animate(ring, {opacity: [0, 1], scale: [0.96, 1], duration: 360, ease: 'outCubic'})]);
}
