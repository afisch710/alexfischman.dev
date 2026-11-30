import React from 'react';
import Image from 'next/image';
import { Experience } from '@/types/experience';
import LinkPreview from '../common/LinkPreview';
import type { Artifact } from '@/types/experience';

export default function ExperiencePage({ experience, org, group }: { experience: Experience; org: string; group?: string }) {
    const paragraphs = experience.description.split(/\n+/).filter((p) => p.trim());
    const artifacts: Artifact[] = (experience.artifacts || []).map((a) => (typeof a === 'string' ? { url: a } : a));
    const links = artifacts.filter((a): a is Extract<Artifact, { url: string }> => 'url' in a && !!a.url);
    const images = artifacts.filter((a) => !('url' in a && a.url) && a.image);

    return (
        <article className="af-article">
            <div className="af-entry-when">
                <span className="af-entry-label">{org}</span>
                {group && <span>{group}</span>}
            </div>
            <div className="af-prose">
                {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                {images.map((a) => (
                    <figure key={a.image}>
                        <Image src={a.image as string} alt={a.title || experience.title} width={0} height={0} sizes="(max-width: 860px) 100vw, 780px" style={{ width: '100%', height: 'auto' }} />
                        {a.description && <figcaption>{a.description}</figcaption>}
                    </figure>
                ))}
                {links.length > 0 && (
                    <>
                        <h3>Links</h3>
                        <ul className="af-entry-sub">
                            {links.map((a) => <li key={a.url}><LinkPreview url={a.url} title={a.title} description={a.description} /></li>)}
                        </ul>
                    </>
                )}
            </div>
        </article>
    );
}
