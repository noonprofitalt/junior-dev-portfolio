import React, { useState, useMemo } from 'react';
import { COUNTRIES } from '../constants';
import { MapPin, Briefcase, ArrowRight, Search, Globe2, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Country } from '../types';
import Skeleton from '../components/Skeleton';
import SEO from '../components/SEO';
import { motion, AnimatePresence } from 'framer-motion';

const CountryCard: React.FC<{ country: Country, index: number }> = ({ country, index }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="h-full"
    >
      <Link
        to="/contact"
        className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-primary-600/10 transition-all duration-500 flex flex-col border border-slate-200 h-full transform hover:-translate-y-2 relative"
      >
        {/* Image Container */}
        <div className="relative h-64 w-full overflow-hidden bg-slate-900 border-b border-slate-100">
          {!isLoaded && <Skeleton className="absolute inset-0 w-full h-full z-20" />}

          {/* Main Photo - Human/Location Centric */}
          <img
            src={country.imageUrl}
            alt={country.name}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-60 z-10"></div>

          {/* Region Badge */}
          <div className="absolute top-4 right-4 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-sm border border-white/20 z-20 flex items-center gap-1.5 uppercase tracking-widest">
            <Globe2 size={12} /> {country.region}
          </div>

          {/* Title Inside Image for Impact */}
          <div className="absolute bottom-6 left-6 right-6 z-20">
            <h3 className="text-3xl font-extrabold text-white mb-1 group-hover:text-primary-300 transition-colors font-heading tracking-tight drop-shadow-md">
              {country.name}
            </h3>
            <p className="text-slate-300 text-sm font-medium drop-shadow flex items-center gap-1.5">
              <Building2 size={14} className="text-primary-400" /> Top-Tier Employers
            </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6 flex flex-col flex-grow relative bg-white z-10">
          <p className="text-slate-500 text-sm leading-relaxed mb-6">
            Discover high-paying, secure contract roles across construction, hospitality, and specialized technical sectors. Fully vetted by SLBFE standards.
          </p>

          <div className="mt-auto pt-5 border-t border-slate-100 flex justify-between items-center">
            <div className="flex items-center text-primary-700 font-extrabold bg-primary-50 px-4 py-2 rounded-xl text-sm transition-colors group-hover:bg-primary-100 border border-primary-100">
              <Briefcase size={16} className="mr-2" />
              {country.jobsAvailable} Vacancies
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-primary-600 group-hover:text-white transition-colors">
              <ArrowRight size={18} />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

const Countries: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRegion, setActiveRegion] = useState('All');

  // Interactive filtering logic
  const regions = ['All', ...new Set(COUNTRIES.map(c => c.region))];

  const filteredCountries = useMemo(() => {
    return COUNTRIES.filter(country => {
      const matchesSearch = country.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRegion = activeRegion === 'All' || country.region === activeRegion;
      return matchesSearch && matchesRegion;
    });
  }, [searchQuery, activeRegion]);

  return (
    <div className="bg-slate-50 min-h-screen py-24">
      <SEO
        title="Global Job Search & Destinations"
        description="Search vetted foreign job opportunities in Romania, Dubai, Qatar, and other top global destinations with Suhara. Human-centric recruitment."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Dynamic Search Hero */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-16 mb-16 relative overflow-hidden shadow-2xl border border-slate-800">
          <div className="absolute top-0 right-0 -mr-32 -mt-32 w-96 h-96 bg-primary-600 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

          <div className="relative z-10 max-w-3xl">
            <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 font-heading tracking-tight leading-tight">
              Find Your Next role.<br /> <span className="text-primary-400">Anywhere in the world.</span>
            </h1>
            <p className="text-xl text-slate-300 mb-10 leading-relaxed font-medium">
              We connect skilled professionals with verified international employers. Search live destinations or filter by global region to start your journey.
            </p>

            {/* Randstad-style Search Bar UI */}
            <div className="bg-white p-2 rounded-2xl lg:rounded-full flex flex-col lg:flex-row shadow-xl items-center border border-slate-200 isolate">
              <div className="flex-1 flex items-center px-4 py-3 lg:py-0 w-full lg:w-auto border-b lg:border-b-0 lg:border-r border-slate-100">
                <Search className="text-primary-500 mr-3 flex-shrink-0" size={24} />
                <input
                  type="text"
                  placeholder="Search for a country..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-lg outline-none text-slate-800 placeholder:text-slate-400 bg-transparent font-medium py-2"
                />
              </div>
              <Link to="/contact" className="w-full lg:w-auto bg-primary-600 text-white px-8 py-4 rounded-xl lg:rounded-full font-bold text-lg hover:bg-primary-700 transition-colors whitespace-nowrap text-center shadow-lg shadow-primary-600/20 m-1">
                Apply Now
              </Link>
            </div>
          </div>
        </div>

        {/* Region Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-10">
          <span className="text-sm font-bold text-slate-400 uppercase tracking-widest mr-2 flex items-center gap-2"><MapPin size={16} /> Filter:</span>
          {regions.map((region) => (
            <button
              key={region}
              onClick={() => setActiveRegion(region)}
              className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all ${activeRegion === region ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
            >
              {region}
            </button>
          ))}
        </div>

        {/* Results Grid */}
        <AnimatePresence mode="popLayout">
          {filteredCountries.length > 0 ? (
            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
              {filteredCountries.map((country, index) => (
                <CountryCard key={country.id} country={country} index={index} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="py-20 text-center bg-white rounded-3xl border border-slate-200"
            >
              <Globe2 size={48} className="mx-auto text-slate-300 mb-4" />
              <h3 className="text-2xl font-bold text-slate-900 mb-2 font-heading">No destinations found</h3>
              <p className="text-slate-500">We couldn't find any matches for "{searchQuery}". Try a different term.</p>
              <button onClick={() => { setSearchQuery(''); setActiveRegion('All'); }} className="mt-6 text-primary-600 font-bold hover:underline">Clear Search</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Human-Centric CTA Banner */}
        <div className="mt-24 bg-primary-50 border border-primary-100 rounded-[2.5rem] p-10 md:p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Briefcase size={32} className="text-primary-600" />
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-6 font-heading tracking-tight max-w-2xl mx-auto">
            Ready to advance your career on a global scale?
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
            Even if your ideal destination isn't listed, our recruitment team is constantly sourcing new contracts. Register your profile to be the first to know about new opportunities.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact" className="px-8 py-4 bg-primary-700 text-white font-bold rounded-full hover:bg-primary-800 transition-colors shadow-lg shadow-primary-700/20 text-lg flex items-center justify-center gap-2">
              Submit Your CV <ArrowRight size={20} />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Countries;