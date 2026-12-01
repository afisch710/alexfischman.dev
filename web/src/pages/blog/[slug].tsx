import React from 'react';
import Link from 'next/link';
import { GetStaticPaths, GetStaticProps } from 'next';
import BlogPost from '../../components/blog/BlogPost';
import { Post } from '../../types/blog';
import postsData from '../../data/posts.json';
import CustomHead from '@/components/common/Head';
import { SITE_CARDS, postCard } from '@/lib/shareCards';
import { shareCardImage } from '@/lib/shareCardUrls';
import ArticleStructuredData from '@/components/common/ArticleStructuredData';
import BreadcrumbStructuredData from '@/components/common/BreadcrumbStructuredData';
import type { Layout } from '@/components/layout/PageLayout';
import { Entry, PostEntry, Stream } from '@/components/af/Entry';

interface BlogPostPageProps {
  post: Post;
  isNew: boolean;
  older: Post[];
}

export default function BlogPostPage({ post, isNew, older }: BlogPostPageProps) {
  return (
    <>
      <CustomHead
        title={`${post.title} | Alex Fischman`}
        description={post.description}
        card={post.draft ? undefined : postCard(post)}
        ogImage={post.ogImage}
        ogUrl={`https://www.alexfischman.dev/blog/${post.slug}`}
        ogType="article"
        keywords={`Alex Fischman, blog, ${post.tags?.join(', ')}`}
        noindex={post.draft}
      />
      <BreadcrumbStructuredData
        items={[
          { name: "Home", url: "https://www.alexfischman.dev/" },
          { name: "Writing", url: "https://www.alexfischman.dev/blog" },
          { name: post.title, url: `https://www.alexfischman.dev/blog/${post.slug}` }
        ]}
      />
      <ArticleStructuredData
        headline={post.title}
        description={post.description}
        datePublished={post.date}
        author={{
          name: "Alex Fischman",
          url: "https://www.alexfischman.dev"
        }}
        image={post.ogImage || shareCardImage((post.draft ? SITE_CARDS.home : postCard(post)).key)}
        url={`https://www.alexfischman.dev/blog/${post.slug}`}
        keywords={post.tags || []}
      />
      <BlogPost post={post} isNew={isNew} />
      <Stream>
        {older.map((p) => <PostEntry key={p.slug} post={p} />)}
        <Entry when={<span className="af-entry-label">More</span>}>
          <div className="af-entry-body"><Link className="af-more" href="/blog/">All writing</Link></div>
        </Entry>
      </Stream>
    </>
  );
}

BlogPostPage.layout = ({ post }: BlogPostPageProps): Layout => ({
  current: 'writing',
  tall: post.title.length > 56,
  headerTitle: post.title,
  hero: <h1 className="af-title" data-af-morph={`/blog/${post.slug}/`}>{post.title}</h1>,
});

export const getStaticPaths: GetStaticPaths = async () => {
  const posts: Post[] = postsData;
  // A draft is never exported: a production build leaves it out, so it has no page on the live site. `yarn dev` still
  // renders it at its URL, for a preview.
  const paths = posts.filter((post) => process.env.NODE_ENV !== 'production' || !post.draft).map((post: Post) => ({
    params: { slug: post.slug },
  }));
  return {
    paths,
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<BlogPostPageProps> = async ({ params }) => {
  const { slug } = params as { slug: string };
  const posts: Post[] = postsData;
  const post = posts.find((p: Post) => p.slug === slug);
  if (!post || (post.draft && process.env.NODE_ENV === 'production')) {
    return { notFound: true };
  }
  const published = posts.filter((p) => !p.draft);
  const at = published.findIndex((p) => p.slug === slug);
  const older = (at === -1 ? [] : published.slice(at + 1, at + 3)).map((p) => ({ ...p, body: '' }));
  return {
    props: { post, isNew: at === 0, older },
  };
};
