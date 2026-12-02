import {createRoot} from 'react-dom/client';
import {FirestoreErrorBoundary} from './components/FirestoreErrorBoundary';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <FirestoreErrorBoundary>
    <App />
  </FirestoreErrorBoundary>
);
