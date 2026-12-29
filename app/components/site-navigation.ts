import { posts } from '../../lib/writing';

/** Writing joins the menu once the first piece is published. */
export const navigation = [
  { href: '/#projects', label: 'Projects' },
  ...(posts.length ? [{ href: '/writing/', label: 'Writing' }] : []),
  { href: '/publications/', label: 'Papers' },
  { href: '/notes/field-manual/', label: 'Field Manual' },
  { href: '/about/', label: 'About' },
];
