import React, { useState } from 'react';
import { CheckCircle, Award, Users, Target } from 'lucide-react';
import { COMPANY_NAME, LICENSE_NUMBER } from '../constants';
import Skeleton from '../components/Skeleton';
import SEO from '../components/SEO';

const AboutImage = () => {
    const [isLoaded, setIsLoaded] = useState(false);
    return (
        <div className="order-1 lg:order-2 relative rounded-3xl overflow-hidden shadow-2xl bg-slate-100">
            {!isLoaded && <Skeleton className="absolute inset-0 w-full h-full z-0" />}
            <img 
              src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80&w=800" 
              alt="Office Team" 
              className={`w-full h-auto object-cover transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => setIsLoaded(true)}
            />
            <div className="absolute -bottom-6 -left-6 bg-blue-600 text-white p-6 rounded-2xl shadow-xl hidden md:block z-10">
              <div className="text-4xl font-bold mb-1">2185</div>
              <div className="text-sm font-medium opacity-90">License<br/>Number</div>
            </div>
        </div>
    );
};

const About: React.FC = () => {
  return (
    <div className="min-h-screen">
      <SEO 
        title="About Us" 
        description="Learn about Suhara Foreign Employment Agency, a government-approved (License No. 2185) recruitment agency in Sri Lanka specializing in European and Gulf jobs." 
      />
      {/* Hero Header */}
      <div className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Who We Are</h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            A trusted leader in the Sri Lankan foreign employment sector, dedicated to ethical recruitment and changing lives.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-24">
        
        {/* Mission & Vision */}
        <div className="grid md:grid-cols-2 gap-12">
          <div className="bg-blue-50 p-8 rounded-3xl border border-blue-100">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white mb-6">
              <Target size={24} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Our Mission</h2>
            <p className="text-slate-600 leading-relaxed">
              Committed to providing the highest quality recruitment consultancy services to broad range of companies, industries and individuals who are looking for professional recruitment consultancy services for specific requirements.
            </p>
          </div>
          <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200">
             <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center text-white mb-6">
              <Award size={24} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Our Vision</h2>
            <p className="text-slate-600 leading-relaxed">
              To aspire to be the standard of excellence, the first choice of the most sought after by clients and developing innovative and value added services in a sustainable manner to our valued clients.
            </p>
          </div>
        </div>

        {/* Story Section */}
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <h2 className="text-3xl font-bold text-slate-900 mb-6">Excellence in Recruitment</h2>
            <div className="space-y-4 text-slate-600 leading-relaxed">
              <p>
                {COMPANY_NAME} operates with Government Approval No. {LICENSE_NUMBER}. We have grown to become a powerhouse in the industry, specializing in European and Middle Eastern markets.
              </p>
              <p>
                We believe that migration should be a safe and rewarding experience. Our team works tirelessly to vet foreign principals, ensuring that every job order we accept meets the high standards set by the Sri Lanka Bureau of Foreign Employment (SLBFE).
              </p>
              <p>
                Today, we stand proud as a bridge between Sri Lankan potential and global demand.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4">
              {['SLBFE Licensed (2185)', 'Travel & Tours', 'Ethical Recruitment', 'Global Network'].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-slate-800 font-medium">
                  <CheckCircle size={18} className="text-blue-600" />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <AboutImage />
        </div>
      </div>
    </div>
  );
};

export default About;