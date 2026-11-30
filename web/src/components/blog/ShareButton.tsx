import React, { useState } from "react";

export default function ShareButton({ title }: { title: string }) {
    const [copied, setCopied] = useState(false);

    const share = async () => {
        const url = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({ title, url });
            } catch {
                // dismissed
            }
            return;
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button type="button" className="af-share" onClick={share} aria-live="polite">
            {copied ? "Link copied" : "Share"}
        </button>
    );
}
