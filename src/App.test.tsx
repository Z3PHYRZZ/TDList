import {describe, expect, it, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import App from './App';

describe('App shell', () => {
  it('renders the themed shell root', () => {
    render(<App />);
    expect(screen.getByTestId('app-root')).toBeDefined();
  });

  it('useReducedMotion returns false when the media query does not match', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const {useReducedMotion} = await import('./motion/useReducedMotion');
    let seen: boolean | undefined;
    function Probe() {
      seen = useReducedMotion();
      return <div data-testid="probe">{String(seen)}</div>;
    }
    render(<Probe />);
    expect(seen).toBe(false);
  });
});
