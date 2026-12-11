'use client';

import { useEffect, useState } from 'react';

type Tab = 'jsx' | 'css';

export function ExportPanel({ jsx, css }: { jsx: string; css: string }) {
  const [tab, setTab] = useState<Tab>('jsx');
  const [copied, setCopied] = useState(false);
  const code = tab === 'jsx' ? jsx : css;

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="export">
      <div className="export__bar">
        <div className="segmented" role="tablist" aria-label="Export format">
          {(['jsx', 'css'] as const).map(t => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
            >
              {t === 'jsx' ? 'JSX' : 'CSS vars'}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="copy"
          onClick={copy}
          aria-live="polite"
        >
          {copied ? 'Copied' : `Copy ${tab === 'jsx' ? 'JSX' : 'CSS'}`}
        </button>
      </div>
      <pre className="export__code" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
