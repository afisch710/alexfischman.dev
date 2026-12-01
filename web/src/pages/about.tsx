import React from 'react';
import Image from 'next/image';
import aboutData from '@/data/about.json';
import CustomHead from '@/components/common/Head';
import { SITE_CARDS } from '@/lib/shareCards';
import PageLayout from '@/components/layout/PageLayout';
import { Section, Stream } from '@/components/af/Entry';
import GithubProfile from '@/components/github/GithubProfile';

export default function About() {
    const sections: { label: string; paragraphs: string[] }[] = aboutData.sections;
    const { email, linkedin, github } = aboutData.contact;

    return (
        <>
            <CustomHead
                title={aboutData.title}
                description={aboutData.description}
                card={SITE_CARDS.about}
                ogUrl="https://www.alexfischman.dev/about"
                keywords="Alex Fischman, about, founder, Smarter Weather, software engineer, Microsoft, Phone Link for iPhone, University of Iowa"
            />
            <PageLayout current="about" hero={<h1 className="af-title">About</h1>}>
                <Stream>
                    {sections.map((s) => (
                        <Section key={s.label} label={s.label}>
                            {s.label === 'About' && (
                                <Image className="af-headshot" src="/headshot.JPG" alt="Alex Fischman" width={112} height={112} priority />
                            )}
                            {s.paragraphs.map((p, i) => <p key={i} className="af-body">{p}</p>)}
                        </Section>
                    ))}
                    <Section label="GitHub" id="github">
                        <GithubProfile />
                        <div className="af-actions">
                            <a className="af-more" href={github} rel="noopener noreferrer">github.com/afisch710</a>
                        </div>
                    </Section>
                    <Section label="Contact">
                        <p className="af-lead">Email is best: <a className="af-lnk" href={`mailto:${email}`}>{email}</a></p>
                        <div className="af-actions">
                            <a className="af-more" href={linkedin} rel="noopener noreferrer">LinkedIn</a>
                        </div>
                    </Section>
                </Stream>
            </PageLayout>
        </>
    );
}
