# hcg-split-pane

A tiny, dependency-free vanilla JavaScript library for resizable split layouts with **two or more panes**. Drag gutters with mouse or touch (Pointer Events), set per-pane minimum and maximum sizes, and use percentage or pixel-based sizes.

![hcg-split-pane examples showing horizontal sidebar split, vertical editor and terminal stack, and nested IDE-style layout](https://raw.githubusercontent.com/html-code-generator/hcg-split-pane/main/split-pan.png)

- Pure vanilla JavaScript, zero dependencies, no frameworks
- 2, 3, or N panes in one instance
- Horizontal or vertical direction
- Optional `panes` array to pick elements by selector
- `sizeUnit: 'pixel'` with `minSize` / `maxSize` in px
- Nested layouts via multiple instances
- UMD / AMD / CommonJS / global friendly

## Links

- **Demo & documentation:** https://www.html-code-generator.com/javascript/split-pane
- **NPM:** https://www.npmjs.com/package/hcg-split-pane
- **GitHub:** https://github.com/html-code-generator/hcg-split-pane
- **Direct JS:** https://www.html-code-generator.com/js/library/hcg-split-pane.js
- **Direct CSS:** https://www.html-code-generator.com/styles/library/hcg-split-pane.css

## Install

Install from NPM:

```bash
npm install hcg-split-pane
```

Or include the files directly in a page:

```html
<link rel="stylesheet" href="hcg-split-pane.css" />
<script src="hcg-split-pane.js"></script>
```

## Usage

```js
const split = new HcgSplitPane('#split', {
  direction: 'horizontal',
  sizes: [50, 50],
  minSize: [150, 150]
});
```

You can pass an element directly instead of a selector:

```js
new HcgSplitPane(document.getElementById('split'));
```

### Pick panes by selector

```js
new HcgSplitPane('#preview-box', {
  direction: 'vertical',
  sizes: [55, 45],
  panes: ['#preview', '#console']
});
```

If panes are already direct children of the host, omit `panes` - the library uses them in DOM order.

### Pixel sizes & maxSize

```js
new HcgSplitPane('#split', {
  sizeUnit: 'pixel',
  sizes: [180, 360],
  minSize: [120, 160],
  maxSize: [240, Infinity]
});

split.getSizes();  // => [180, 412] (px, rounded)
split.setSizes([200, 400]);
```

## Options

| Option        | Type                              | Default        | Description                                              |
| ------------- | --------------------------------- | -------------- | -------------------------------------------------------- |
| `direction`   | `'horizontal' \| 'vertical'`      | `'horizontal'` | Split axis                                               |
| `panes`       | `(string \| Element)[] \| null`   | `null`         | Pane selectors/elements; default = host children       |
| `sizes`       | `number[]`                        | even split     | Initial sizes (percent or px - see `sizeUnit`)           |
| `sizeUnit`    | `'percent' \| 'pixel'`            | `'percent'`    | Unit for `sizes`, `getSizes()`, and `setSizes()`          |
| `minSize`     | `number \| number[]`              | `0`            | Minimum pane size in pixels                              |
| `maxSize`     | `number \| number[]`              | `Infinity`     | Maximum pane size in pixels                              |
| `gutterSize`  | `number`                          | `6`            | Gutter width or height in px                             |
| `disabled`    | `boolean`                         | `false`        | Disable all gutter dragging                              |
| `onDragStart` | `(detail) => void`                | `null`         | Fired when a drag begins                                 |
| `onDrag`      | `(detail) => void`                | `null`         | Fired while dragging                                     |
| `onDragEnd`   | `(detail) => void`                | `null`         | Fired when a pointer drag ends                           |

With `sizeUnit: 'pixel'`, `getSizes()` and `setSizes()` use **pixels** (rounded). Sizes are stored internally as percentages.

### Callback detail

```js
{
  event,         // pointer event
  sizes,         // current sizes (percent or px per sizeUnit)
  gutterIndex    // which gutter is active (0 = between pane 0 and 1)
}
```

`this` inside callbacks is the `HcgSplitPane` instance.

## Methods

```js
split.getSizes();
split.setSizes([25, 75]);
split.option('minSize', [100, 200]);
split.option('maxSize', [240, Infinity]);
split.option('direction', 'vertical');
split.enable();
split.disable();
split.destroy();

HcgSplitPane.version;
```

Instance properties: `split.panes`, `split.paneA`, `split.paneB`.

## Patterns

**Nested splits** - multiple instances (outer horizontal + inner vertical).

**Dynamic add/remove panes** - no `addPane()` API; `destroy()` and recreate with an updated `panes` array.

## CSS classes

- `.hcg-split-pane` - container
- `.hcg-split-pane-horizontal` / `.hcg-split-pane-vertical` - direction
- `.hcg-split-pane_pane` - each pane
- `.hcg-split-pane_gutter` - draggable divider
- `.hcg-split-pane-disabled` - dragging disabled
- `body.hcg-split-pane-dragging` - added during a pointer drag

Theme variables: `--hcg-split-gutter-bg`, `--hcg-split-gutter-hover`, `--hcg-split-gutter-active`.

## Demo

Open `index.html` in a browser, or visit the hosted demo: https://www.html-code-generator.com/javascript/split-pane

## License

MIT
