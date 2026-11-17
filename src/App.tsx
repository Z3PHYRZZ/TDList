import {useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {AnimateUIProvider} from '@animate-ui/react/provider';
import {ListView} from './pages/ListView';

type ThemeMode = 'light' | 'dark' | 'system';

export default function App() {
  const [mode] = useState<ThemeMode>('system');

  return (
    <Theme theme={neutralTheme} mode={mode}>
      <LayerProvider>
        <AnimateUIProvider>
          <div data-testid="app-root" style={{height: '100%'}}>
            <ListView />
          </div>
        </AnimateUIProvider>
      </LayerProvider>
    </Theme>
  );
}
