import React from "react";
import Link from "next/link";
import type { Post } from "@/types/blog";

// The featured post as a small chip above Home's headline: the "New" dot and word while the post is fresh (decided at
// build, see pages/index.tsx), then its title and an arrow. A long title ends in an ellipsis on one line.
export default function Spotlight({ post, fresh }: { post: Post; fresh: boolean }) {
  return (
    <Link className="af-chip" href={`/blog/${post.slug}/`} aria-label={`${fresh ? "New post" : "Post"}: ${post.title}`}>
      {fresh && <span className="af-now" aria-hidden="true">New</span>}
      {fresh && <span className="af-chip-sep" aria-hidden="true">·</span>}
      <span className="af-chip-title">{post.title}</span>
    </Link>
  );
}
