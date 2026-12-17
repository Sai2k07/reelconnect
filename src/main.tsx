import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {isNativeApp} from './lib/native';

if (!isNativeApp()) {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
