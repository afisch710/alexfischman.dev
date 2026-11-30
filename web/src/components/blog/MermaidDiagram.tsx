import React, { useEffect, useId, useRef } from 'react';

interface MermaidDiagramProps {
  chart: string;
}

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Renders a Mermaid diagram in the page's own colors, and again when the theme changes.
export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    let cancelled = false;
    let run = 0;
    const draw = async () => {
      const mine = ++run;
      const { default: mermaid } = await import('mermaid');
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        theme: 'base',
        fontFamily: token('--font-sans'),
        themeVariables: {
          darkMode: dark,
          background: token('--page'),
          primaryColor: token('--raised'),
          primaryTextColor: token('--ink'),
          primaryBorderColor: token('--border-strong'),
          lineColor: token('--muted'),
          textColor: token('--ink'),
          noteBkgColor: token('--page'),
          noteTextColor: token('--ink'),
          noteBorderColor: token('--border-strong'),
          actorBkg: token('--raised'),
          actorBorder: token('--border-strong'),
          actorTextColor: token('--ink'),
          signalColor: token('--ink'),
          signalTextColor: token('--ink'),
          labelBoxBkgColor: token('--raised'),
          labelTextColor: token('--ink'),
          sequenceNumberColor: token('--page'),
        },
      });
      try {
        const { svg } = await mermaid.render(`${id}-${mine}`, chart);
        if (!cancelled && mine === run && ref.current) ref.current.innerHTML = svg;
      } catch (error) {
        console.error('Mermaid rendering error:', error);
        if (!cancelled && ref.current) ref.current.textContent = chart;
      }
    };
    draw();
    const watch = new MutationObserver(draw);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      cancelled = true;
      watch.disconnect();
    };
  }, [chart, id]);

  return <div ref={ref} className="af-mermaid" role="img" aria-label="Diagram" />;
}
