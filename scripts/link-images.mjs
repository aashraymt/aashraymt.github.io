// Rehype plugin: every screenshot in a page links to its full-size file,
// because wide terminal captures are hard to read at column width.
export function linkImages() {
  const walk = (node) => {
    if (node.tagName === 'a' || !node.children) return;
    node.children = node.children.map((child) => {
      const src = child.tagName === 'img' ? child.properties?.src : undefined;
      if (typeof src === 'string' && src.startsWith('/images/')) {
        return { type: 'element', tagName: 'a', properties: { href: src, className: ['shot'] }, children: [child] };
      }
      walk(child);
      return child;
    });
  };
  return (tree) => walk(tree);
}
