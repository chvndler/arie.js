'use client';
import { Button } from '@ui-sdk/react/button';
import { Input } from '@ui-sdk/react/input';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { navigation } from './catalog';
import styles from './docs.module.css';

export function Sidebar({
  items,
  current,
}: {
  items: typeof navigation;
  current: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => search.current?.select());
      }
      if (event.key === 'Escape') {
        setQuery('');
        setOpen(false);
        if (menu.current?.offsetWidth) menu.current.focus();
        else search.current?.blur();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    const nav = list.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && active && active.offsetTop > nav.clientHeight - 80)
      nav.scrollTop = active.offsetTop - 40;
  }, [current, open]);
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[\s-]/g, '');
  const term = normalize(query);
  const matches = (value: string) => normalize(value).includes(term);
  const results = items.filter(
    item =>
      matches(item.title) ||
      [...item.sections, ...item.keywords].some(({ name }) => matches(name))
  );
  function close() {
    setQuery('');
    setOpen(false);
  }
  return (
    <aside className={styles.sidebar}>
      <div className={styles.top}>
        <Link href="/" aria-label="arie.js home">
          <Image
            src="/arie-tile.svg"
            width={48}
            height={48}
            alt=""
            unoptimized
          />
        </Link>
        <Button
          className="glaze-button ghost"
          type="button"
          ref={menu}
          aria-expanded={open}
          aria-controls="contents"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Contents'}
        </Button>
      </div>
      <div id="contents" className={styles.panel} data-open={open}>
        <label className={styles.search}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
          <Input
            type="search"
            ref={search}
            aria-label="Search documentation"
            placeholder="Search"
            value={query}
            onValueChange={value => {
              setQuery(value);
              if (list.current) list.current.scrollTop = 0;
            }}
            onKeyDown={e => {
              if (e.key === 'Enter')
                list.current?.querySelector<HTMLAnchorElement>('a')?.click();
            }}
          />
          {!query && <kbd>⌘K</kbd>}
        </label>
        <nav ref={list} aria-label="Documentation">
          {!results.length && <p role="status">No matching pages</p>}
          {results.map(({ href, title, group, sections, keywords }, i) => {
            const selected = current === href;
            const sub = term
              ? [...sections, ...keywords].filter(({ name }) => matches(name))
              : selected
                ? sections
                : [];
            return (
              <div key={href}>
                {group && group !== results[i - 1]?.group && <p>{group}</p>}
                <Link
                  href={
                    term && !matches(title) && sub.length
                      ? href + '#' + sub[0].id
                      : href
                  }
                  aria-current={selected ? 'page' : undefined}
                  onClick={close}
                >
                  {title}
                </Link>
                {sub.length > 0 && (
                  <div className={styles.branch}>
                    {sub.map(({ name, id }) => (
                      <Link key={name} href={href + '#' + id} onClick={close}>
                        {name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <Link href="/playground">Playground</Link>
      </div>
    </aside>
  );
}
