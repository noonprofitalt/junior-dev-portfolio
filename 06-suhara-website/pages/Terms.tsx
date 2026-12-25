import React from 'react';
import SEO from '../components/SEO';
import { LICENSE_NUMBER } from '../constants';

const Terms: React.FC = () => {
  return (
    <div className="min-h-screen bg-white py-20">
      <SEO title="Terms of Service" description="Terms and Conditions for Suhara Foreign Employment Agency." />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-8">Terms of Service</h1>
        
        <div className="prose prose-slate max-w-none space-y-8">
            <section>
                <h2 className="text-2xl font-bold text-slate-800 mb-4">1. Introduction</h2>
                <p className="text-slate-600">
                    Welcome to Suhara Foreign Employment Agency. We are a government-approved agency holding License No. {LICENSE_NUMBER}. By accessing our website and using our services, you agree to be bound by these Terms.
                </p>
            </section>

            <section>
                <h2 className="text-2xl font-bold text-slate-800 mb-4">2. Accuracy of Information</h2>
                <p className="text-slate-600">
                    You represent and warrant that all information (CV, NIC, Passport details) provided to us is true, accurate, current, and complete. Providing false documents is a criminal offense under Sri Lankan law.
                </p>
            </section>

            <section>
                <h2 className="text-2xl font-bold text-slate-800 mb-4">3. Recruitment Process</h2>
                <p className="text-slate-600 mb-4">
                    Submission of an application does not guarantee employment. Selection is at the sole discretion of the foreign employer. Suhara Agency acts as a facilitator and recruiter.
                </p>
            </section>

             <section>
                <h2 className="text-2xl font-bold text-slate-800 mb-4">4. Fees and Payments</h2>
                <p className="text-slate-600">
                    All recruitment fees charged are in accordance with the regulations set by the Sri Lanka Bureau of Foreign Employment (SLBFE). We do not authorize any third-party sub-agents to collect money on our behalf unless explicitly stated in writing.
                </p>
            </section>

            <section>
                <h2 className="text-2xl font-bold text-slate-800 mb-4">5. Limitation of Liability</h2>
                <p className="text-slate-600">
                    We shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your access to or use of, or inability to access or use, the services.
                </p>
            </section>
        </div>
      </div>
    </div>
  );
};

export default Terms;