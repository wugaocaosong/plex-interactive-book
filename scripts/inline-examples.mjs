import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Keep the textbook excerpt exact. For independent execution only, prepend
// prerequisite definitions from the same edition and show the observed values.
function preparePython(catalog) {
  const find = (id, block) => catalog[id]?.['blk-' + block]?.[0];
  const list = 'chapter_array_and_linkedlist/list';
  const links = 'chapter_array_and_linkedlist/linked_list';
  const tree = 'chapter_tree/binary_tree';
  const table = 'chapter_hashing/hash_map';
  const sample = (id, block, setup = '', observe = '') => {
    const entry = find(id, block);
    if (!entry || entry.language !== 'python') throw Error('Missing Python sample ' + block);
    entry.editor = [
      setup && '# 独立运行所需的准备代码\n' + setup + '\n\n# 书中示例',
      entry.code,
      observe && '\n# 查看结果\nprint(' + observe + ')',
    ].filter(Boolean).join('\n');
  };
  const node = find(links, 'fe62b5ad3ec730df').code;
  sample('chapter_data_structure/basic_data_types', '383031734cd052e1', node, 'numbers, decimals, characters, data[-1].val');
  sample('chapter_array_and_linkedlist/array', '605539aa310830ee', '', 'arr, nums, sep="\\n"');
  sample(links, '7218242c7b649eb9', node, 'n0.val, n0.next.val, n2.val, n3.val, n4.val, sep=" → "');
  const init = find(list, 'd981c065d0f2bf1b').code;
  sample(list, 'd981c065d0f2bf1b', '', 'nums1, nums');
  sample(list, '3196ac9f98fae8c4', init, 'num, nums');
  sample(list, 'f76965483bfa068b', init, 'nums');
  sample(list, 'af998344abcf20db', init, 'count');
  sample(list, '8e4662564e5af419', init, 'nums');
  sample(list, 'e982cd03daf30aee', init + '\n' + find(list, '8e4662564e5af419').code, 'nums');
  sample('chapter_stack_and_queue/stack', '33e10765464ae4a8', '', 'pop, stack');
  sample('chapter_stack_and_queue/queue', '8bbabc1394c032e6', '', 'pop, list(que)');
  sample('chapter_stack_and_queue/deque', '67a84994871c9ddf', '', 'pop_front, pop_rear, list(deq)');
  sample(table, 'c910640c8b5b9be1', '', 'name, hmap');
  sample(table, '2740546b3faab3c0', find(table, 'c910640c8b5b9be1').code);
  sample('chapter_hashing/hash_algorithm', '54f69c2f27b5c1c2', node, 'hash_num, hash_bol, hash_dec, hash_str, hash_tup, hash_obj');
  const treeNode = find(tree, '1317425c86e62c97').code;
  sample(tree, '4de3bafc401ca109', treeNode, 'n1.val, n1.left.val, n1.right.val');
  sample(tree, 'f3393eef6758e88d', treeNode + '\n' + find(tree, '4de3bafc401ca109').code, 'n1.left.val');
  sample('chapter_tree/array_representation_of_tree', 'd4314f72cc605df1', '', 'tree');
  sample('chapter_heap/heap', '8925fd63903e74e4', 'import heapq', 'peek, min_heap');
  // The backtracking framework uses abstract types and callbacks, not a specific problem.
  find('chapter_backtracking/backtracking_algorithm', 'e645246ba09a4e46').framework = true;
}

// Markdown renders some comments inside language tabs as headings. Read the pinned
// fences before that conversion. Key by stable book blocks, never by page number.
export async function inlineExamples(root) {
  const book = resolve(root, 'web/public/book');
  const read = async path => JSON.parse(await readFile(resolve(book, path), 'utf8'));
  const result = {};
  for (const section of (await read('manifest.json')).pages) {
    if (!section.sourcePath) continue;
    const page = await read('pages/' + section.id + '.json');
    const blocks = [...page.html.matchAll(/<div class="source-tabs" data-block="([^"]+)">([\s\S]*?)<\/div>/g)];
    if (!blocks.length) continue;
    const source = (await readFile(resolve(root, 'content/upstream/hello-algo/docs', section.sourcePath), 'utf8')).replaceAll('\r\n', '\n');
    const fences = [...source.matchAll(/^=== "([^"]+)"[ \t]*\n(?:[ \t]*\n)*    ```(\S+)(?:[ \t]+title="([^"]*)")?[ \t]*\n([\s\S]*?)^    ```[ \t]*$/gm)];
    let cursor = 0;
    for (const [, block, markup] of blocks) {
      const labels = [...markup.matchAll(/<h4>([^<]+)<\/h4>/g)].map(m => m[1]);
      if (labels[0] !== 'Python') throw Error('Missing Python tab in ' + section.id);
      const examples = labels.map(label => {
        const match = fences[cursor++];
        if (!match || label !== match[1]) throw Error('Invalid ' + label + ' tab in ' + section.id);
        const [, , language, title, raw] = match;
        return { language, title, code: raw.replace(/^    /gm, '').trimEnd(), line: source.slice(0, match.index).split('\n').length };
      });
      (result[section.id] ??= {})[block] = examples;
    }
    if (cursor !== fences.length) throw Error('Unmapped code sample in ' + section.id);
  }
  preparePython(result);
  return result;
}
