import React from 'react';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import type { Post } from "../types/blog";
import postsData from '@/data/posts.json';
import aboutData from '@/data/about.json';
import CustomHead from '@/components/common/Head';
import PersonStructuredData from '@/components/common/StructuredData';
import WebsiteStructuredData from '@/components/common/WebsiteStructuredData';
import PageLayout from '@/components/layout/PageLayout';
import { Entry, Now, Section, Stream } from '@/components/af/Entry';
import Feature from '@/components/af/Feature';
import SkyPicker from '@/components/af/SkyPicker';
import Spotlight from '@/components/af/Spotlight';
import GithubCalendar from '@/components/github/GithubCalendar';
import { site } from '@/lib/site';

interface Role {
    when: string;
    title: string;
    org: string;
    line?: string;
    work?: { title: string; line: string; href: string }[];
    more?: { label: string; href: string };
}

// A featured post is "New" on Home for 30 days from its date, as of the build (the site rebuilds nightly).
const NEW_DAYS = 30;

export default function Home({ posts, fresh }: { posts: Post[]; fresh: boolean }) {
    // Only a post marked `featured: true` appears on Home (the large slot and the hero chip); every post is under Writing.
    const featured = posts.find((post) => post.featured);
    const roles: Role[] = aboutData.roles;

    return (
        <>
            <CustomHead
                title={site.title}
                description={site.description}
                ogUrl="https://www.alexfischman.dev/"
                canonical="/"
                keywords="Alex Fischman, Smarter Weather, founder, software engineer, Microsoft, Phone Link for iPhone, weather technology, agents"
            />
            <PersonStructuredData
                name="Alex Fischman"
                jobTitle="Founder, Smarter Weather"
                description={site.description}
                url="https://www.alexfischman.dev"
                image="/headshot.JPG"
                email={site.email}
                sameAs={[site.github, site.linkedin]}
                worksFor={[
                    {
                        name: "Smarter Weather",
                        url: "https://smarterweather.com"
                    }
                ]}
                knowsAbout={[
                    "Software Engineering",
                    "Full Stack Development",
                    "Product Development",
                    "Weather Technology",
                    "Microsoft Technologies",
                    "AI and Machine Learning"
                ]}
            />
            <WebsiteStructuredData
                name="Alex Fischman"
                description="Alex Fischman's site: building Smarter Weather, writing and work."
                url="https://www.alexfischman.dev"
                includeSearchAction={true}
            />
            <PageLayout
                home
                hero={
                    <>
                        {featured && <Spotlight post={featured} fresh={fresh} />}
                        <h1 className="af-display">{aboutData.headline}</h1>
                        <div className="af-hero-foot">
                            <Link className="af-pill" href="/experience/">See my work</Link>
                            <SkyPicker />
                        </div>
                    </>
                }
            >
                <Stream>
                    <GithubCalendar />
                    <Entry lead when={<Now>Now</Now>}>
                        <div className="af-entry-body">
                            <p className="af-lead">{aboutData.now}</p>
                            <div className="af-actions">
                                <a className="af-more" href={site.smarterWeather}>smarterweather.com</a>
                                <Link className="af-more" href="/about/">More about me</Link>
                            </div>
                        </div>
                    </Entry>
                    {featured && <Feature post={featured} />}
                    {roles.map((role) => (
                        <Entry key={`${role.when} ${role.title}`} when={<span>{role.when}</span>}>
                            <div className="af-entry-body">
                                <p className="af-entry-title">{role.title} <span className="af-entry-org">at {role.org}</span></p>
                                {role.line && <p className="af-entry-dek">{role.line}</p>}
                                {role.work && (
                                    <ul className="af-entry-sub">
                                        {role.work.map((w) => (
                                            <li key={w.href}>
                                                <Link href={w.href}>
                                                    <span className="af-entry-title">{w.title}</span>
                                                    <span className="af-entry-dek">{w.line}</span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {role.more && <Link className="af-more" href={role.more.href}>{role.more.label}</Link>}
                            </div>
                        </Entry>
                    ))}
                    <Section label="Contact">
                        <p className="af-lead">Email is best: <a className="af-lnk" href={`mailto:${site.email}`}>{site.email}</a></p>
                    </Section>
                </Stream>
            </PageLayout>
        </>
    );
}

export const getStaticProps: GetStaticProps<{ posts: Post[]; fresh: boolean }> = async () => {
    const posts: Post[] = postsData.filter(post => !post.draft);
    const featured = posts.find((post) => post.featured);
    const fresh = !!featured && Date.now() - Date.parse(featured.date) < NEW_DAYS * 86400000;
    return { props: { posts: posts.map(post => ({ ...post, body: '' })), fresh } };
};
