'use client';
import { Button } from '@ui-sdk/react/button';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { useEffect, useState } from 'react';

const commands = {
  npm: 'npm install arie-js',
  pnpm: 'pnpm add arie-js',
  yarn: 'yarn add arie-js',
  bun: 'bun add arie-js',
};

function Snippet({
  title,
  examples,
}: {
  title: string;
  examples: Record<string, string>;
}) {
  const [tab, setTab] = useState(Object.keys(examples)[0]);
  const code = examples[tab];
  const [feedback, setFeedback] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const status = feedback?.code === code ? feedback.message : '';
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 1500);
    return () => clearTimeout(timer);
  }, [feedback]);
  return (
    <section
      className="snippet"
      data-multiline={code.includes('\n')}
      aria-label={title}
    >
      <h2 className="type-heading-sm">{title}</h2>
      <Tabs
        value={tab}
        onValueChange={next => {
          if (next !== null) {
            setTab(next);
            setFeedback(null);
          }
        }}
      >
        <TabsList className="formats" aria-label={title + ' options'}>
          {Object.keys(examples).map(name => (
            <TabsTab key={name} value={name}>
              {name}
            </TabsTab>
          ))}
        </TabsList>
        <div className="sample code-surface">
          {Object.entries(examples).map(([name, sample]) => (
            <TabsPanel
              key={name}
              value={name}
              keepMounted
              render={<pre className="type-code-block" />}
            >
              {title === 'Install' && <span aria-hidden="true">$ </span>}
              <code>{sample}</code>
            </TabsPanel>
          ))}
          <Button
            className="glaze-button ghost small copy"
            aria-label={'Copy ' + title.toLowerCase()}

            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setFeedback({ code, message: 'Copied' });
              } catch {
                setFeedback({ code, message: 'Copy failed' });
              }
            }}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              {status === 'Copied' ? (
                <path d="m2 8 4 4 8-8" />
              ) : status ? (
                <path d="m4 4 8 8m0-8-8 8" />
              ) : (
                <>
                  <rect x="5" y="5" width="9" height="9" rx="2" />
                  <path d="M10 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1" />
                </>
              )}
            </svg>
            <span>Copy</span>
          </Button>
          <span role="status" className="copy-status">
            {status}
          </span>
        </div>
      </Tabs>
    </section>
  );
}

export function ExportPanel({
  jsx,
  css,
  asset,
}: {
  jsx: string;
  css: string;
  asset?: string;
}) {
  return (
    <>
      <Snippet title="Install" examples={commands} />
      <Snippet title="Usage" examples={{ React: jsx, CSS: css }} />
      {asset && (
        <a className="glaze-button flat asset-link" href={asset} download>
          Download {asset.split('/').pop()}
        </a>
      )}
    </>
  );
}
