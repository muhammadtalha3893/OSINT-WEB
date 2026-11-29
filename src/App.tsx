import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { HealthProvider } from './context/HealthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Landing from './pages/Landing';
import Scan from './pages/Scan';
import Report from './pages/Report';
import Adapters from './pages/Adapters';
import Docs from './pages/Docs';
import Pricing from './pages/Pricing';
import Status from './pages/Status';
import Audit from './pages/Audit';
import OptOut from './pages/OptOut';
import Contact from './pages/Contact';
import Changelog from './pages/Changelog';
import { EthicsPage, PrivacyPage, TermsPage } from './pages/Legal';
import NotFound from './pages/NotFound';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <HealthProvider>
      <div className="relative min-h-screen bg-ink font-sans text-fog">
        <div className="fx-grid" aria-hidden="true" />
        <div className="fx-scanline" aria-hidden="true" />
        <div className="fx-sweep" aria-hidden="true" />
        <Navbar />
        <ScrollManager />
        <main className="relative z-10">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/scan" element={<Scan />} />
            <Route path="/scan/:id" element={<Report />} />
            <Route path="/adapters" element={<Adapters />} />
            <Route path="/docs" element={<Docs />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/status" element={<Status />} />
            <Route path="/audit" element={<Audit />} />
            <Route path="/opt-out" element={<OptOut />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/ethics" element={<EthicsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </HealthProvider>
  );
}
