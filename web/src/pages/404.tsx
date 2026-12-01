import React from 'react';
import Link from 'next/link';
import Head from '../components/common/Head';
import type { Layout } from '@/components/layout/PageLayout';
import { Section, Stream } from '@/components/af/Entry';

export default function Custom404() {
  return (
    <>
      <Head
        title="Page not found | Alex Fischman"
        description="The page you're looking for doesn't exist."
      />
        <Stream>
          <Section label="404">
            <p className="af-lead">There is no page at this address. It may have moved, or the link may be mistyped.</p>
            <div className="af-actions">
              <Link className="af-more" href="/">Go to the home page</Link>
              <Link className="af-more" href="/blog/">All writing</Link>
              <Link className="af-more" href="/experience/">All work</Link>
            </div>
          </Section>
        </Stream>
    </>
  );
}

Custom404.layout = (): Layout => ({ hero: <h1 className="af-title">Page not found</h1> });
