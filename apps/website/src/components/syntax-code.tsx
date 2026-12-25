import { Fragment, memo } from 'react';
import { parse } from 'sugar-high/core';
import * as javascript from 'sugar-high/lang/javascript';
import * as css from 'sugar-high/lang/css';
import * as shell from 'sugar-high/lang/shell';

const languages = {
  javascript: {
    tokenize: (source: string) => javascript.tokenize(source, undefined),
  },
  css,
  shell: {
    ...shell,
    keywords: new Set([...shell.keywords, 'npm', 'pnpm', 'yarn', 'bun']),
  },
};

export const SyntaxCode = memo(function SyntaxCode({
  code,
  language = 'javascript',
}: {
  code: string;
  language?: keyof typeof languages;
}) {
  const { lines } = parse(code, languages[language]);
  return (
    <code className="syntax">
      {lines.map(({ tokens }, index) => (
        <Fragment key={index}>
          {index > 0 && '\n'}
          {tokens.map(({ type, value }, i) =>
            type === 'space' || type === 'identifier' ? (
              value
            ) : (
              <span key={i} data-token={type}>
                {value}
              </span>
            )
          )}
        </Fragment>
      ))}
    </code>
  );
});
