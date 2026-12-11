import { presetNav } from '@/presets/meta';

export const REPO = 'https://github.com/chvndler/arie.js';

export function Header() {
  return (
    <header className="site-header">
      <a href="#top" className="wordmark" aria-label="ARIE home">
        ARIE<sup>®</sup>
      </a>
      <nav aria-label="Presets" className="site-nav">
        {presetNav.map(p => (
          <a key={p.id} href={`#${p.id}`}>
            {p.title}
          </a>
        ))}
      </nav>
      <a className="button button--ghost" href={`${REPO}/tree/main/docs`}>
        Docs
      </a>
    </header>
  );
}

const MODEL = [
  {
    title: 'Inputs',
    body: 'Pointer Events (mouse, pen, touch, pressure), scroll, wheel and resize — one listener each, attached on first use.',
  },
  {
    title: 'One frame',
    body: 'A single requestAnimationFrame computes normalized, centered, polar and velocity values plus every tracked element.',
  },
  {
    title: 'Outputs',
    body: 'React state when you need it, transforms and --arie-* CSS variables when you don’t — zero renders per frame.',
  },
];

export function SignalModel() {
  return (
    <section className="model" aria-labelledby="model-title">
      <h2 id="model-title" className="section-title">
        The signal model
      </h2>
      <ol className="model__grid">
        {MODEL.map((m, i) => (
          <li key={m.title}>
            <span className="preset__index">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h3>{m.title}</h3>
            <p>{m.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <span className="wordmark">
        ARIE<sup>®</sup>
      </span>
      <p>MIT © Chandler Chappell</p>
      <nav aria-label="Links" className="site-nav">
        <a href={`${REPO}/tree/main/docs`}>Docs</a>
        <a href={`${REPO}/blob/main/docs/migration.md`}>Migrating from 1.x</a>
        <a href={REPO}>GitHub</a>
        <a href="https://www.npmjs.com/package/arie-js">npm</a>
      </nav>
    </footer>
  );
}
