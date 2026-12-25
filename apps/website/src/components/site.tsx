import { ButtonLink } from './glaze/ui/button';
import Image from 'next/image';
import Link from 'next/link';

export const siteDescription =
  'Interactive type, image effects, and cursor trails for React. Rigs, scripts, and expressions for After Effects.';

export const REPO = 'https://github.com/chvndler/arie.js';

export const DOCS = '/docs';

export function Header() {
  return (
    <header className="header">
      <div className="masthead">
        <h1 className="type-title">
          <Link href="/">
            <Image
              src="/press-ink.svg"
              width={55}
              height={44}
              alt="arie.js"
              unoptimized
            />
          </Link>
        </h1>
        <nav aria-label="Resources">
          <ButtonLink variant="ghost" href={DOCS}>
            Docs
          </ButtonLink>
          <ButtonLink variant="ghost" href={REPO}>
            GitHub
          </ButtonLink>
        </nav>
      </div>
      <p>Pointer and scroll motion for React.</p>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <span>© {new Date().getFullYear()} arie.js</span>
      <nav aria-label="Footer">
        <ButtonLink
          variant="ghost"
          href="https://www.npmjs.com/package/arie-js"
        >
          npm
        </ButtonLink>
        <ButtonLink variant="ghost" href={REPO}>
          GitHub
        </ButtonLink>
        <ButtonLink variant="ghost" href="https://www.chvndler.ch/">
          chvndler.ch
        </ButtonLink>
      </nav>
    </footer>
  );
}
