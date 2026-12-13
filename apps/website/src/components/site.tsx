import { ButtonLink } from './glaze/ui/button';
import Image from 'next/image';
import Link from 'next/link';

export const REPO = 'https://github.com/chvndler/arie.js';

export const DOCS = REPO + '/tree/main/docs';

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
      <span>By Chandler Chappell</span>
      <ButtonLink variant="ghost" href="https://www.npmjs.com/package/arie-js">
        npm
      </ButtonLink>
    </footer>
  );
}
