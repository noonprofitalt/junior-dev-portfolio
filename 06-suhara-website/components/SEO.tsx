import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title: string;
  description: string;
  image?: string;
  url?: string;
}

const SEO: React.FC<SEOProps> = ({
  title,
  description,
  image = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&q=80&w=1200',
  url = typeof window !== 'undefined' ? window.location.href : 'https://suhara-recruitment.com/'
}) => {
  const schemaOrg = {
    "@context": "https://schema.org",
    "@type": "EmploymentAgency",
    "name": "Suhara International Recruitment",
    "url": "https://suhara-recruitment.com/",
    "telephone": "+94 11 123 4567",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "123 Corporate Tower, Galle Road",
      "addressLocality": "Colombo",
      "postalCode": "00300",
      "addressCountry": "LK"
    }
  };

  return (
    <Helmet>
      <title>{`${title} | Suhara Foreign Employment Agency`}</title>
      <meta name="description" content={description} />

      {/* OpenGraph / Facebook */}
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={`${title} | Suhara Foreign Employment Agency`} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={`${title} | Suhara Foreign Employment Agency`} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* Schema.org JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(schemaOrg)}
      </script>
    </Helmet>
  );
};

export default SEO;