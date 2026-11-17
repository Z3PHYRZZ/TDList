import {createContext, useContext, useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {AnimateUIProvider} from '@animate-ui/react/provider';
import {ListView} from './pages/ListView';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system' as ThemeMode,
  setMode: () => {},
  toggle: () => {},
});

export const useThemeMode = () => useContext(ThemeContext);

export default function App() {
  const [mode, setMode] = useState<ThemeMode>('light');

  const value: ThemeContextValue = {
    mode,
    setMode,
    toggle: () => setMode(m => (m === 'light' ? 'dark' : 'light')),
  };

  return (
    <ThemeContext.Provider value={value}>
      <Theme theme={neutralTheme} mode={mode}>
        <LayerProvider>
          <AnimateUIProvider>
            <div data-testid="app-root" style={{height: '100%'}} data-theme={mode}>
              <ListView />
            </div>
          </AnimateUIProvider>
        </LayerProvider>
      </Theme>
    </ThemeContext.Provider>
  );
}
