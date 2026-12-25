import React, { useState } from 'react';
import { SERVICES } from '../constants';
import { ArrowRight, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import Skeleton from '../components/Skeleton';
import { Service } from '../types';
import SEO from '../components/SEO';

const ServiceCard: React.FC<{ service: Service; index: number }> = ({ service, index }) => {
    const [imgLoaded, setImgLoaded] = useState(false);
    
    return (
            <div 
              className={`flex flex-col md:flex-row gap-12 items-center ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}
            >
              <div className="w-full md:w-1/2">
                <div className="bg-white p-8 md:p-12 rounded-3xl shadow-sm border border-slate-100 h-full flex flex-col justify-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-8">
                    <service.icon size={32} />
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">{service.title}</h2>
                  <p className="text-slate-600 leading-relaxed text-lg mb-8">
                    {service.description}
                  </p>
                  <ul className="space-y-3 mb-8">
                    <li className="flex items-center text-slate-700">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                      Professional Handling
                    </li>
                    <li className="flex items-center text-slate-700">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                      Timely Execution
                    </li>
                    <li className="flex items-center text-slate-700">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                      Full Compliance
                    </li>
                  </ul>
                  <Link to="/contact" className="inline-flex items-center text-blue-600 font-bold hover:text-blue-800">
                    Inquire Now <ArrowRight size={18} className="ml-2" />
                  </Link>
                </div>
              </div>
              <div className="w-full md:w-1/2">
                <div className="rounded-3xl shadow-lg w-full aspect-[4/3] relative overflow-hidden bg-slate-100">
                    {!imgLoaded && <Skeleton className="absolute inset-0 w-full h-full z-10" />}
                    <img 
                      src={`https://picsum.photos/800/600?random=${index + 10}`} 
                      alt={service.title} 
                      className={`w-full h-full object-cover transition-opacity duration-500 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                      onLoad={() => setImgLoaded(true)}
                    />
                </div>
              </div>
            </div>
    );
};

const Services: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen">
      <SEO 
        title="Our Services" 
        description="Comprehensive foreign employment solutions including recruitment, visa processing, travel ticketing, and corporate HR consultancy." 
      />
      <div className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold mb-4">Our Services</h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            End-to-end recruitment and consultancy solutions designed for success.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid gap-12">
          {SERVICES.map((service, index) => (
             <ServiceCard key={service.id} service={service} index={index} />
          ))}
        </div>

        {/* CTA */}
        <div className="mt-24 bg-blue-600 rounded-3xl p-8 md:p-16 text-center text-white">
          <MessageSquare size={48} className="mx-auto mb-6 text-blue-200" />
          <h2 className="text-3xl font-bold mb-4">Need a Custom Recruitment Solution?</h2>
          <p className="text-blue-100 mb-8 max-w-2xl mx-auto">
            We understand that every business has unique needs. Contact our corporate team to discuss a tailored hiring strategy.
          </p>
          <Link 
            to="/contact" 
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-full font-bold hover:bg-blue-50 transition-colors"
          >
            Contact Corporate Team
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Services;