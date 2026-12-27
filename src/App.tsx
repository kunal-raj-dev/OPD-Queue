import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PatientView } from './pages/PatientView';
import { ReceptionView } from './pages/ReceptionView';
import { TvDisplayView } from './pages/TvDisplayView';
import { NotFoundView } from './pages/NotFoundView';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PatientView />} />
          <Route path="/reception" element={<ReceptionView />} />
          <Route path="/tv" element={<TvDisplayView />} />
          <Route path="*" element={<NotFoundView />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
