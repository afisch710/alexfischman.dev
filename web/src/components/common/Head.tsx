import Head from 'next/head';
import React from 'react';
import { SITE_CARDS, shareCardAlt, type ShareCard } from '@/lib/shareCards';
import { shareCardImage, shareCardVideo } from '@/lib/shareCardUrls';

const SITE = 'https://www.alexfischman.dev';
// Off: in Messages a tap on a video preview opens the video player instead of the link (#889). The MP4s are still
// built and uploaded, so true brings the five og:video tags back.
const SHARE_CARD_VIDEO = false;

// A site path ("/x.png") on the site's origin; an absolute URL as is.
export function absoluteUrl(url: string): string {
    return /^https?:\/\//.test(url) ? url : `${SITE}${url}`;
}

interface HeadProps {
    title: string;
    description: string;
    // The page's share card (lib/shareCards.ts, drawn by scripts/generate-share-cards.ts): a 1200x630 JPEG and a
    // looping MP4 under /og/. Pages without one (home, 404, drafts) use the home card. Ignored when ogImage is set.
    card?: ShareCard;
    // The page's own image, which wins over its card and has no video.
    ogImage?: string | null;
    ogUrl?: string;
    ogType?: string;
    canonical?: string;
    keywords?: string;
    author?: string;
    // Keeps the page out of search indexes (a draft previewed in dev; drafts are never exported).
    noindex?: boolean;
}

export default function CustomHead({
    title,
    description,
    card,
    ogImage,
    ogUrl = 'https://www.alexfischman.dev', // Default URL
    ogType = 'website', // Default OG type
    canonical,
    keywords = 'Alex Fischman, Smarter Weather, founder, software engineer, Microsoft, Phone Link for iPhone, weather technology',
    author = 'Alex Fischman',
    noindex = false,
}: HeadProps) {
    const fullCanonical = canonical ? `${SITE}${canonical}` : ogUrl;
    const shown = card ?? SITE_CARDS.home;
    const image = absoluteUrl(ogImage || shareCardImage(shown.key));
    const imageAlt = shareCardAlt(shown);
    const video = absoluteUrl(shareCardVideo(shown.key));
    
    return (
        <Head>
            {/* Primary Meta Tags */}
            <title>{title}</title>
            <meta name="description" content={description} />
            <meta name="keywords" content={keywords} />
            <meta name="author" content={author} />
            <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} key="robots" />
            <meta name="googlebot" content={noindex ? "noindex, nofollow" : "index, follow"} />
            
            {/* Canonical URL */}
            <link rel="canonical" href={fullCanonical} />

            {/* Open Graph */}
            <meta property="og:type" content={ogType} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={ogUrl} />
            <meta property="og:image" content={image} />
            {!ogImage && (
                <>
                    <meta property="og:image:type" content="image/jpeg" />
                    <meta property="og:image:width" content="1200" />
                    <meta property="og:image:height" content="630" />
                    <meta property="og:image:alt" content={imageAlt} />
                </>
            )}
            <meta property="og:site_name" content="Alex Fischman" />
            <meta property="og:locale" content="en_US" />

            {/* Twitter Card */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={image} />
            {!ogImage && <meta name="twitter:image:alt" content={imageAlt} />}
            <meta name="twitter:creator" content="@afisch710" />
            <meta name="twitter:site" content="@afisch710" />

            {/* The share card's looping sky (played by Messages; other clients show the image) */}
            {!ogImage && SHARE_CARD_VIDEO && (
                <>
                    <meta property="og:video" content={video} />
                    <meta property="og:video:secure_url" content={video} />
                    <meta property="og:video:type" content="video/mp4" />
                    <meta property="og:video:width" content="1200" />
                    <meta property="og:video:height" content="630" />
                </>
            )}

            {/* Additional SEO Meta Tags */}
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta name="theme-color" content="#05081c" />
            <meta name="msapplication-TileColor" content="#05081c" />
            
            {/* Favicon */}
            <link rel="icon" href="/af.ico" />
            <link rel="apple-touch-icon" href="/af_large.png" />
            <link rel="manifest" href="/manifest.json" />
            
            {/* RSS Feed */}
            <link rel="alternate" type="application/rss+xml" title="Alex Fischman Blog" href="/rss.xml" />
        </Head>
    );
} 