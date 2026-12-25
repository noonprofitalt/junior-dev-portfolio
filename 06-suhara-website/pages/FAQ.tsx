import React, { useState } from 'react';
import { FAQS } from '../constants';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import SEO from '../components/SEO';

const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-20">
      <SEO 
        title="Frequently Asked Questions" 
        description="Find answers to common questions about foreign employment, visa processes, flight tickets, and our recruitment services." 
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12">
          <div className="inline-block p-3 bg-blue-100 rounded-full text-blue-600 mb-4">
            <HelpCircle size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-4">Frequently Asked Questions</h1>
          <p className="text-slate-600">
            Find answers to common questions about foreign employment and our services.
          </p>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, index) => (
            <div 
              key={index} 
              className={`bg-white rounded-xl overflow-hidden transition-all duration-300 border ${openIndex === index ? 'border-blue-500 shadow-md' : 'border-slate-200'}`}
            >
              <button 
                className="w-full px-6 py-5 text-left flex justify-between items-center focus:outline-none"
                onClick={() => toggle(index)}
              >
                <span className={`font-semibold text-lg ${openIndex === index ? 'text-blue-700' : 'text-slate-700'}`}>
                  {faq.question}
                </span>
                {openIndex === index ? (
                  <ChevronUp className="text-blue-500" />
                ) : (
                  <ChevronDown className="text-slate-400" />
                )}
              </button>
              
              <div 
                className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${openIndex === index ? 'max-h-40 py-5 opacity-100' : 'max-h-0 py-0 opacity-0'}`}
              >
                <p className="text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-2">Still have questions?</h3>
            <p className="text-slate-500 mb-6">Can't find the answer you're looking for? Please chat to our friendly team.</p>
            <a href="/contact" className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                Get in Touch
            </a>
        </div>

      </div>
    </div>
  );
};

export default FAQ;