import React from 'react';

interface LinkPreviewProps {
    url: string;
    title?: string;
    description?: string;
}

// A link to outside work: its title and description from the page's own metadata, and its address.
export default function LinkPreview({ url, title, description }: LinkPreviewProps) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return (
        <a href={url} target="_blank" rel="noopener noreferrer">
            <span className="af-entry-title">{title || host}</span>
            {description && <span className="af-entry-dek">{description}</span>}
            <span className="af-entry-host">{host}</span>
        </a>
    );
}
