import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, sep } from 'node:path';
import { JSDOM } from 'jsdom';

// Resolve links under a project prefix, just as on GitHub Pages.
const root = new URL('https://example.org/project/');
const references = [
  ['a[href], a[download], link[rel~="stylesheet"], link[rel~="alternate"]', 'href'],
  ['script[src], img[src]', 'src'],
  ['img[data-dark]', 'data-dark'],
];

function localPath(url) {
  const path = decodeURIComponent(url.pathname.slice(root.pathname.length));
  return path === '' || path.endsWith('/') ? path + 'index.html' : path;
}

export function checkPages(siteDir, aliases) {
  const files = readdirSync(join(siteDir, 'docs'), { recursive: true })
    .filter(name => name.endsWith('.html')).map(name => 'docs/' + name.replaceAll(sep, '/')).sort();
  const pages = new Map(['index.html', ...files].map(file => {
    const html = readFileSync(join(siteDir, file), 'utf8');
    return [file, new JSDOM(html, { url: new URL(file, root).href }).window.document];
  }));

  for (const file of files) {
    const page = pages.get(file);
    const ids = new Set();
    for (const { id } of page.querySelectorAll('[id]')) {
      assert(!ids.has(id), `${file}: duplicate id #${id}`);
      ids.add(id);
    }
    for (const [selector, attribute] of references) {
      for (const el of page.querySelectorAll(selector)) {
        const raw = el.getAttribute(attribute)?.trim();
        if (!raw && el.closest('dialog')) continue;
        const context = `${file}: ${attribute}="${raw}"`;
        assert(raw, context);
        if (/^(?:https?:)?\/\/|^(?:mailto|tel):/i.test(raw)) continue;
        const url = new URL(raw, page.URL);
        assert(!raw.startsWith('/') && url.href.startsWith(root.href), context);
        const target = localPath(url);
        assert(statSync(join(siteDir, target), { throwIfNoEntry: false })?.isFile(), context);
        if (url.hash) assert(pages.get(target)?.getElementById(decodeURIComponent(url.hash.slice(1))), context);
        if (el.localName === 'a') assert.equal(el.hasAttribute('download'), target.endsWith('.zip'), context);
      }
    }
    for (const img of page.querySelectorAll('.zoom img, article img[data-dark]')) {
      const src = img.getAttribute('src');
      const locale = file.startsWith('docs/en/') ? 'en-US' : 'zh-CN';
      const dark = img.dataset.dark;
      assert(dark?.endsWith(`-${locale}-dark.png`), `${file}: invalid dark image ${dark}`);
      const light = basename(dark).replace(/-dark\.png$/, '-light.png');
      assert.equal(basename(src), aliases.get(light) ?? light, `${file}: invalid light image for ${dark}`);
    }
  }

  function chapters(prefix) {
    const index = pages.get(prefix + 'index.html');
    assert(index, `Missing ${prefix}index.html`);
    const articles = files.filter(file => file.startsWith(prefix) && !file.slice(prefix.length).includes('/')
      && file !== prefix + 'index.html');
    const hrefs = (page, selector) => Array.from(page.querySelectorAll(selector), a => a.getAttribute('href'));
    const links = hrefs(index, '.guide h3 a');
    const resolveLink = href => localPath(new URL(href, index.URL));
    assert.deepEqual(links.map(resolveLink).sort(), articles, `${prefix}index.html: chapter links`);
    const navigation = ['./', ...links];
    for (const href of navigation) {
      const file = resolveLink(href);
      const page = pages.get(file);
      assert.deepEqual(hrefs(page, '.chapters nav a'), navigation, `${file}: chapter navigation order`);
      assert.deepEqual(hrefs(page, '.chapters a[aria-current="page"]'), [href], `${file}: current chapter`);
    }
    const entries = JSON.parse(readFileSync(join(siteDir, prefix, 'search.json'), 'utf8'));
    const indexed = new Set();
    for (const entry of entries) {
      const url = new URL(entry.href, index.URL);
      const file = localPath(url);
      assert(entry.title && articles.includes(file), `Invalid search result: ${entry.href}`);
      if (url.hash) assert(pages.get(file).getElementById(url.hash.slice(1)), entry.href);
      indexed.add(file);
    }
    assert.deepEqual([...indexed].sort(), articles, `${prefix}search.json: missing chapters`);
    return articles.map(file => {
      const page = pages.get(file);
      const article = page.querySelector('article');
      assert(article, `${file}: missing article`);
      const headings = Array.from(article.querySelectorAll('h2, h3, h4'), h => [h.tagName, h.id]);
      const outline = hrefs(page, '.outline nav a[href^="#"]');
      assert.deepEqual(outline, headings.map(([, id]) => '#' + id), `${file}: outline order`);
      if (!headings.length) assert(!page.querySelector('.outline'), `${file}: empty outline`);
      const images = Array.from(article.querySelectorAll('img[data-dark]'), img =>
        basename(img.dataset.dark).replace(/-(?:zh-CN|en-US)-dark\.png$/, ''));
      return [file.slice(prefix.length), headings, images];
    });
  }
  assert.deepEqual(chapters('docs/'), chapters('docs/en/'), 'Translated chapters, heading IDs and images must match');
}
