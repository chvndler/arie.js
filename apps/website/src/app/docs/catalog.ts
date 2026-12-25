import { components, type ComponentDoc } from './components';
import { guides, references, types, type Doc } from './reference';

export function anchor(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
const componentPages = Object.entries(components).map(([title, entry]) => {
  const component: ComponentDoc = entry;
  const imports = title === 'ArieProvider' ? 'ArieProvider, ArieDot' : title;
  const code = `'use client';

import { ${imports} } from 'arie-js';

export default function Example() {
  return (
    ${component.jsx}
  );
}`;
  const propsType = ![
    'Arie',
    'AriePosition',
    'ArieCursorPosition',
    'LiquidFilter',
  ].includes(title)
    ? title + 'Props'
    : undefined;
  return {
    slug: title.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(),
    title,
    group: 'Components',
    intro: component.summary,
    sections: [
      { title: 'Usage', body: component.note, code },
      {
        title: 'Props',
        body: propsType
          ? 'Import ' + propsType + ' from arie-js to type a wrapper.'
          : Object.keys(component.props).length
            ? ''
            : 'This component accepts no props.',
      },
    ],
    component,
    propsType,
  };
});
export const pages: (Doc & { component?: ComponentDoc; propsType?: string })[] =
  [
    ...guides,
    ...componentPages,
    ...references,
    {
      slug: 'types',
      group: 'Reference',
      title: 'TypeScript',
      intro:
        'Import types with import type from arie-js. Core types are also available from arie-js/core. Component prop types are listed on each component page.',
      sections: Object.entries(types).map(([title, body]) => ({ title, body })),
    },
  ];
export function url(slug: string) {
  return slug ? '/docs/' + slug : '/docs';
}
export const navigation = pages.map(
  ({ slug, title, group, sections, component, propsType }) => ({
    href: url(slug),
    title,
    group,
    sections: sections.map(({ title }) => ({ name: title, id: anchor(title) })),
    keywords: [
      ...(propsType ? [{ name: propsType, id: 'props' }] : []),
      ...Object.keys(component?.props ?? {}).map(name => ({
        name,
        id: 'prop-' + anchor(name),
      })),
    ],
  })
);
