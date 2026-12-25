import React from 'react';
import SEO from '../components/SEO';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-white py-20">
      <SEO title="Privacy Policy" description="Privacy Policy for Suhara Foreign Employment Agency." />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-8">Privacy Policy</h1>
        
        <div className="prose prose-slate max-w-none space-y-8">
          <p className="text-slate-600 leading-relaxed">
            At Suhara Foreign Employment Agency ("we", "us", "our"), we are committed to protecting your personal information and your right to privacy. This policy explains how we handle your data when you visit our website or use our services.
          </p>

          <section>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">1. Information We Collect</h2>
            <p className="text-slate-600 mb-4">
                We collect personal information that you voluntarily provide to us when you express an interest in obtaining information about us or our products and services, when you participate in activities on the Website, or otherwise when you contact us.
            </p>
            <ul className="list-disc pl-5 text-slate-600 space-y-2">
                <li>Personal Identity Information (Name, Date of Birth, NIC, Passport Number)</li>
                <li>Contact Information (Phone Numbers, Email Addresses, Physical Address)</li>
                <li>Professional Information (CV, Resume, Education History, Work Experience)</li>
                <li>Documents (Copies of Passport, Educational Certificates, Photos)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">2. How We Use Your Information</h2>
            <p className="text-slate-600 mb-4">We use personal information collected via our website for a variety of business purposes described below:</p>
            <ul className="list-disc pl-5 text-slate-600 space-y-2">
                <li>To facilitate the recruitment process and match you with potential employers abroad.</li>
                <li>To process visa, medical, and bureau (SLBFE) documentation.</li>
                <li>To send you administrative information, such as product, service, and new feature information and/or information about changes to our terms, conditions, and policies.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">3. Sharing Your Information</h2>
            <p className="text-slate-600">
                We only share information with the consent of the data subject or where legally required. Specifically, we share your data with foreign principals (employers), the Sri Lanka Bureau of Foreign Employment (SLBFE), and relevant Embassies/Consulates for visa processing.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">4. Data Security</h2>
            <p className="text-slate-600">
                We have implemented appropriate technical and organizational security measures designed to protect the security of any personal information we process.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;