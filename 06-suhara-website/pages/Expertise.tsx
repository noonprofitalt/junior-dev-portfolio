import React from 'react';
import { EXPERTISE_AREAS } from '../constants';
import { Check } from 'lucide-react';
import SEO from '../components/SEO';

const Expertise: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
       <SEO 
         title="Capabilities & Expertise" 
         description="Specialized recruitment expertise in Hotel, Mechanical, Construction, Security, and Domestic sectors for international markets." 
       />
       <div className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold mb-4">Capabilities & Expertise</h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Specialized recruitment across diverse industries in Europe and the Gulf.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {EXPERTISE_AREAS.map((area, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-100 p-8 rounded-2xl hover:border-blue-200 hover:shadow-lg transition-all group">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-700 mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <area.icon size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">{area.title}</h3>
              <p className="text-slate-500 mb-4 text-sm leading-relaxed">
                Recruiting qualified personnel for {area.title} roles.
              </p>
              <ul className="space-y-2">
                {[1, 2, 3].map(i => (
                  <li key={i} className="flex items-center text-sm text-slate-700">
                    <Check size={14} className="text-blue-500 mr-2" />
                    <span>Specialized Screening</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Detailed List based on Suhara Posters */}
        <div className="bg-blue-50 rounded-3xl p-8 md:p-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-10 text-center">Our Specialized Categories</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h3 className="font-bold text-blue-900 mb-4 border-b pb-2">Hotel Section</h3>
                    <ul className="space-y-2 text-slate-600 text-sm">
                        <li>Chef / Cook</li>
                        <li>Kitchen Helper</li>
                        <li>Waiter / Waitress</li>
                        <li>Room Attendant</li>
                        <li>Pastry Chef</li>
                        <li>Bartender</li>
                    </ul>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h3 className="font-bold text-blue-900 mb-4 border-b pb-2">Mechanic Section</h3>
                    <ul className="space-y-2 text-slate-600 text-sm">
                        <li>Auto Mechanic</li>
                        <li>Auto Painter</li>
                        <li>Auto Electrician</li>
                        <li>Mechanic Helper</li>
                        <li>Denter</li>
                    </ul>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h3 className="font-bold text-blue-900 mb-4 border-b pb-2">Operator Section</h3>
                    <ul className="space-y-2 text-slate-600 text-sm">
                        <li>Excavator Operator</li>
                        <li>Backhoe Operator</li>
                        <li>Forklift Operator</li>
                        <li>Asphalt Operator</li>
                        <li>Heavy Driver</li>
                    </ul>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h3 className="font-bold text-blue-900 mb-4 border-b pb-2">General / Factory</h3>
                    <ul className="space-y-2 text-slate-600 text-sm">
                        <li>Factory Worker</li>
                        <li>General Labour</li>
                        <li>Cleaner</li>
                        <li>Security Guard</li>
                        <li>Assistant Teacher</li>
                    </ul>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default Expertise;