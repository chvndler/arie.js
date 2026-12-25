'use client';
import { Card } from '@/components/glaze/ui/card';
import { AutoHeight } from './auto-height';
import { SyntaxCode } from '@/components/syntax-code';
import { CopyCodeButton } from './copy-code-button';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { useState } from 'react';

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
  return (
    <section className="snippet" aria-label={title}>
      <h2 className="type-heading-sm">{title}</h2>
      <Tabs
        value={tab}
        onValueChange={next => {
          if (next !== null) {
            setTab(next);
          }
        }}
      >
        <div className="snippet-actions">
          <TabsList className="formats" aria-label={title + ' options'}>
            {Object.keys(examples).map(name => (
              <TabsTab key={name} value={name}>
                {name}
              </TabsTab>
            ))}
          </TabsList>
          <CopyCodeButton
            key={tab}
            code={code}
            label={'Copy ' + title.toLowerCase()}
          />
        </div>
        <Card variant="code" className="sample">
          <AutoHeight>
            {Object.entries(examples).map(([name, sample]) => (
              <TabsPanel
                key={name}
                value={name}
                keepMounted
                render={<pre className="type-code-block" />}
              >
                {title === 'Install' && <span aria-hidden="true">$ </span>}
                <SyntaxCode
                  code={sample}
                  language={
                    title === 'Install'
                      ? 'shell'
                      : name === 'CSS'
                        ? 'css'
                        : 'javascript'
                  }
                />
              </TabsPanel>
            ))}
          </AutoHeight>
        </Card>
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
      <div>
        <Snippet title="Usage" examples={{ React: jsx, CSS: css }} />
        <AutoHeight>
          {asset && (
            <a className="glaze-button flat asset-link" href={asset} download>
              Download {asset.split('/').pop()}
            </a>
          )}
        </AutoHeight>
      </div>
    </>
  );
}
