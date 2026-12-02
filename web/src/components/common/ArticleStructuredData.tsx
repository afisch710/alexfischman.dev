import Head from 'next/head';
import React from 'react';
import { absoluteUrl } from './Head';
import { pageUrl, site } from '@/lib/site';

interface ArticleStructuredDataProps {
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  author: {
    name: string;
    url: string;
  };
  image: string;
  url: string;
  keywords?: string[];
}

export default function ArticleStructuredData({
  headline,
  description,
  datePublished,
  dateModified,
  author,
  image,
  url,
  keywords = []
}: ArticleStructuredDataProps) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": headline,
    "description": description,
    "image": absoluteUrl(image),
    "datePublished": datePublished,
    "dateModified": dateModified || datePublished,
    "author": {
      "@type": "Person",
      "name": author.name,
      "url": author.url,
      "sameAs": [site.github, site.linkedin, site.x]
    },
    "publisher": {
      "@type": "Person",
      "name": "Alex Fischman",
      "url": pageUrl('/'),
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.alexfischman.dev/af_dark.png"
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": url
    },
    "keywords": keywords.join(', '),
    "articleSection": "Technology",
    "inLanguage": "en-US"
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
