import Image from 'next/image';
const REPO = 'https://github.com/chvndler/arie.js';

export function Header() {
  return (
    <header className="header">
      <div className="masthead">
        <h1>
          <Image
            src="/press-ink.svg"
            width={55}
            height={44}
            alt=""
            unoptimized
          />
          arie.js
        </h1>
        <nav aria-label="Resources">
          <a href={REPO + '/tree/main/docs'}>Docs</a>
          <a href={REPO}>GitHub ↗</a>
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
      <a href="https://www.npmjs.com/package/arie-js">npm ↗</a>
    </footer>
  );
}
