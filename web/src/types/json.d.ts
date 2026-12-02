declare module '*.json' {
  const value: any;
  export default value;
}

// Specific declarations for our data files with relative paths
interface AboutRole {
  when: string;
  title: string;
  org: string;
  line?: string;
  work?: { title: string; line: string; href: string }[];
  more?: { label: string; href: string };
}

interface AboutData {
  title: string;
  description: string;
  headline: string;
  now: string;
  lead: string;
  bio: string;
  sections: { id: string; label: string; paragraphs: string[]; links?: { label: string; href: string }[] }[];
  roles: AboutRole[];
  contact: {
    email: string;
    linkedin: string;
    github: string;
    x: string;
  };
}

interface GithubProfileJson {
  totalContributions: number;
  monthlyContributions: Record<string, number>;
  contributionCalendar: {
    start: string;
    counts: number[];
  };
  commitContributions: number;
  issueContributions: number;
  prContributions: number;
  prReviewContributions: number;
  followersCount: number;
  followingCount: number;
  starredCount: number;
  reposContributedToCount: number;
  languageCount: Record<string, number>;
  workflows: {
    total: number;
    success: number;
    failure: number;
  };
}

declare module '../data/about.json' {
  const value: AboutData;
  export default value;
}

declare module '@/data/about.json' {
  const value: AboutData;
  export default value;
}

declare module '../data/posts.json' {
  const value: Array<{
    title: string;
    date: string;
    description: string;
    slug: string;
    body: string;
    ogImage: string | null;
    tags: string[];
    draft: boolean;
  }>;
  export default value;
}

declare module '../data/experience.json' {
  const value: Array<{
    slug: string;
    title: string;
    company: string;
    team: string;
    tags: string[];
    description: string;
    artifacts: Array<{
      url: string;
      title: string;
      description: string;
      image: string;
    }>;
    priority: number;
  }>;
  export default value;
}

declare module '../data/github-profile.json' {
  const value: GithubProfileJson;
  export default value;
}

// Also declare the modules with the @/ path alias for backward compatibility
declare module '@/data/posts.json' {
  const value: Array<{
    title: string;
    date: string;
    description: string;
    slug: string;
    body: string;
    ogImage: string | null;
    tags: string[];
    draft: boolean;
  }>;
  export default value;
}

declare module '@/data/experience.json' {
  const value: Array<{
    slug: string;
    title: string;
    company: string;
    team: string;
    tags: string[];
    description: string;
    artifacts: Array<{
      url: string;
      title: string;
      description: string;
      image: string;
    }>;
    priority: number;
  }>;
  export default value;
}

declare module '@/data/github-profile.json' {
  const value: GithubProfileJson;
  export default value;
} 