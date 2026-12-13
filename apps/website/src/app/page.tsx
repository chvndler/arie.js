import { ButtonLink } from '@/components/glaze/ui/button';
import { DOCS, REPO } from '@/components/site';
import { LegacyPresetLink } from './legacy-preset-link';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.home}>
      <LegacyPresetLink />
      <h1 className="type-title">arie.js</h1>
      <p>Pointer and scroll motion for React.</p>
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
