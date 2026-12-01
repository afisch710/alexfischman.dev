import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Post } from "@/types/blog";
import { monthYear } from "@/lib/site";
import { Entry, Now } from "./Entry";
import Stats from "./Stats";

// The newest post as a lead entry: title, dek, and a figure and stats only when the post has them.
export default function Feature({ post }: { post: Post }) {
  const href = `/blog/${post.slug}/`;
  return (
    <Entry lead when={<><span>{monthYear(post.date)}</span><Now>New</Now></>}>
      <div className="af-entry-body">
        <div className="af-feature-head">
          <h2 className="af-title" data-af-morph={href}><Link className="af-feature-title" href={href}>{post.title}</Link></h2>
          <p className="af-body af-quiet">{post.description}</p>
        </div>
        {post.figure && (
          <figure className="af-chart">
            <Image src={post.figure.src} alt={post.figure.alt} width={0} height={0} sizes="100vw" style={{ display: "block", width: "100%", height: "auto" }} />
            {post.figure.caption && <figcaption>{post.figure.caption}</figcaption>}
          </figure>
        )}
        {post.stats && post.stats.length > 0 && <Stats stats={post.stats} />}
        <div className="af-actions"><Link className="af-more" href={href}>Read the post</Link></div>
      </div>
    </Entry>
  );
}
