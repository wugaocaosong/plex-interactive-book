// Local, deterministic build of page-flip 2.0.7 (MIT). Its stock render loop
// survives destroy() and rewrites every leaf on every frame, even at rest.
// Adapt the readable TS in the pinned dependency, never the installed files.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = resolve(root, 'node_modules/page-flip/src')

function adapt(file, text) {
  function edit(pattern, replacement) {
    const changed = text.replace(pattern, replacement)
    if (text === changed) throw Error('Recheck the page-flip adapter for ' + file + ': ' + pattern)
    text = changed
  }
  if (file === 'Render.ts') {
    edit(/public start\(\): void \{[^]*?requestAnimationFrame\(loop\);\s*\};\s*requestAnimationFrame\(loop\);\s*\}/, `
      private pending: number | null = null;
      private disposed = false;
      public start(): void {
          this.update();
          this.invalidate();
      }
      public dispose(): void {
          this.disposed = true;
          if (this.pending !== null) cancelAnimationFrame(this.pending);
          this.animation = null;
      }
      // Coalesce multiple pointer events and changes to the two sides.
      private invalidate(): void {
          if (this.disposed || this.pending !== null) return;
          this.pending = requestAnimationFrame(time => {
              this.pending = null;
              if (this.disposed) return;
              this.render(time);
              if (this.animation !== null) this.invalidate();
          });
      }`)
    edit('startedAt: this.timer,', 'startedAt: performance.now(),')
    for (const name of ['update', 'setLeftPage', 'setRightPage', 'setFlippingPage', 'setBottomPage', 'startAnimation']) {
      edit(new RegExp('public ' + name + '\\([^)]*\\): void \\{'), '$&\n        this.invalidate();')
    }
    // Ease into and out of the curl without lengthening short drag releases.
    edit(/const frameIndex = Math.round\([^]*?\);/, `
            const t = this.animation.duration > 0
              ? Math.max(0, (timer - this.animation.startedAt) / this.animation.duration) : 1;
            const n = this.animation.frames.length;
            const frameIndex = t >= 1 ? n : Math.floor((t * .4 + t * t * (3 - 2*t) * .6) * n);`)
  } else if (file === 'PageFlip.ts') {
    edit("import './Style/stPageFlip.css';", '// CSS is included in the reader theme.')
    edit('this.ui.destroy();', 'this.render.dispose();\n        this.ui.destroy();')
  } else if (file === 'UI.ts') {
    edit('if (this.app.getSettings().useMouseEvents) this.removeHandlers();', 'this.removeHandlers();')
  } else if (file === 'HTMLRender.ts') {
    edit("(page as HTMLPage).getElement().style.cssText = 'display: none';",
      "const style = (page as HTMLPage).getElement().style; if (style.display !== 'none') style.cssText = 'display: none';")
  } else if (file === 'HTMLPage.ts') {
    edit('super.setOrientation(orientation);',
      'if (this.orientation === orientation) return;\n        super.setOrientation(orientation);')
    edit('this.element.classList.add(\'--simple\');', `
        if (this.element.style.display === 'block' && this.element.classList.contains('--simple') &&
            this.element.style.left === x + 'px' && this.element.style.top === y + 'px' &&
            this.element.style.width === pageWidth + 'px' && this.element.style.height === pageHeight + 'px') return;
        this.element.classList.add('--simple');`)
  }
  return text
}

await build({
  entryPoints: [resolve(source, 'PageFlip.ts')],
  bundle: true, format: 'esm', target: 'es2022', minify: true,
  banner: {js: '/*! PLEX adaptation of StPageFlip 2.0.7 (MIT), see /licenses/dependencies/page-flip-LICENSE */'},
  outfile: resolve(root, 'web/.vitepress/theme/generated/plex-flip.js'),
  plugins: [{
    name: 'reader-frame-scheduler',
    setup(builder) {
      builder.onLoad({filter:/\.ts$/}, async ({path}) => ({
        loader:'ts', contents: adapt(basename(path), await readFile(path,'utf8'))
      }))
    }
  }]
})
