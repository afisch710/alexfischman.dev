import React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Post } from "../../types/blog";
import MermaidDiagram from "./MermaidDiagram";
import PostChart from "./PostChart";
import ShareButton from "./ShareButton";
import { Now } from "../af/Entry";
import Stats from "../af/Stats";
import { calculateReadingTime, formatReadingTime } from "@/lib/readingTime";
import { fullDate } from "@/lib/site";

interface HastNode {
    type: string;
    tagName?: string;
    properties?: Record<string, unknown>;
    children?: HastNode[];
}

// The wrapper owns the look: drop inline styles that posts' raw HTML carries.
function rehypeStripStyle() {
    const walk = (node: HastNode) => {
        if (node.properties) delete node.properties.style;
        node.children?.forEach(walk);
    };
    return (tree: HastNode) => walk(tree);
}

const components: Components = {
    h1: ({ id, children }) => <h2 id={id}>{children}</h2>,
    h4: ({ id, children }) => <h3 id={id}>{children}</h3>,
    a: ({ href, title, children }) => {
        const external = !!href && /^https?:\/\//.test(href) && !href.startsWith("https://www.alexfischman.dev");
        return <a href={href} title={title} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
    },
    pre: ({ node, children, ...props }) => {
        const code = node?.children?.[0] as HastNode | undefined;
        const className = code?.properties?.className;
        const text = () => (code?.children ?? []).map((c) => ("value" in c ? String(c.value) : "")).join("").replace(/\n$/, "");
        if (Array.isArray(className) && className.includes("language-mermaid")) {
            return <MermaidDiagram chart={text()} />;
        }
        if (Array.isArray(className) && className.includes("language-chart")) {
            return <PostChart source={text()} />;
        }
        return <pre className="af-code" {...props}>{children}</pre>;
    },
};

export default function BlogPost({ post, isNew }: { post: Post; isNew: boolean }) {
    const readingTime = calculateReadingTime(post.body);

    return (
        <article className="af-article">
            <div className="af-entry-when">
                <time dateTime={post.date}>{fullDate(post.date)}</time>
                <span>{formatReadingTime(readingTime)}</span>
                {isNew && <Now>New</Now>}
                <ShareButton title={post.title} />
            </div>
            <div className="af-prose">
                <p className="af-lead">{post.description}</p>
                {post.stats && post.stats.length > 0 && <Stats stats={post.stats} />}
                <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw, rehypeStripStyle]}
                    components={components}
                >
                    {post.body}
                </ReactMarkdown>
            </div>
        </article>
    );
}
