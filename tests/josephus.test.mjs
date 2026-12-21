import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));

test('Josephus pages follow 4.3 and retain searchable, bookmarkable blocks after import', () => {
  const prefix = 'chapter_array_and_linkedlist/';
  const { pages } = json('web/public/book/manifest.json');
  const search = json('web/public/book/search.json');
  const registry = json('content/block-registry.json');
  const first = pages.findIndex(p => p.id === prefix + 'list');
  assert.deepEqual(pages.slice(first, first + 4).map(p => p.id),
    ['list', 'josephus', 'josephus-code', 'ram_and_cache'].map(slug => prefix + slug));

  for (const [slug, action, blocks] of [
    ['josephus', 'josephus-lab', ['title', 'intro', 'diagram', 'question', 'cta']],
    ['josephus-code', 'josephus-code', ['title', 'intro', 'example', 'hint', 'cta']],
  ]) {
    const id = prefix + slug;
    const page = json(`web/public/book/pages/${id}.json`);
    assert.equal(page.route, '/read/' + id);
    assert.ok(read('web/read/' + id + '.md').includes('bookId: ' + id));
    assert.ok(page.html.includes(`data-action="${action}"`));
    assert.deepEqual(page.animations, []);
    assert.equal(page.contentVersion, createHash('sha256').update(page.html).digest('hex').slice(0, 16));
    const anchors = blocks.map(block => slug + '-' + block);
    assert.deepEqual(registry[id].blocks.map(b => b.id), anchors);
    assert.deepEqual(search.find(p => p.id === id).blocks.map(b => b.blockId), anchors);
    for (const anchor of anchors) {
      assert.ok(page.html.includes(`data-block="${anchor}"`));
      assert.equal(page.blockAliases[anchor], anchor);
    }
  }
});
