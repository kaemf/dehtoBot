import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { DEMO_MODE } from './config';

/*
 * У демо-збірці бекенда немає: адаптер axios відповідає з localStorage.
 * Ставиться до першого рендера, щоб жоден запит не встиг піти в мережу.
 */
if (DEMO_MODE) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('./demo/adapter').installDemoBackend();
}

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
