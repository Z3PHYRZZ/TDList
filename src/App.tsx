import {createContext, useContext, useEffect, useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {AnimateUIProvider} from '@animate-ui/react/provider';
import {ListView} from './pages/ListView';
import {applySettingsToDom, loadSettings, saveSettings, type ThemeMode} from './lib/settings';

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark',
  setMode: () => {},
  toggle: () => {},
});

export const useThemeMode = () => useContext(ThemeContext);

export default function App() {
  const [mode, setModeState] = useState<ThemeMode>(() => loadSettings().theme);

  useEffect(() => {
    applySettingsToDom(loadSettings());
  }, []);

  useEffect(() => {
    const onSettings = (event: Event) => {
      const next = (event as CustomEvent<{theme: ThemeMode}>).detail;
      if (next?.theme) setModeState(next.theme);
    };
    window.addEventListener('tdlist:settings', onSettings);
    return () => window.removeEventListener('tdlist:settings', onSettings);
  }, []);
  const setMode = (next: ThemeMode) => {
    saveSettings({theme: next});
    setModeState(next);
  };

  const value: ThemeContextValue = {
    mode,
    setMode,
    toggle: () => setMode(mode === 'dark' ? 'light' : 'dark'),
  };

  return (
    <ThemeContext.Provider value={value}>
      <Theme theme={neutralTheme} mode={mode}>
        <LayerProvider>
          <AnimateUIProvider>
            <div data-testid="app-root" style={{height: '100%'}}>
              <ListView />
            </div>
          </AnimateUIProvider>
        </LayerProvider>
      </Theme>
    </ThemeContext.Provider>
  );
}
