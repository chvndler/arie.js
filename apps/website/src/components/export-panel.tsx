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
      <h2>{title}</h2>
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
        <div className="sample">
          {Object.entries(examples).map(([name, sample]) => (
            <TabsPanel key={name} value={name} render={<pre />}>
              <code>{sample}</code>
            </TabsPanel>
          ))}
          <Button
            className="copy"
            aria-label={status || 'Copy ' + title.toLowerCase()}
            aria-live="polite"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setFeedback({ code, message: 'Copied' });
              } catch {
                setFeedback({ code, message: 'Copy failed' });
              }
            }}
          >
            <span
              className="copy-label"
              data-feedback={Boolean(status)}
              aria-hidden
            >
              <span>Copy</span>
              <span>{status || 'Copied'}</span>
            </span>
          </Button>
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
        <a className="asset-link" href={asset} download>
          Download {asset.split('/').pop()} ↓
        </a>
      )}
    </>
  );
}
