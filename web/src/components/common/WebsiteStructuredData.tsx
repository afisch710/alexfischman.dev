import Head from 'next/head';
import React from 'react';
import { pageUrl } from '@/lib/site';

interface WebsiteStructuredDataProps {
  name: string;
  description: string;
  url: string;
}

export default function WebsiteStructuredData({
  name,
  description,
  url
}: WebsiteStructuredDataProps) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": name,
    "description": description,
    "url": url,
    "author": {
      "@type": "Person",
      "name": "Alex Fischman",
      "url": pageUrl('/')
    }
  };

  return (
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </Head>
  );
}
