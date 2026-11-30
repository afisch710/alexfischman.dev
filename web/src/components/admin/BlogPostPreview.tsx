import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { fullDate } from '@/lib/site';

const BlogPostPreview = ({ entry, widgetFor }: any) => {
  const data = entry.getIn(['data']).toJS();
  const body = widgetFor('body');

  return (
    <div className="af-root">
      <article className="af-article">
        <div className="af-entry-when">{fullDate(data.date || new Date().toISOString())}</div>
        <div className="af-prose">
          <h1 className="af-title">{data.title || 'Untitled'}</h1>
          {data.description && <p className="af-lead">{data.description}</p>}
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {body}
          </ReactMarkdown>
        </div>
      </article>
    </div>
  );
};

export default BlogPostPreview;
