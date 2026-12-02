import React from 'react';
import Head from 'next/head';
import { pageUrl, site } from '@/lib/site';

export interface PersonStructuredDataProps {
  name: string;
  jobTitle: string;
  description: string;
  url: string;
  image: string;
  email?: string;
  sameAs?: string[];
  worksFor?: {
    name: string;
    url: string;
  }[];
  knowsAbout?: string[];
}

// Alex as a schema.org Person: Home's Person and About's ProfilePage mainEntity.
export const ALEX: PersonStructuredDataProps = {
  name: "Alex Fischman",
  jobTitle: "Founder, Smarter Weather",
  description: site.description,
  url: pageUrl('/'),
  image: "/headshot.JPG",
  email: site.email,
  sameAs: [site.github, site.linkedin, site.x],
  worksFor: [{ name: "Smarter Weather", url: site.smarterWeather }],
  knowsAbout: [
    "Software Engineering",
    "Full Stack Development",
    "Product Development",
    "Weather Technology",
    "Microsoft Technologies",
    "AI and Machine Learning"
  ]
};

function personSchema({
  name,
  jobTitle,
  description,
  url,
  image,
  email,
  sameAs = [],
  worksFor = [],
  knowsAbout = []
}: PersonStructuredDataProps) {
  return {
    "@type": "Person",
    "name": name,
    "jobTitle": jobTitle,
    "description": description,
    "url": url,
    "image": `https://www.alexfischman.dev${image}`,
    ...(email ? { "email": `mailto:${email}` } : {}),
    "sameAs": sameAs,
    "worksFor": worksFor.map(org => ({
      "@type": "Organization",
      "name": org.name,
      "url": org.url
    })),
    "knowsAbout": knowsAbout,
    "alumniOf": {
      "@type": "Organization",
      "name": "Microsoft",
      "url": "https://www.microsoft.com"
    }
  };
}

export default function PersonStructuredData(props: PersonStructuredDataProps) {
  const structuredData = { "@context": "https://schema.org", ...personSchema(props) };

  return (
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </Head>
  );
}

// A profile page (About) whose main entity is the person.
export function ProfilePageStructuredData({ url, person }: { url: string; person: PersonStructuredDataProps }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "url": url,
    "mainEntity": personSchema(person)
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

interface WebsiteStructuredDataProps {
  name: string;
  description: string;
  url: string;
  author: {
    name: string;
    url: string;
  };
}

export function WebsiteStructuredData({
  name,
  description,
  url,
  author
}: WebsiteStructuredDataProps) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": name,
    "description": description,
    "url": url,
    "author": {
      "@type": "Person",
      "name": author.name,
      "url": author.url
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