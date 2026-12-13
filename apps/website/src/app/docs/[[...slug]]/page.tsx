import { pageMetadata } from '../../metadata';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SyntaxCode } from '@/components/syntax-code';
import { CopyCodeButton } from '@/components/copy-code-button';
import { anchor, navigation, pages, url } from '../catalog';
import { Sidebar } from '../sidebar';
import styles from '../docs.module.css';

type Props = { params: Promise<{ slug?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return pages.map(({ slug }) => ({ slug: slug ? [slug] : [] }));
}
async function readPage({ params }: Props) {
  const { slug = [] } = await params;
  const page = pages.find(p => p.slug === slug.join('/'));
  if (!page) notFound();
  return page;
}
export async function generateMetadata(props: Props) {
  const page = await readPage(props);
  return pageMetadata(
    url(page.slug),
    page.title + ' · arie.js docs',
    page.intro
  );
}
export default async function Documentation(props: Props) {
  const page = await readPage(props);
  const { component } = page;
  const index = pages.indexOf(page);
  const previous = pages[index - 1],
    next = pages[index + 1];
  return (
    <div className={styles.layout}>
      <Sidebar items={navigation} current={url(page.slug)} />
      <main className={styles.article}>
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
        {!page.slug && (
          <p>
            Try the effects in the <Link href="/playground">playground</Link> or{' '}
            <Link href="/docs/installation">install arie-js</Link> to use them
            in your own project.
          </p>
        )}
        {component?.preset && (
          <p>
            <Link href={'/playground#' + component.preset}>
              Open in playground
            </Link>
          </p>
        )}
        {page.sections.map(({ title, body, code }) => (
          <section key={title} id={anchor(title)}>
            <h2>
              <a href={'#' + anchor(title)}>{title}</a>
            </h2>
            {body && <p>{body}</p>}
            {code && (
              <div className={styles.snippet}>
                <pre>
                  <SyntaxCode
                    code={code}
                    language={code.startsWith('pnpm') ? 'shell' : 'javascript'}
                  />
                </pre>
                <CopyCodeButton
                  code={code}
                  label={'Copy ' + title + ' example'}
                  iconOnly
                />
              </div>
            )}
            {title === 'Props' && component && (
              <dl>
                {Object.entries(component.props).map(
                  ([name, [type, fallback, description]]) => (
                    <div key={name} id={'prop-' + anchor(name)}>
                      <dt>
                        <a href={'#prop-' + anchor(name)}>{name}</a>{' '}
                        <code>{type}</code>
                      </dt>
                      <dd>
                        {description}{' '}
                        {fallback !== '—' && (
                          <span>
                            {fallback.startsWith('required') ||
                            fallback.startsWith('instead') ||
                            fallback.startsWith('one source')
                              ? fallback
                              : 'Default ' + fallback}
                          </span>
                        )}
                      </dd>
                    </div>
                  )
                )}
              </dl>
            )}
          </section>
        ))}
        <nav aria-label="Adjacent pages">
          {previous && (
            <Link href={url(previous.slug)}>← {previous.title}</Link>
          )}
          {next && <Link href={url(next.slug)}>{next.title} →</Link>}
        </nav>
      </main>
    </div>
  );
}
