'use client';
import { Button } from '@ui-sdk/react/button';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

const TOKEN =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|`[^`]*`|"[^"\n]*")|\b(import|from|export|function|const|let|return|if|type|as|true|false|null|undefined)\b|(--[\w-]+)|(\b\d+(?:\.\d+)?\b)/g;

const KINDS = ['comment', 'string', 'keyword', 'var', 'number'] as const;

/** Tiny tokenizer for TSX/CSS snippets; good enough for exports, no dependencies. */
export function highlight(source: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of source.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) out.push(source.slice(last, index));
    const kind = KINDS[match.slice(1).findIndex(Boolean)];
    out.push(
      <span key={index} className={`tok-${kind}`}>
        {match[0]}
      </span>
    );
    last = index + match[0].length;
  }
  if (last < source.length) out.push(source.slice(last));
  return out;
}

export function useCopy(timeout = 1600): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(
    (text: string) => {
      const done = () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), timeout);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(done, () => fallbackCopy(text, done));
      } else {
        fallbackCopy(text, done);
      }
    },
    [timeout]
  );
  return [copied, copy];
}

function fallbackCopy(text: string, done: () => void) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand('copy');
    done();
  } finally {
    area.remove();
  }
}

export function CopyButton({
  text,
  label = 'Copy',
}: {
  text: string;
  label?: string;
}) {
  const [copied, copy] = useCopy();
  return (
    <Button
      type="button"
      className={copied ? 'copy is-copied' : 'copy'}
      onClick={() => copy(text)}
      aria-live="polite"
    >
      {copied ? 'Copied' : label}
    </Button>
  );
}
