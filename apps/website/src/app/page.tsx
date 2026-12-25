import { Card } from '@/components/glaze/ui/card';
import { SyntaxCode } from '@/components/syntax-code';
import { CopyCodeButton } from '@/components/copy-code-button';
import { ButtonLink } from '@/components/glaze/ui/button';
import { DOCS, REPO, siteDescription } from '@/components/site';
import { LegacyPresetLink } from './legacy-preset-link';
import styles from './page.module.css';

const installCommand = 'pnpm add arie-js';

export default function Home() {
  return (
    <main className={styles.home}>
      <LegacyPresetLink />
      <h1 className={styles.wordmark}>arie.js</h1>
      <p>{siteDescription}</p>
      <Card variant="code" className={styles.install}>
        <div className={styles.command}>
          <span aria-hidden="true">$</span>
          <SyntaxCode code={installCommand} language="shell" />
          <CopyCodeButton
            code={installCommand}
            label="Copy install command"
            iconOnly
          />
        </div>
      </Card>
      <nav aria-label="Resources">
        <ButtonLink variant="primary" href="/playground">
          Open playground
        </ButtonLink>
        <ButtonLink href={REPO}>GitHub</ButtonLink>
      </nav>
      <ButtonLink variant="ghost" href={DOCS}>
        Documentation
      </ButtonLink>
    </main>
  );
}
