import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

const {animateMock, staggerMock, revertMock} = vi.hoisted(() => ({
  animateMock: vi.fn(),
  staggerMock: vi.fn(() => 'stagger-fn'),
  revertMock: vi.fn(),
}));

vi.mock('animejs', () => ({
  animate: animateMock,
  stagger: staggerMock,
}));

import {animateCheckPulse, animateEditorFields, animateShellIntro, animateViewChange} from './animeAnimations';

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

describe('anime.js motion helpers', () => {
  beforeEach(() => {
    animateMock.mockReset().mockReturnValue({revert: revertMock});
    revertMock.mockReset();
    staggerMock.mockClear();
    mockReducedMotion(false);
    document.body.innerHTML = '';
  });

  afterEach(() => vi.unstubAllGlobals());

  it('runs intro on header and filter items and cleanup reverts every animation', () => {
    const root = document.createElement('div');
    root.innerHTML = '<header class="td-topbar"></header><div class="td-filters"><div></div><div></div></div>';
    document.body.appendChild(root);
    const cleanup = animateShellIntro(root);
    expect(animateMock).toHaveBeenCalledTimes(2);
    expect(animateMock.mock.calls[0][1]).toMatchObject({opacity: [0, 1]});
    expect(staggerMock).toHaveBeenCalled();
    cleanup();
    expect(revertMock).toHaveBeenCalledTimes(2);
  });

  it('never touches opacity/transform via anime when reduced motion is requested', () => {
    mockReducedMotion(true);
    const el = document.createElement('div');
    document.body.appendChild(el);
    const cleanups = [animateViewChange(el), animateEditorFields(el), animateShellIntro(el)];
    animateCheckPulse(el);
    expect(animateMock).not.toHaveBeenCalled();
    cleanups.forEach(c => c());
    expect(el.style.cssText).toBe('');
  });

  it('limits editor stagger to direct children of the form container', () => {
    const form = document.createElement('form');
    form.innerHTML = '<div class="field">in</div><section><div class="field">nested</div></section>';
    document.body.appendChild(form);
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    const cleanup = animateEditorFields(form);
    const targets = animateMock.mock.calls[0][0] as HTMLElement[];
    expect(targets).toHaveLength(2);
    expect(targets).not.toContain(outside);
    cleanup();
    expect(revertMock).toHaveBeenCalledTimes(1);
  });
});
