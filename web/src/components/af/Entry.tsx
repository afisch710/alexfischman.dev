import React from "react";
import Link from "next/link";
import type { Post } from "@/types/blog";
import { monthYear } from "@/lib/site";

// One ruled entry in the column: a rail for when (or a word), a body for what.
export function Entry({
  when,
  lead = false,
  id,
  children,
}: {
  when: React.ReactNode;
  lead?: boolean;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <li id={id} className={lead ? "af-entry af-entry--lead" : "af-entry"}>
      <div className="af-entry-when">{when}</div>
      {children}
    </li>
  );
}

// The accent dot with its word: "Now" or "New".
export function Now({ children }: { children: string }) {
  return <span className="af-now">{children}</span>;
}

// A labelled entry: a word in the rail, the content in the body. `anchor` is an opt-in id on the heading itself, for a
// shareable link to the section (the page's scroll-padding lands it below the header).
export function Section({ label, id, anchor, children }: { label: string; id?: string; anchor?: string; children: React.ReactNode }) {
  return (
    <Entry lead id={id} when={<h2 id={anchor} className="af-entry-label">{label}</h2>}>
      <div className="af-entry-body">{children}</div>
    </Entry>
  );
}

// A post as an entry whose body is one link.
export function PostEntry({ post, isNew = false }: { post: Post; isNew?: boolean }) {
  return (
    <Entry when={<><span>{monthYear(post.date)}</span>{isNew && <Now>New</Now>}</>}>
      <Link className="af-entry-body" href={`/blog/${post.slug}/`}>
        <span className="af-entry-title" data-af-morph={`/blog/${post.slug}/`}>{post.title}</span>
        <span className="af-entry-dek">{post.description}</span>
      </Link>
    </Entry>
  );
}

export function Stream({ closing = true, children }: { closing?: boolean; children: React.ReactNode }) {
  return <ol className={closing ? "af-stream af-stream--closing" : "af-stream"}>{children}</ol>;
}
