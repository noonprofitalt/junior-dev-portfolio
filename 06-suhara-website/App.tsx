import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Countries from './pages/Countries';
import Services from './pages/Services';
import Expertise from './pages/Expertise';
import FAQ from './pages/FAQ';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import { LanguageProvider } from './contexts/LanguageContext';

import { HelmetProvider } from 'react-helmet-async';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App: React.FC = () => {
  return (
    <HelmetProvider>
      <LanguageProvider>
        <Router>
          <ScrollToTop />
          <div className="flex flex-col min-h-screen">
            <div className="fixed top-0 left-0 right-0 h-8 bg-slate-900 text-slate-100 text-xs px-4 flex items-center justify-center gap-x-3 z-[70] border-b border-slate-700 whitespace-nowrap overflow-hidden">
              <span className="truncate"><strong>DEMO SANDBOX</strong> — Suhara Agency Website (Simulated Backend · Sample Data)</span>
              <a href="https://github.com/noonprofitalt/junior-dev-portfolio" target="_blank" rel="noreferrer" className="underline text-sky-300 hover:text-sky-200 shrink-0">View Source</a>
            </div>
            <Navbar />
            <main className="flex-grow pt-8">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about-us" element={<About />} />
                <Route path="/country" element={<Countries />} />
                <Route path="/our-services" element={<Services />} />
                <Route path="/capabilities-expertise" element={<Expertise />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-of-service" element={<Terms />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </Router>
      </LanguageProvider>
    </HelmetProvider>
  );
};

export default App;