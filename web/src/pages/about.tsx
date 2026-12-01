import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import aboutData from '@/data/about.json';
import CustomHead from '@/components/common/Head';
import { ALEX, ProfilePageStructuredData } from '@/components/common/StructuredData';
import { SITE_CARDS } from '@/lib/shareCards';
import type { Layout } from '@/components/layout/PageLayout';
import { Entry, Section, Stream } from '@/components/af/Entry';
import GithubProfile from '@/components/github/GithubProfile';
import { pageUrl, site } from '@/lib/site';

// A paragraph's [text](href) links: a site path is a client-side Link, anything else a plain anchor.
function linked(text: string): React.ReactNode[] {
    const parts = text.split(/\[([^\]]+)\]\(([^)\s]+)\)/);
    return parts.map((part, i) => {
        if (i % 3 === 0) return part;
        if (i % 3 === 2) return null;
        const href = parts[i + 1];
        return href.startsWith('/')
            ? <Link key={i} className="af-lnk" href={href}>{part}</Link>
            : <a key={i} className="af-lnk" href={href} rel="noopener noreferrer">{part}</a>;
    });
}

export default function About() {
    const { email, linkedin, github, x } = aboutData.contact;

    return (
        <>
            <CustomHead
                title={aboutData.title}
                description={aboutData.description}
                card={SITE_CARDS.about}
                path="/about"
                keywords="Alex Fischman, about, founder, Smarter Weather, software engineer, Microsoft, Phone Link for iPhone, University of Iowa"
            />
            <ProfilePageStructuredData url={pageUrl('/about')} person={{ ...ALEX, jobTitle: 'Founder' }} />
            <Stream>
                <Entry lead when={<Image className="af-headshot" src="/headshot-336.webp" alt="Alex Fischman" width={112} height={112} priority />}>
                    <div className="af-entry-body">
                        <p className="af-lead">{aboutData.lead}</p>
                        <div className="af-actions">
                            <a className="af-more" href={site.smarterWeather}>smarterweather.com</a>
                            <a className="af-more" href={`mailto:${email}`}>{email}</a>
                        </div>
                    </div>
                </Entry>
                {aboutData.sections.map((s) => (
                    <Section key={s.id} anchor={s.id} label={s.label}>
                        {s.paragraphs.map((p, i) => <p key={i} className="af-body">{linked(p)}</p>)}
                        {s.id === 'how-i-build' && <GithubProfile />}
                        {s.links && (
                            <div className="af-actions">
                                {s.links.map((l) => <Link key={l.href} className="af-more" href={l.href}>{l.label}</Link>)}
                            </div>
                        )}
                    </Section>
                ))}
                <Section label="Short bio" anchor="short-bio">
                    <p className="af-body">{aboutData.bio}</p>
                </Section>
                <Section label="Contact" anchor="contact">
                    <p className="af-lead">Email is best: <a className="af-lnk" href={`mailto:${email}`}>{email}</a></p>
                    <div className="af-actions">
                        <a className="af-more" href={linkedin} rel="noopener noreferrer">LinkedIn</a>
                        <a className="af-more" href={github} rel="noopener noreferrer">GitHub</a>
                        <a className="af-more" href={x} rel="noopener noreferrer">X</a>
                    </div>
                </Section>
            </Stream>
        </>
    );
}

About.layout = (): Layout => ({ current: 'about', hero: <h1 className="af-title">About</h1> });
