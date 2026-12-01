import React from 'react';
import Link from 'next/link';
import { GetStaticPaths, GetStaticProps } from 'next';
import ExperiencePage from '@/components/experience/ExperiencePage';
import type { Experience } from '../../types/experience';
import experiencesData from '../../data/experience.json';
import CustomHead from '@/components/common/Head';
import BreadcrumbStructuredData from '@/components/common/BreadcrumbStructuredData';
import type { Layout } from '@/components/layout/PageLayout';
import { Entry, Stream } from '@/components/af/Entry';
import { groupOf } from '@/lib/work';
import { entryCard } from '@/lib/shareCards';

interface ExperienceSlugPageProps {
  experience: Experience;
  group: { org: string; title: string } | null;
}

export default function ExperienceSlugPage({ experience, group }: ExperienceSlugPageProps) {
  return (
    <>
      <CustomHead
        title={`${experience.title} | Alex Fischman`}
        description={experience.description}
        card={entryCard(experience)}
        ogImage={experience.ogImage}
        ogUrl={`https://www.alexfischman.dev/experience/${experience.slug}`}
        keywords={`Alex Fischman, experience, ${experience.tags?.join(', ')}`}
      />
      <BreadcrumbStructuredData
        items={[
          { name: "Home", url: "https://www.alexfischman.dev/" },
          { name: "Work", url: "https://www.alexfischman.dev/experience" },
          { name: experience.title, url: `https://www.alexfischman.dev/experience/${experience.slug}` }
        ]}
      />
      <ExperiencePage experience={experience} org={group?.org ?? experience.company} group={group && group.title !== group.org ? group.title : undefined} />
      <Stream>
        <Entry when={<span className="af-entry-label">More</span>}>
          <div className="af-entry-body">
            <Link className="af-more" href="/experience/">All work</Link>
          </div>
        </Entry>
      </Stream>
    </>
  );
}

ExperienceSlugPage.layout = ({ experience }: ExperienceSlugPageProps): Layout => ({
  current: 'work',
  tall: experience.title.length > 56,
  headerTitle: experience.title,
  hero: <h1 className="af-title" data-af-morph={`/experience/${experience.slug}/`}>{experience.title}</h1>,
});

export const getStaticPaths: GetStaticPaths = async () => {
  const experiences: Experience[] = [...(experiencesData as Experience[])].sort((a, b) => a.priority - b.priority);
  const paths = experiences.map((exp: Experience) => ({
    params: { slug: exp.slug },
  }));
  return {
    paths,
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<ExperienceSlugPageProps> = async ({ params }) => {
  const { slug } = params as { slug: string };
  const experiences = experiencesData as Experience[];
  const experience = experiences.find((exp: Experience) => exp.slug === slug);
  if (!experience) {
    return { notFound: true };
  }
  const g = groupOf(experience);
  return {
    props: { experience, group: g ? { org: g.org, title: g.title } : null },
  };
};
