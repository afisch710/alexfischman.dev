import React from 'react';
import { GetStaticProps } from 'next';
import type { Post } from '../../types/blog';
import postsData from '../../data/posts.json';
import CustomHead from '@/components/common/Head';
import { SITE_CARDS } from '@/lib/shareCards';
import PageLayout from '@/components/layout/PageLayout';
import { PostEntry, Stream } from '@/components/af/Entry';

export default function BlogIndex({ posts }: { posts: Post[] }) {
    return (
        <>
            <CustomHead
                title="Writing | Alex Fischman"
                description="Writing by Alex Fischman on building software and the projects along the way."
                card={SITE_CARDS.writing}
                ogUrl="https://www.alexfischman.dev/blog"
                keywords="Alex Fischman, blog, writing, software engineering, agents, Smarter Weather, web development"
            />
            <PageLayout current="writing" hero={<h1 className="af-title">Writing</h1>}>
                <Stream>
                    {posts.map((post, i) => <PostEntry key={post.slug} post={post} isNew={i === 0} />)}
                </Stream>
            </PageLayout>
        </>
    );
}

export const getStaticProps: GetStaticProps<{ posts: Post[] }> = async () => {
    const posts: Post[] = postsData;
    return { props: { posts: posts.filter(post => !post.draft).map(post => ({ ...post, body: '' })) } };
};
