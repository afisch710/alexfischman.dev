import fs from 'fs';
import path from 'path';
import { pageUrl } from '../src/lib/site';
import type { Post } from '../src/types/blog';
import type { Experience } from '../src/types/experience';

interface SitemapUrl {
  loc: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

function generateSitemap() {
  const today = new Date().toISOString().split('T')[0];

  // Static pages
  const staticPages: SitemapUrl[] = [
    {
      loc: pageUrl('/'),
      lastmod: today,
      changefreq: 'weekly',
      priority: 1.0
    },
    {
      loc: pageUrl('/about'),
      lastmod: today,
      changefreq: 'monthly',
      priority: 0.8
    },
    {
      loc: pageUrl('/blog'),
      lastmod: today,
      changefreq: 'weekly',
      priority: 0.9
    },
    {
      loc: pageUrl('/experience'),
      lastmod: today,
      changefreq: 'monthly',
      priority: 0.8
    }
  ];

  // Read blog posts from generated JSON data
  const postsDataPath = path.join(process.cwd(), 'src', 'data', 'posts.json');
  if (fs.existsSync(postsDataPath)) {
    const postsData: Post[] = JSON.parse(fs.readFileSync(postsDataPath, 'utf-8'));

    postsData.forEach((post) => {
      if (!post.draft) {
        const date = new Date(post.date).toISOString().split('T')[0];

        staticPages.push({
          loc: pageUrl(`/blog/${post.slug}`),
          lastmod: date,
          changefreq: 'yearly',
          priority: 0.7
        });
      }
    });
  }

  // Read experience pages from generated JSON data
  const experienceDataPath = path.join(process.cwd(), 'src', 'data', 'experience.json');
  if (fs.existsSync(experienceDataPath)) {
    const experienceData: Experience[] = JSON.parse(fs.readFileSync(experienceDataPath, 'utf-8'));

    experienceData.forEach((exp) => {
      staticPages.push({
        loc: pageUrl(`/experience/${exp.slug}`),
        lastmod: today,
        changefreq: 'monthly',
        priority: 0.6
      });
    });
  }

  // Generate XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map(page => `  <url>
    <loc>${page.loc}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  // Write to public directory
  const outputPath = path.join(process.cwd(), 'public', 'sitemap.xml');
  fs.writeFileSync(outputPath, xml);

  console.log(`✅ Sitemap generated with ${staticPages.length} URLs`);
}

generateSitemap();
