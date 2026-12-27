import { continueBlock } from './continue-block.ts'
import { isTopicStart, readingGroup } from "./reading-groups.ts";
import type { PaperKind } from "./paper/leaves";

export interface Leaf {
  html: string;
  blockId: string;
  offset: number;
  spreadStart?: boolean;
  paper?: PaperKind;
}

/** Clone a text range with its inline markup intact. Offsets address source text, not page numbers. */
function textSlice(element: HTMLElement, start: number, end: number) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let next: Node | null;
  while ((next = walker.nextNode())) nodes.push(next as Text);
  const range = document.createRange();
  let position = 0;
  let begun = false;
  for (const node of nodes) {
    const length = node.length;
    if (!begun && start <= position + length) {
      range.setStart(node, Math.max(0, start - position));
      begun = true;
    }
    if (begun && end <= position + length) {
      range.setEnd(node, Math.max(0, end - position));
      break;
    }
    position += length;
  }
  const clone = element.cloneNode(false) as HTMLElement;
  clone.append(range.cloneContents());
  return clone;
}

export function paginate(
  source: HTMLElement,
  measure: HTMLElement,
  maxHeight: number,
  facing = false,
): Leaf[] {
  const leaves: Leaf[] = [];
  const chapter = measure.dataset.section?.startsWith("chapter_");
  let blockId = "b0";
  let offset = 0;
  const flush = () => {
    if (!measure.childNodes.length) return;
    const first = measure.firstElementChild as HTMLElement;
    // Spend a small amount of spare space on the transition from text to
    // illustration/code. Measure the resulting margin collapse before keeping it.
    if (chapter && measure.childElementCount > 1) {
      const subject = measure.querySelector<HTMLElement>(
        ":scope > p + :is(figure, .code-example, .activity-invitation)",
      );
      if (subject) {
        const extra = Math.min(24, Math.floor((maxHeight - measure.scrollHeight) / 3));
        if (extra >= 5) {
          const margin = subject.style.marginTop;
          subject.style.marginTop = (parseFloat(getComputedStyle(subject).marginTop) + extra) + "px";
          if (!fits()) subject.style.marginTop = margin;
        }
      }
    }
    // Promote a lone marginal experiment into an interactive full leaf.
    // Validate in the measuring column so enlarged fonts keep their space.
    if (first?.matches('.ink-leaf') && measure.childElementCount === 1 && measure.scrollHeight < maxHeight * .78) {
      first.classList.add('ink-full')
      first.style.setProperty('--ink-space',Math.floor(maxHeight)+'px')
      if (!fits()) first.classList.remove('ink-full')
    }
    leaves.push({ html: measure.innerHTML, blockId, offset, spreadStart: first.dataset.spreadStart === "true" });
    measure.replaceChildren();
  };
  const begin = (element: HTMLElement) => {
    if (!measure.childNodes.length) {
      blockId = element.dataset.block || "b0";
      offset = Number(element.dataset.start || 0);
    }
  };
  const fits = () => measure.scrollHeight <= maxHeight + 1 && measure.scrollWidth <= measure.clientWidth + 1;
  // A compact preview keeps the original full source available for selection,
  // search and the code panel. Only the paper preview has a height limit.
  const fitExample = (element: HTMLElement) => {
    if (!element.matches('.code-example')) return false;
    const pre = element.querySelector<HTMLElement>("pre");
    if (!pre) return false;
    if (fits()) return true;
    element.dataset.preview = '打开上方示例可查看完整代码';
    const line = parseFloat(getComputedStyle(pre.querySelector("code") || pre).lineHeight) || 21;
    const available = pre.getBoundingClientRect().height + maxHeight - measure.scrollHeight;
    const style = getComputedStyle(pre);
    // Padding below a clipped line would expose a sliver of the next row.
    const inset = parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const lines = Math.floor((available - inset) / line);
    if (lines >= 2) {
      const previous = pre.style.cssText;
      pre.style.paddingBottom = "0";
      pre.style.maxHeight = Math.floor(lines * line + (style.boxSizing === "border-box" ? inset : 0)) + "px";
      pre.style.overflow = "hidden";
      if (fits()) return true;
      pre.style.cssText = previous;
    }
    delete element.dataset.preview;
    return false;
  };
  // Measure the actual caption, controls and margins in the page, not off-DOM.
  const fitFigure = (element: HTMLElement, allowPartial: boolean) => {
    const plate = element.matches('.atlas-plate')
    if (!plate && element.tagName !== 'FIGURE') return false;
    const image = element.querySelector<HTMLImageElement>("img");
    if (!image || image.getBoundingClientRect().height <= 0) return false;
    const natural = image.getBoundingClientRect().height;
    const old = image.style.maxHeight;
    const target = Math.floor(natural - (measure.scrollHeight - maxHeight) - 2);
    if (target < (plate ? Math.max(58, natural * .58) : allowPartial ? Math.max(128, natural * .78) : 92)) return false;
    image.style.maxHeight = target + 'px';
    if (fits()) return true;
    image.style.maxHeight = old;
    return false;
  };
  const isHeading = (node: Element | null) => !!node?.matches("h1,h2,h3,h4,h5,h6,.reader-note-label,.atlas-table-label");
  // An authored pair must start on the left. Rebalance at a complete
  // reading-unit boundary, retaining original anchors and list offsets.
  const alignSpread = () => {
    if (!facing || leaves.length % 2 === 0) return;
    let best: { at: number; score: number; left: Leaf; right: Leaf } | undefined;
    let prose: typeof best;
    for (let at = leaves.length - 1; at >= 0; at--) {
      const leaf = leaves[at];
      if (leaf.spreadStart) break;
      measure.innerHTML = leaf.html;
      const blocks = [...measure.children] as HTMLElement[];
      if (blocks.some(b => b.matches(".ai-sheet,.bs-sheet,.atlas-plate,.atlas-chain"))) break;
      // On very short displays each group may already occupy a whole page.
      // Split a long, ordinary paragraph at its nearest natural pause only
      // as a last resort, keeping math, links, highlights and actions intact.
      const paragraph = blocks[blocks.length - 1];
      if (!best && paragraph?.tagName === "P" && paragraph.dataset.block &&
          !paragraph.querySelector("img,pre,.katex,button,mark,[data-text-ignore]")) {
        const text = paragraph.textContent || "";
        let split = 0;
        const minRun = Math.max(12, Math.floor(text.length / 4));
        for (let i = minRun - 1; i < text.length - minRun; i++) {
          if (!/[。？！；，]/.test(text[i])) continue;
          if (!split || Math.abs(i + 1 - text.length / 2) < Math.abs(split - text.length / 2)) split = i + 1;
        }
        if (!split && text.length >= 36) {
          // A single clause may wrap across short pages in large type.
          // Only break between ideographs, never inside a word or inline code.
          for (let i = minRun; i < text.length - minRun; i++) {
            if (!/^[\u3400-\u9fff]{2}$/.test(text.slice(i - 1, i + 1))) continue;
            if (!split || Math.abs(i - text.length / 2) < Math.abs(split - text.length / 2)) split = i;
          }
        }
        if (split) {
          const front = textSlice(paragraph, 0, split);
          const back = textSlice(paragraph, split, text.length);
          const offset = Number(paragraph.dataset.start || 0) + split;
          back.dataset.start = String(offset);
          measure.replaceChildren(...blocks.slice(0, -1), front);
          const left = { ...leaf, html: measure.innerHTML };
          const height = fits() ? measure.scrollHeight : 0;
          measure.replaceChildren(back);
          const score = Math.min(height, measure.scrollHeight);
          if (score && fits() && (!prose || score > prose.score)) {
            const right = { html: measure.innerHTML, blockId: paragraph.dataset.block, offset };
            prose = { at, score, left, right };
          }
        }
      }
      for (let cut = readingGroup(blocks, 0).count; cut < blocks.length; cut += readingGroup(blocks, cut).count) {
        if (isHeading(blocks[cut - 1]) || blocks[cut].matches(".tutor-trace,figcaption,.figure-caption,.code-output")) continue;
        measure.replaceChildren(...blocks.slice(0, cut));
        if (!fits()) continue;
        const left = { ...leaf, html: measure.innerHTML };
        const height = measure.scrollHeight;
        measure.replaceChildren(...blocks.slice(cut));
        if (!fits()) continue;
        const first = blocks[cut];
        const score = Math.min(height, measure.scrollHeight) + (isHeading(first) ? 40 : 0);
        if (!best || best.score < score) {
          const right = { html: measure.innerHTML, blockId: first.dataset.block || "b0", offset: Number(first.dataset.start || 0) };
          best = { at, score, left, right };
        }
      }
      if (best && leaves.length - at >= 6) break;
    }
    measure.replaceChildren();
    best ??= prose;
    if (best) {
      for (const part of [best.left,best.right]) {
        measure.innerHTML=part.html
        // Aligning a following two-page lesson can separate the heading and
        // practice. Spend free space on the illustration, never split a control.
        const card=measure.querySelector<HTMLElement>(':scope > .ink-leaf:not(.ink-full)')
        if (card && measure.scrollHeight<maxHeight*.8) {
          const spare=maxHeight-measure.scrollHeight
          const art=card.querySelector<HTMLElement>('button>i')
          if (art) {
            art.style.height=Math.floor(Math.min(spare+art.clientHeight-25,maxHeight*.53))+'px'
            card.classList.add('ink-portrait')
            if(fits())part.html=measure.innerHTML
          }
        }
      }
      measure.replaceChildren()
      leaves.splice(best.at, 1, best.left, best.right)
    }
  };
  // Try the group as-is first, then on fresh paper. A group too large even
  // for a full page falls through to the per-block and text range rules.
  const placeTogether = (group: HTMLElement[]) => {
    const before = [...measure.children];
    const figure = group.find(node => node.matches("figure,.atlas-plate"));
    const example = group.find(node => node.matches(".code-example"));
    begin(group[0]);
    measure.append(...group);
    if (fits() || (figure && before.length && fitFigure(figure, true))) return true;
    measure.replaceChildren(...group);
    const full = fits() || (figure && fitFigure(figure, false)) ||
      (example && group.some(n => n.matches(".tutor-trace,.code-output,.code-result,output")) && fitExample(example));
    measure.replaceChildren(...before);
    if (!full) return false;
    flush();
    begin(group[0]);
    measure.append(...group);
    return true;
  };
  // Do not strand an action on a blank page. Move its prompt (and the
  // illustration immediately before it if there is space) together with it.
  const keepPrompt = (action: HTMLElement) => {
    const prompt = measure.lastElementChild as HTMLElement | null;
    if (!prompt || !action.matches('.activity-invitation,.tutor-trace,.atlas-plate,.atlas-chain') ||
        !prompt.matches('p,.code-example,pre,.monty-rules-copy')) return false;
    const group = [prompt];
    const image = prompt.previousElementSibling as HTMLElement | null;
    if (image?.matches('.josephus-book-diagram,.monty-door-preview')) group.unshift(image);
    const split = (first: HTMLElement) => {
      while (first.previousElementSibling && isHeading(first.previousElementSibling))
        first = first.previousElementSibling as HTMLElement;
      if (!first.previousElementSibling) {
        if (!prompt.matches('.code-example')) return false;
        measure.append(action);
        if (fitExample(prompt)) return true;
        action.remove();
        return false;
      }
      const followers: HTMLElement[] = [];
      for (let n: HTMLElement | null = first; n; n = n.nextElementSibling as HTMLElement | null)
        followers.push(n);
      const previous = [...measure.children] as HTMLElement[];
      measure.replaceChildren(...followers, action);
      const canFit = fits() || (action.matches('.tutor-trace') && fitExample(prompt));
      measure.replaceChildren(...previous);
      if (!canFit) return false;
      for (const item of followers) item.remove();
      flush();
      begin(first);
      measure.append(...followers, action);
      return true;
    };
    return split(group[0]) || (group.length > 1 && split(prompt));
  };
  const queue = [...source.children].map(
    (node) => node.cloneNode(true) as HTMLElement,
  );
  for (let index = 0; index < queue.length; index++) {
    const element = queue[index];
    // KaTeX treats a comma-separated sequence as one unbreakable box.
    // Keep each permutation intact and leave the original MathML untouched.
    if (element.dataset.block === 'blk-95bcd5a1fa55e1a8') {
      for (const base of element.querySelectorAll<HTMLElement>('td .katex-html > .base')) {
        const breaks = base.querySelectorAll('.mclose + .mpunct + .mspace + .mopen');
        if (!breaks.length) continue;
        base.style.display = 'inline';
        base.style.whiteSpace = 'normal';
        for (const open of breaks) open.before(document.createElement('wbr'));
      }
    }
    if ((element.dataset.paperBreak === 'before' && !measure.firstElementChild?.matches('.atlas-plate')) ||
        (queue[index - 1]?.dataset.paperBreak === 'after' && measure.children.length > 1)) flush();
    if (element.dataset.spreadStart === "true") {
      flush();
      alignSpread();
    }
    if (chapter && measure.childElementCount && isTopicStart(queue, index) &&
        !isHeading(measure.lastElementChild)) {
      const used = measure.scrollHeight / maxHeight;
      const endOfSpread = !facing || leaves.length % 2 === 1;
      if (used > .78 || (endOfSpread && (used > .48 ||
          measure.lastElementChild?.matches(".code-example,.tutor-trace,figure")))) flush();
    }
    const { count } = readingGroup(queue, index);
    if (count > 1 && !isHeading(measure.lastElementChild) &&
        placeTogether(queue.slice(index, index + count))) {
      index += count - 1;
      continue;
    }
    // Lists may continue on the next leaf, with numbering preserved.
    if (/^(UL|OL)$/.test(element.tagName) && element.children.length > 1) {
      const pieces = [...element.children].map((li, i) => {
        const list = element.cloneNode(false) as HTMLElement;
        const prefix = document.createRange();
        prefix.selectNodeContents(element);
        prefix.setEndBefore(li);
        list.dataset.start = String(
          Number(element.dataset.start || 0) + prefix.toString().length,
        );
        if (element.tagName === "OL")
          list.setAttribute(
            "start",
            String(Number(element.getAttribute("start") || 1) + i),
          );
        list.append(li.cloneNode(true));
        return list;
      });
      queue.splice(index, 1, ...pieces);
      index--;
      continue;
    }
    begin(element);
    measure.append(element);
    const reserve =
      isHeading(element) && index < queue.length - 1 ? 64 : 0;
    if (fits() && measure.scrollHeight + reserve <= maxHeight) continue;
    if (fitFigure(element, !!element.previousElementSibling)) continue;
    element.remove();
    if (keepPrompt(element)) continue;
    if (measure.childNodes.length) {
      const headings: HTMLElement[] = [];
      while (
        measure.lastElementChild &&
        isHeading(measure.lastElementChild)
      ) {
        const heading = measure.lastElementChild as HTMLElement;
        heading.remove();
        headings.unshift(heading);
      }
      flush();
      for (const heading of headings) {
        begin(heading);
        measure.append(heading);
      }
      begin(element);
      measure.append(element);
    } else measure.append(element);
    if (fits()) continue;
    if (fitFigure(element, false)) continue;
    if (element.matches('.code-example')) {
      const next = queue[index + 1];
      if (next?.matches('.tutor-trace')) {
        measure.append(next);
        if (fitExample(element)) {
          index++;
          continue;
        }
        next.remove();
      }
      if (fitExample(element)) continue;
    }
    element.remove();
    const parts=continueBlock(element,part=>{
      measure.append(part)
      const valid=fits()
      part.remove()
      return valid
    })
    if(parts){
      for(const [position,part] of parts.entries()){
        if(position)flush()
        begin(part)
        measure.append(part)
      }
      continue
    }
    const text = element.textContent || "";
    if (
      /^(P|BLOCKQUOTE|UL|OL)$/.test(element.tagName) &&
      !element.querySelector("img, pre, .katex, button") &&
      text.length > 80
    ) {
      let consumed = 0;
      while (consumed < text.length) {
        let low = 1,
          high = text.length - consumed,
          best = 1;
        while (low <= high) {
          const middle = Math.floor((low + high) / 2);
          const part = textSlice(element, consumed, consumed + middle);
          measure.append(part);
          const valid = fits();
          part.remove();
          if (valid) {
            best = middle;
            low = middle + 1;
          } else high = middle - 1;
        }
        if (consumed + best < text.length && best > 20) {
          // Prefer punctuation, keeping a short final line with its clause.
          const limit = Math.min(best, text.length - consumed - 12);
          const fragment = text.slice(consumed, consumed + limit);
          const stop = Math.max(fragment.lastIndexOf("。"), fragment.lastIndexOf("！"),
            fragment.lastIndexOf("？"), fragment.lastIndexOf("；"), fragment.lastIndexOf("，"));
          best = stop > best * .75 ? stop + 1 : limit;
          if (/[\uD800-\uDBFF]/.test(text[consumed + best - 1])) best--;
        }
        const part = textSlice(element, consumed, consumed + best);
        part.dataset.start = String(
          Number(element.dataset.start || 0) + consumed,
        );
        begin(part);
        measure.append(part);
        consumed += best;
        if (consumed < text.length) flush();
      }
    } else {
      // A large atomic block gets an explicit full-content viewer. Nothing is silently discarded.
      const card = document.createElement("div");
      card.className = "expanded-block";
      card.dataset.block = element.dataset.block;
      const title =
        element.querySelector('.code-caption span, .admonition-title, [data-frame-caption]')?.textContent ||
        element.querySelector("h1,h2,h3,h4,summary,figcaption")?.textContent ||
        (element.tagName === "TABLE" ? "数据表格" : "完整内容");
      const heading = document.createElement("p");
      heading.textContent = title;
      const button = document.createElement("button");
      button.dataset.action = "expand";
      button.dataset.block = element.dataset.block;
      button.textContent = element.matches('.code-example') ? '展开代码' : '展开阅读';
      card.append(heading, button);
      const example = element.querySelector('pre code')?.textContent?.trim();
      if (example && element.matches('.code-example')) {
        const excerpt = document.createElement('pre');
        excerpt.textContent = example.split('\n').slice(0, 3).join('\n').slice(0, 120) + '…';
        heading.after(excerpt);
        measure.append(card);
        if (!fits()) excerpt.remove();
        card.remove();
      }
      measure.append(card);
      if (!fits()) {
        card.remove();
        flush();
      } else card.remove();
      begin(card);
      measure.append(card);
    }
  }
  flush();
  return leaves.length
    ? leaves
    : [{ html: "<p>本节暂无内容。</p>", blockId: "b0", offset: 0 }];
}

export function locateLeaf(leaves: Leaf[], block: string, offset = 0) {
  let found = leaves.findIndex(
    (leaf) =>
      leaf.blockId === block ||
      leaf.html.includes(`data-block="${block}"`) ||
      leaf.html.includes(`id="${block}"`),
  );
  if (found < 0) return 0;
  for (
    let i = found + 1;
    i < leaves.length && leaves[i].blockId === block;
    i++
  ) {
    if (leaves[i].offset <= offset) found = i;
  }
  return found;
}
