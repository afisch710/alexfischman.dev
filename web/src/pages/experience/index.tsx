import React from 'react';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import type { Experience } from '../../types/experience';
import experiencesData from '../../data/experience.json';
import CustomHead from '@/components/common/Head';
import { SITE_CARDS } from '@/lib/shareCards';
import PageLayout from '@/components/layout/PageLayout';
import { Entry, Stream } from '@/components/af/Entry';
import { firstSentence, groupWork, type WorkGroup } from '@/lib/work';

export default function WorkPage({ groups }: { groups: WorkGroup[] }) {
    return (
        <>
            <CustomHead
                title="Work | Alex Fischman"
                description="Work by Alex Fischman: Smarter Weather, side projects, and ten years at Microsoft on Phone Link for iPhone, Phone Link, Windows and Windows Phone."
                card={SITE_CARDS.work}
                ogUrl="https://www.alexfischman.dev/experience"
                keywords="Alex Fischman, work, experience, Microsoft, Phone Link, iOS, Bluetooth, cross-device, Smarter Weather"
            />
            <PageLayout current="work" hero={<h1 className="af-title">Work</h1>}>
                <Stream>
                    {groups.map((g) => (
                        <Entry key={g.id} id={g.id} when={<span className="af-entry-label">{g.org}</span>}>
                            <div className="af-entry-body af-work">
                                {g.title !== g.org && <h2 className="af-entry-title">{g.title}</h2>}
                                <ul className="af-entry-sub">
                                    {g.items.map((e) => (
                                        <li key={e.slug}>
                                            <Link href={`/experience/${e.slug}/`}>
                                                <span className="af-entry-title">{e.title}</span>
                                                <span className="af-entry-dek">{firstSentence(e.description)}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </Entry>
                    ))}
                </Stream>
            </PageLayout>
        </>
    );
}

export const getStaticProps: GetStaticProps<{ groups: WorkGroup[] }> = async () => {
    const experiences = experiencesData as Experience[];
    return {
        props: {
            groups: groupWork(experiences),
        },
    };
};
