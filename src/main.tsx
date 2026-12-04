import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles.css';
import './mindfold.css';
import './research.css';
import './protocol-demo.css';
import './replay.css';
import {LocaleProvider} from './i18n/Locale';
createRoot(document.getElementById('root')!).render(<React.StrictMode><LocaleProvider><App/></LocaleProvider></React.StrictMode>);

if(import.meta.env.PROD && 'serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(()=>{/* Online use remains available when browser caching is disabled. */});});
