import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X, Globe, ChevronDown, MapPin, Building2, Briefcase, Phone, ChevronRight, ArrowRight } from 'lucide-react';
import { NAV_ITEMS, COUNTRIES } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';
import { Language } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();

  // Handle scroll effect for sticky nav
  useEffect(() => {
    const handleScroll = () => {
      setHasScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const toggleMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
    if (!isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  };

  const handleLangChange = (lang: Language) => {
    setLanguage(lang);
    setLangMenuOpen(false);
  };

  const getLangLabel = (l: Language) => {
    switch (l) {
      case 'en': return 'English';
      case 'si': return 'සිංහල';
      case 'ta': return 'தமிழ்';
      default: return 'English';
    }
  };

  return (
    <>
      <nav className={`fixed w-full top-8 z-[60] transition-all duration-300 ${hasScrolled ? 'bg-white/95 backdrop-blur-md shadow-md py-2 border-b border-slate-200' : 'bg-white py-4 border-b border-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14">

            {/* Logo Group */}
            <div className="flex items-center">
              <Link to="/" className="flex-shrink-0 flex items-center gap-3 group">
                <div className="bg-primary-700 p-2.5 rounded-xl text-white group-hover:bg-primary-600 transition-colors shadow-lg shadow-primary-700/20">
                  <Globe size={26} strokeWidth={2.5} />
                </div>
                <div className="flex flex-col">
                  <span className="font-heading font-extrabold text-2xl text-slate-900 leading-none tracking-tight group-hover:text-primary-700 transition-colors">SUHARA</span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-0.5">Global Talent Agency</span>
                </div>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-1 border border-slate-100 p-1.5 rounded-full bg-slate-50/50 shadow-sm">
              <NavLink to="/" className={({ isActive }) => `px-5 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>Home</NavLink>

              {/* Mega Menu Trigger: Destinations */}
              <div className="relative group px-1">
                <NavLink to="/country" className={({ isActive }) => `flex items-center gap-1 px-4 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
                  Destinations <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-300" />
                </NavLink>

                {/* Mega Menu Dropdown */}
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 w-[600px]">
                  <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 grid grid-cols-2 gap-x-8 gap-y-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50 rounded-bl-full -z-10 opacity-50"></div>
                    {COUNTRIES.slice(0, 6).map((country) => (
                      <Link key={country.id} to={`/country`} className="flex items-start gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                          <img src={country.imageUrl} alt={country.name} className="w-full h-full object-cover group-hover/item:scale-110 transition-transform duration-500" />
                        </div>
                        <div>
                          <h4 className="font-heading font-bold text-slate-900 mb-0.5 group-hover/item:text-primary-600 transition-colors">{country.name}</h4>
                          <p className="text-xs font-semibold text-slate-500">{country.jobsAvailable} Openings</p>
                        </div>
                      </Link>
                    ))}
                    <div className="col-span-2 mt-2 pt-4 border-t border-slate-100 text-center">
                      <Link to="/country" className="text-sm font-bold text-primary-600 hover:text-primary-700 flex items-center justify-center gap-1">
                        Explore All Global Destinations <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <NavLink to="/our-services" className={({ isActive }) => `px-5 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>Services</NavLink>
              <NavLink to="/about-us" className={({ isActive }) => `px-5 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>About</NavLink>
              <NavLink to="/contact" className={({ isActive }) => `px-5 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>Contact</NavLink>
            </div>

            {/* Right Actions */}
            <div className="hidden lg:flex items-center space-x-6">
              {/* Language Selector */}
              <div className="relative">
                <button
                  onClick={() => setLangMenuOpen(!langMenuOpen)}
                  className="flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 focus:outline-none"
                >
                  <Globe size={16} className="text-slate-400" /> {getLangLabel(language)} <ChevronDown size={14} className="text-slate-400" />
                </button>
                <AnimatePresence>
                  {langMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full right-0 mt-4 w-40 bg-white rounded-xl shadow-xl border border-slate-200 py-2 overflow-hidden z-50"
                    >
                      {(['en', 'si', 'ta'] as Language[]).map((l) => (
                        <button
                          key={l}
                          onClick={() => handleLangChange(l)}
                          className={`flex items-center w-full text-left px-5 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors ${language === l ? 'text-primary-700 bg-primary-50/50' : 'text-slate-600'}`}
                        >
                          {getLangLabel(l)}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to="/contact"
                className="bg-primary-700 text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-primary-800 transition-colors shadow-lg shadow-primary-700/20 active:scale-95 flex items-center gap-2"
              >
                Hire Talent <ChevronRight size={16} />
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <div className="flex items-center gap-4 lg:hidden">
              <button
                onClick={() => {
                  const langs: Language[] = ['en', 'si', 'ta'];
                  const nextIdx = (langs.indexOf(language) + 1) % langs.length;
                  setLanguage(langs[nextIdx]);
                }}
                className="text-xs font-black text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200"
              >
                {language.toUpperCase()}
              </button>

              <button
                onClick={toggleMenu}
                className="inline-flex items-center justify-center p-2 rounded-xl text-slate-900 bg-slate-100 hover:bg-slate-200 focus:outline-none transition-colors"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Modern Off-Canvas Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[50] lg:hidden"
              onClick={toggleMenu}
            />

            {/* Drawer Panel */}
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-[85vw] max-w-[400px] bg-white z-[70] lg:hidden shadow-2xl flex flex-col border-l border-slate-200"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="bg-primary-700 p-2 rounded-lg text-white">
                    <Globe size={20} />
                  </div>
                  <span className="font-heading font-extrabold text-xl text-slate-900 tracking-tight">Menu</span>
                </div>
                <button onClick={toggleMenu} className="p-2 bg-white rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 shadow-sm">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-6 px-4 flex flex-col gap-2">
                <NavLink to="/" className={({ isActive }) => `flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                  Home
                </NavLink>
                <NavLink to="/country" className={({ isActive }) => `flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                  Global Destinations
                </NavLink>
                <NavLink to="/our-services" className={({ isActive }) => `flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                  Our Services
                </NavLink>
                <NavLink to="/about-us" className={({ isActive }) => `flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                  Corporate Profile
                </NavLink>
                <NavLink to="/faq" className={({ isActive }) => `flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                  Help / FAQs
                </NavLink>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
                <Link to="/contact" className="flex items-center justify-center gap-2 w-full py-4 bg-white border-2 border-primary-600 text-primary-700 rounded-xl font-bold text-lg hover:bg-primary-50 transition-colors">
                  <Briefcase size={20} /> Send Your CV
                </Link>
                <Link to="/contact" className="flex items-center justify-center gap-2 w-full py-4 bg-primary-700 text-white rounded-xl font-bold text-lg hover:bg-primary-800 transition-colors shadow-lg shadow-primary-700/20">
                  <Building2 size={20} /> Hire Talent (B2B)
                </Link>
                <div className="pt-4 text-center">
                  <p className="text-slate-500 font-medium text-sm flex items-center justify-center gap-1"><Phone size={14} /> Support: +94 70 700 8000</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;