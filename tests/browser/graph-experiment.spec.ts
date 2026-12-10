import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`the route map unfolds and returns to the same page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/read/chapter_graph/graph_operations#concept-chapter_graph-graph_operations-graph@0');
    const entry = page.locator('.book-leaf[aria-hidden="false"] .concept-entry');
    await expect(entry.getByRole('img', { name: '五座驿站的双向航线图' })).toBeVisible();
    const open = entry.getByRole('button', { name: '铺开航线图' });
    const readingUrl = page.url();
    const reader = page.locator('.reader');
    await reader.evaluate(root => {
      const phases: string[] = [];
      function recordPhase() {
        const phase = root.querySelector('.graph-orbit-viewport')?.getAttribute('data-phase');
        if (phase && phases.at(-1) !== phase) {
          phases.push(phase);
          root.setAttribute('data-test-graph-phases', phases.join(' '));
        }
      }
      new MutationObserver(recordPhase).observe(root, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase'],
      });
      root.addEventListener('animationstart', event => {
        if (event.animationName === 'graph-book-lower' && (event.target as HTMLElement).matches('.book-holder')) {
          root.setAttribute('data-test-book-animation', getComputedStyle(event.target as HTMLElement).opacity);
        }
      });
      root.addEventListener('animationend', event => {
        if (event.animationName === 'graph-book-lower' && (event.target as HTMLElement).matches('.book-holder')) {
          const book = event.target as HTMLElement;
          const bounds = book.getBoundingClientRect();
          book.dataset.testLanded = JSON.stringify([bounds.x, bounds.y, bounds.width, bounds.height]);
        }
      });
    });
    await open.click();
    const experiment = page.getByRole('dialog', { name: '星航配送实验舱 · 建图' });
    await expect(experiment).toBeVisible();
    await expect(page.locator('.reader')).toHaveClass(/graph-experiment-active/);
    await expect(experiment.getByRole('button', { name: '返回电子书' })).toBeFocused();

    const a = experiment.getByRole('button', { name: '驿站 A' });
    const e = experiment.getByRole('button', { name: '驿站 E' });
    const viewport = experiment.locator('.graph-orbit-viewport');
    const canvas = viewport.locator('canvas');
    await expect(viewport).toHaveAttribute('data-phase', 'ready');
    await expect(reader).toHaveAttribute('data-test-graph-phases', /lowering rising ready$/);
    await expect(reader).toHaveAttribute('data-test-book-animation', '1');
    const originalBook = page.locator('.book-holder[data-test-landed]');
    await expect(originalBook).toHaveCSS('opacity', '1');
    const landingShift = await originalBook.evaluate(book => {
      const {x,y,width,height} = book.getBoundingClientRect();
      const landed: number[] = JSON.parse(book.getAttribute('data-test-landed')!);
      return Math.max(...[x,y,width,height].map((value,index) => Math.abs(value - landed[index])));
    });
    expect(landingShift).toBeLessThan(2);
    await expect(canvas).toBeVisible();
    if (width === 1440) {
      await experiment.locator('.graph-experiment-console').evaluate(async element => {
        await Promise.all(element.getAnimations().map(animation => animation.finished));
      });
      const projectedLeft = () => e.evaluate(button => parseFloat((button as HTMLElement).style.left));
      const before = await projectedLeft();
      const box = (await canvas.boundingBox())!;
      await page.mouse.move(box.x + 24, box.y + 22);
      await page.mouse.down();
      await page.mouse.move(box.x + 110, box.y + 55, { steps: 10 });
      await page.mouse.up();
      await expect.poll(async () => Math.abs(await projectedLeft() - before)).toBeGreaterThan(1);
      await experiment.getByRole('button', {name:'视角回正'}).click();
      await expect.poll(async () => Math.abs(await projectedLeft() - before)).toBeLessThan(0.1);
      await page.mouse.move(box.x + 24, box.y + 22);
      await page.mouse.wheel(0, -380);
      await expect.poll(async () => Math.abs(await projectedLeft() - before)).toBeGreaterThan(0.1);
      await experiment.getByRole('button', {name:'视角回正'}).click();
      await expect.poll(async () => Math.abs(await projectedLeft() - before)).toBeLessThan(0.1);
    }
    await a.press('Enter');
    await e.click();
    await expect(experiment.locator('.changed-cell')).toHaveText(['1', '1']);
    await expect(experiment.locator('.changed-row')).toHaveText(['A → B、C、E', 'E → A、D']);
    await a.click();
    await e.click();
    await expect(experiment.locator('.changed-cell')).toHaveText(['0', '0']);
    await expect(experiment.getByRole('status')).toContainText('已撤去');

    await page.keyboard.press('Escape');
    await expect(experiment).toHaveCount(0);
    await expect(page).toHaveURL(readingUrl);
    await expect(open).toBeFocused();
  });
}
