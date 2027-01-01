import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from './Root';
import { applySpace, savedSpace } from './hooks/useSpace';
import '@fontsource-variable/figtree';
import './styles.css';
import './site/site.css';
import './wide.css';

// Ask the browser not to clear saved data when the phone runs low on space.
void navigator.storage?.persist?.();

applySpace(savedSpace()); // so the login uses the last space's colours

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
