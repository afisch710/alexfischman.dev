export interface PostStat {
  value: string;
  label: string;
  was?: string;
}

export interface PostFigure {
  src: string;
  alt: string;
  caption?: string;
}

export interface Post {
  title: string;
  date: string;
  description: string;
  slug: string;
  body: string;
  ogImage: string | null;
  tags: string[];
  draft: boolean;
  featured?: boolean;
  // A desktop list of the post's sections in the rail, following the reader.
  toc?: boolean;
  stats?: PostStat[];
  figure?: PostFigure | null;
}
