import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Clock, Award, Users, Globe, Quote, ChevronLeft, ChevronRight, Briefcase, Search, Stethoscope, Plane, BadgeCheck, FileCheck, CheckSquare, ChevronDown } from 'lucide-react';
import { COUNTRIES, SERVICES, LICENSE_NUMBER, TESTIMONIALS } from '../constants';
import LeadCaptureModal from '../components/LeadCaptureModal';
import SEO from '../components/SEO';
import { useLanguage } from '../contexts/LanguageContext';
import { Country } from '../types';
import { motion } from 'framer-motion';

const Home: React.FC = () => {
  const [showLeadModal, setShowLeadModal] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    // Trigger the popup after 4 seconds
    const timer = setTimeout(() => {
      setShowLeadModal(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col w-full bg-slate-50">
      <SEO
        title="Home"
        description="Suhara Foreign Employment Agency - Government Approved (No. 2185). Find secure jobs in Romania, Dubai, Qatar, and Europe."
      />

      <LeadCaptureModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
      />

      {/* NES Fircroft Style Massive Hero with Solid Accent Button Overlays */}
      <section className="relative w-full min-h-[90vh] flex flex-col justify-center items-center overflow-hidden bg-slate-900 border-b-8 border-amber-400">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1518684079-3c830dcef6fb?auto=format&fit=crop&q=80&w=2000" // Dubai Skyline
            className="w-full h-full object-cover opacity-30 object-center"
            alt="Global Cityscape"
          />
          {/* Dramatic dark gradient like NES Fircroft */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 w-full flex flex-col lg:flex-row items-center justify-between gap-12 mt-16 lg:mt-0">
          <div className="max-w-2xl text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}
              className="inline-flex items-center gap-2 py-1.5 px-4 rounded bg-slate-900/50 backdrop-blur border border-slate-700 text-white text-sm font-bold mb-6 tracking-widest uppercase">
              <ShieldCheck size={16} className="text-amber-400" />
              SLBFE License No. {LICENSE_NUMBER}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}
              className="text-5xl md:text-7xl font-extrabold text-white leading-[1.1] font-heading tracking-tight mb-6">
              Recruitment Solutions and <br />
              <span className="relative inline-block mt-2">
                Global Jobs
                {/* Golden underline signature */}
                <div className="absolute -bottom-2 left-0 w-full h-2 bg-amber-400"></div>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4 }}
              className="text-xl text-slate-300 mb-10 leading-relaxed font-medium">
              Our fully licensed headquarters offers specialist recruiters, international payroll compliance, and dedicated assignment support personnel.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button onClick={() => setShowLeadModal(true)} className="px-8 py-4 bg-transparent border-2 border-amber-400 text-amber-400 font-bold text-lg hover:bg-amber-400 hover:text-slate-900 transition-all text-center uppercase tracking-wider font-heading">
                Hire Top Talent
              </button>
              <Link to="/contact" className="px-8 py-4 bg-amber-400 border-2 border-amber-400 text-slate-900 font-bold text-lg hover:bg-amber-300 hover:border-amber-300 transition-all text-center uppercase tracking-wider font-heading">
                Search Global Jobs
              </Link>
            </motion.div>
          </div>

          {/* Trust Badges - Desktop Float Right */}
          <div className="hidden lg:flex flex-col gap-4 items-end justify-center perspective-1000">
            <div className="bg-slate-900/80 backdrop-blur p-6 border-l-4 border-amber-400 shadow-2xl">
              <div className="flex items-center gap-4">
                <BadgeCheck size={32} className="text-amber-400" />
                <div>
                  <div className="text-white font-bold text-lg uppercase font-heading tracking-wider">ISO 9001:2015</div>
                  <div className="text-slate-400 text-sm">Certified Quality Management</div>
                </div>
              </div>
            </div>
            <div className="bg-slate-900/80 backdrop-blur p-6 border-l-4 border-primary-500 shadow-2xl ml-8">
              <div className="flex items-center gap-4">
                <Globe size={32} className="text-primary-400" />
                <div>
                  <div className="text-white font-bold text-lg uppercase font-heading tracking-wider">15+ Nations</div>
                  <div className="text-slate-400 text-sm">Global Employment Reach</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Adecco Style Split "Looking For..." Section */}
      <section className="bg-white py-0 border-b border-slate-200 overflow-hidden">
        <div className="flex flex-col md:flex-row w-full h-auto min-h-[600px]">
          {/* Look for Job - Adecco Red/Blue Concept -> We use Primary Blue */}
          <div className="flex-1 flex flex-col justify-center p-12 md:p-24 bg-white border-r border-slate-100">
            <h2 className="text-4xl md:text-5xl font-extrabold text-primary-900 mb-6 font-heading tracking-tight">
              Looking for a job?
            </h2>
            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
              We have thousands of secure, vetted contracts across Europe and the Middle East. Register with Suhara to find your perfect match.
            </p>
            <Link to="/contact" className="inline-flex text-primary-600 font-bold text-lg uppercase tracking-wider hover:text-primary-800 transition-colors">
              FIND A JOB <ArrowRight className="ml-2 w-6 h-6" />
            </Link>

            <div className="w-16 h-1 mt-12 bg-primary-100"></div>

            <h2 className="text-4xl md:text-5xl font-extrabold text-primary-900 mt-16 mb-6 font-heading tracking-tight">
              Looking to hire?
            </h2>
            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
              Join 1,000's of local and global companies. Start building your best international workforce with our rigorous screening protocol.
            </p>
            <button onClick={() => setShowLeadModal(true)} className="inline-flex text-primary-600 font-bold text-lg uppercase tracking-wider hover:text-primary-800 transition-colors text-left">
              VIEW EMPLOYER SERVICES <ArrowRight className="ml-2 w-6 h-6" />
            </button>
          </div>

          {/* Huge Human-Centric Image Right Side */}
          <div className="flex-1 relative hidden md:block bg-slate-100">
            <img
              src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=1200"
              alt="Smiling professional"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Adecco Style 6-Step Process Grid */}
      <section className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl md:text-5xl font-extrabold text-primary-900 mb-4 font-heading tracking-tight">The Recruitment Process</h2>
            <p className="text-xl text-slate-500">How we deploy world-class talent securely and efficiently.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-16 gap-x-12">
            {[
              { icon: Search, title: "Search for a job", desc: "Discover thousands of local and international jobs across various technical and service industries." },
              { icon: CheckSquare, title: "Match your skills", desc: "Our recruitment specialists cross-reference your experience with exact employer demands." },
              { icon: Briefcase, title: "Interview & Assess", desc: "Rigorous technical trade tests and English/Arabic language fluency assessments." },
              { icon: Stethoscope, title: "Medical Gate", desc: "Complete GCC/EU approved GAMCA medical clearances and background checks." },
              { icon: FileCheck, title: "Visa Processing", desc: "Our embedded embassy liaison handles all complex immigration protocols." },
              { icon: Plane, title: "Get Deployed", desc: "Receive your airline ticket, cultural briefing, and step confidently into your new role." }
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col md:flex-row gap-6 items-start group">
                {/* Clean Outline Icon - Adecco style */}
                <div className="w-20 h-20 rounded-full border border-slate-200 flex items-center justify-center flex-shrink-0 group-hover:border-primary-600 transition-colors">
                  <step.icon size={36} className="text-primary-600" strokeWidth={1} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-primary-900 mb-3 font-heading tracking-tight">{step.title}</h3>
                  <p className="text-slate-600 leading-relaxed text-lg">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NES Fircroft Huge Regional Office Cards */}
      <section className="py-24 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 font-heading tracking-tight">
              Global Destinations
            </h2>
            <div className="w-24 h-1.5 bg-amber-400"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Manually building massive cards to perfectly match NES style */}
            {COUNTRIES.slice(0, 3).map((country) => (
              <Link to="/country" key={country.id} className="group relative h-[450px] w-full overflow-hidden block border-b-4 border-transparent hover:border-amber-400 transition-all duration-300 shadow-xl">
                <img
                  src={country.imageUrl}
                  alt={country.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent opacity-90 transition-opacity duration-500"></div>

                <div className="absolute bottom-0 left-0 p-8 w-full z-10">
                  <h3 className="text-4xl font-extrabold text-white mb-2 font-heading tracking-tight drop-shadow-lg">
                    {country.name}
                  </h3>
                  <div className="w-16 h-1 bg-amber-400 mb-4 transition-all duration-300 group-hover:w-32"></div>

                  <p className="text-slate-200 mb-6 line-clamp-2 text-lg drop-shadow">
                    We have direct partnerships with enterprise employers ensuring secure contracts and top benefits.
                  </p>

                  <span className="text-amber-400 font-bold uppercase tracking-widest text-sm inline-flex items-center group-hover:text-amber-300 transition-colors">
                    Read more <ArrowRight size={16} className="ml-2 transform group-hover:translate-x-2 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link to="/country" className="inline-block px-10 py-5 bg-primary-900 text-white font-bold text-lg hover:bg-primary-800 transition-colors tracking-widest uppercase font-heading text-center border-b-4 border-primary-700">
              View All Regions
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials - Simplified Corporate Style */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="text-4xl font-extrabold text-slate-900 mb-4 font-heading tracking-tight">Verified Placements</h2>
            <p className="text-xl text-slate-500">Success stories from our global network.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            {TESTIMONIALS.slice(0, 2).map((t) => (
              <div key={t.id} className="bg-slate-50 p-10 rounded-2xl relative">
                <Quote size={48} className="text-slate-200 absolute top-8 left-8" />
                <div className="relative z-10">
                  <p className="text-xl text-slate-700 italic leading-relaxed mb-8 pt-6 tracking-wide">
                    "{t.quote}"
                  </p>
                  <div className="flex items-center gap-4">
                    <img src={t.imageUrl} alt={t.name} className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm" />
                    <div>
                      <div className="font-bold text-slate-900 text-lg">{t.name}</div>
                      <div className="text-primary-600 text-sm font-semibold uppercase tracking-wider">{t.role} • {t.country}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;