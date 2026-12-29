import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/big-shoulders/wght.css';
import './styles.css';
import './dials.css';
import './looks.css';
import './scene.css';
import './stretch.css';
import './mover.css';
import './boxing.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startAccount } from './app/account';
import { store } from './app/store';

void store.load().then(startAccount);
document.addEventListener('visibilitychange', () => void store.flush());
window.addEventListener('pagehide', () => void store.flush());

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
