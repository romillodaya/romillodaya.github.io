import { Fragment, type ReactNode } from 'react';

const inlinePattern = /(\*\*.+?\*\*|\*.+?\*|`.+?`|\[.+?\]\(\S+?\))/;

function inline(text: string): ReactNode {
  return text.split(inlinePattern).map((part, index) => {
    const link = part.match(/^\[(.+?)\]\((\S+?)\)$/);
    if (link) return <a key={index} href={link[2]}>{link[1]}</a>;
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^\*.+\*$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
    if (/^`.+`$/.test(part)) return <code key={index}>{part.slice(1, -1)}</code>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

/** Covers what an essay needs: paragraphs, headings, quotations, lists, links and emphasis. */
export function Markdown({ text }: { text: string }) {
  return text.trim().split(/\n{2,}/).map((block, index) => {
    if (block.startsWith('## ')) return <h2 key={index}>{inline(block.slice(3))}</h2>;
    if (block.startsWith('> ')) return <blockquote key={index}>{inline(block.replace(/^> ?/gm, ''))}</blockquote>;
    if (block.startsWith('- ')) return <ul key={index}>{block.split(/\n(?=- )/).map((item) => <li key={item}>{inline(item.slice(2))}</li>)}</ul>;
    return <p key={index}>{inline(block)}</p>;
  });
}
