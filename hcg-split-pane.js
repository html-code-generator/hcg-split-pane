/**
 * hcg-split-pane - vanilla JS resizable split layouts
 * HTML Code Generator (https://www.html-code-generator.com/javascript/split-pane)
 * License: MIT
 */
(function (global, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define(factory);
  } else {
    global.HcgSplitPane = factory();
  }
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  const DEFAULTS = {
    direction: 'horizontal',
    panes: null,
    sizes: null,
    sizeUnit: 'percent',
    minSize: 0,
    maxSize: Infinity,
    gutterSize: 6,
    disabled: false,
    onDragStart: null,
    onDrag: null,
    onDragEnd: null
  };

  const INSTANCES = [];
  let resizeBound = false;

  const assign = (target, ...sources) => {
    for (const src of sources) {
      if (!src) continue;
      for (const key in src) {
        if (Object.prototype.hasOwnProperty.call(src, key)) {
          target[key] = src[key];
        }
      }
    }
    return target;
  };

  const clamp = (val, min, max) => {
    if (min != null && val < min) val = min;
    if (max != null && val > max) val = max;
    return val;
  };

  const parseNumber = (value, fallback) => {
    if (value == null || value === '') return fallback;
    const n = parseFloat(value);
    return Number.isNaN(n) ? fallback : n;
  };

  const parseNumberList = (value) => {
    if (value == null || value === '') return null;
    const out = String(value).split(/[\s,]+/).map((v) => parseFloat(v));
    return out.every((n) => !Number.isNaN(n)) ? out : null;
  };

  const toElements = (target) => {
    if (!target) return [];
    if (typeof target === 'string') {
      return [...document.querySelectorAll(target)];
    }
    if (target.nodeType === 1) return [target];
    if (typeof target.length === 'number') {
      return [...target].filter((n) => n && n.nodeType === 1);
    }
    return [];
  };

  const resolvePane = (pane) => {
    if (typeof pane === 'string') return document.querySelector(pane);
    if (pane && pane.nodeType === 1) return pane;
    return null;
  };

  const elementChildren = (el) => {
    const out = [];
    for (let i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 1) out.push(el.childNodes[i]);
    }
    return out;
  };

  const parseMinSize = (minSize, count) => {
    const out = [];
    if (Array.isArray(minSize)) {
      for (let i = 0; i < count; i++) {
        out.push(typeof minSize[i] === 'number' ? minSize[i] : 0);
      }
      return out;
    }
    const n = typeof minSize === 'number' ? minSize : 0;
    for (let i = 0; i < count; i++) out.push(n);
    return out;
  };

  const parseMaxSize = (maxSize, count) => {
    const out = [];
    if (Array.isArray(maxSize)) {
      for (let i = 0; i < count; i++) {
        const v = maxSize[i];
        out.push(typeof v === 'number' && v >= 0 ? v : Infinity);
      }
      return out;
    }
    if (typeof maxSize === 'number' && maxSize >= 0) {
      for (let i = 0; i < count; i++) out.push(maxSize);
      return out;
    }
    for (let i = 0; i < count; i++) out.push(Infinity);
    return out;
  };

  const normalizeSizes = (sizes, count) => {
    const out = [];
    let total = 0;

    if (!Array.isArray(sizes) || sizes.length === 0) {
      const even = 100 / count;
      for (let i = 0; i < count; i++) out.push(even);
      return out;
    }

    for (let i = 0; i < count; i++) {
      const v = typeof sizes[i] === 'number' ? sizes[i] : 0;
      out.push(v);
      total += v;
    }

    if (total <= 0) {
      const fallback = 100 / count;
      for (let i = 0; i < count; i++) out[i] = fallback;
      return out;
    }

    for (let i = 0; i < count; i++) out[i] = (out[i] / total) * 100;
    return out;
  };

  const dispatch = (inst, name, detail) => {
    const fn = inst.options[name];
    if (typeof fn === 'function') fn.call(inst, detail);
  };

  const optionsFromData = (el) => {
    const d = el.dataset;
    const o = {};

    if (d.hcgDirection != null) {
      o.direction = d.hcgDirection === 'vertical' ? 'vertical' : 'horizontal';
    }
    if (d.hcgSizes != null) {
      const sizes = parseNumberList(d.hcgSizes);
      if (sizes?.length) o.sizes = sizes;
    }
    if (d.hcgSizeUnit != null) {
      o.sizeUnit = d.hcgSizeUnit === 'pixel' ? 'pixel' : 'percent';
    }
    if (d.hcgMinSize != null) {
      const list = parseNumberList(d.hcgMinSize);
      if (list?.length) o.minSize = list.length === 1 ? list[0] : list;
    }
    if (d.hcgMaxSize != null) {
      const list = parseNumberList(d.hcgMaxSize);
      if (list?.length) o.maxSize = list.length === 1 ? list[0] : list;
    }
    if (d.hcgGutterSize != null) {
      o.gutterSize = parseNumber(d.hcgGutterSize, DEFAULTS.gutterSize);
    }
    if (d.hcgDisabled != null) o.disabled = d.hcgDisabled !== 'false';

    return o;
  };

  const bindResize = () => {
    if (resizeBound) return;
    resizeBound = true;
    window.addEventListener('resize', () => {
      for (const instance of INSTANCES) {
        instance._applySizes();
      }
    });
  };

  const applyOptions = (instance, options) => {
    if (!options || typeof options !== 'object') return;
    for (const key in options) {
      if (Object.prototype.hasOwnProperty.call(options, key)) {
        instance.setOption(key, options[key]);
      }
    }
  };

  function HcgSplitPane(element, options) {
    if (!(this instanceof HcgSplitPane)) {
      return createInstances(element, options);
    }

    const el = typeof element === 'string'
      ? document.querySelector(element)
      : element;

    if (!el || el.nodeType !== 1) {
      throw new Error('hcg-split-pane: element not found');
    }

    this.el = el;
    this.options = assign({}, DEFAULTS, optionsFromData(el), options);
    this._enabled = !this.options.disabled;
    this._dragging = false;
    this._dragGutterIndex = -1;
    this._pointerId = null;
    this._startPos = 0;
    this._startSizes = null;
    this.gutters = [];
    this._gutterHandlers = [];

    this._resolvePanes();
    this._mins = parseMinSize(this.options.minSize, this.panes.length);
    this._maxs = parseMaxSize(this.options.maxSize, this.panes.length);
    this._sizeUnit = this.options.sizeUnit === 'pixel' ? 'pixel' : 'percent';

    this._onMove = this._onMove.bind(this);
    this._onUp = this._onUp.bind(this);

    this._initDom();
    this._bindEvents();
    this._sizes = this._parseInitialSizes(this.options.sizes);
    this._applySizes();

    el._hcgSplitPane = this;
    INSTANCES.push(this);
    bindResize();
  }

  const createInstances = (target, options) => {
    const els = toElements(target);
    if (!els.length) {
      throw new Error('hcg-split-pane: element not found');
    }
    const made = els.map((el) => {
      if (el._hcgSplitPane) {
        if (options) applyOptions(el._hcgSplitPane, options);
        return el._hcgSplitPane;
      }
      return el._hcgSplitPane = new HcgSplitPane(el, options);
    });
    return made.length === 1 ? made[0] : made;
  };

  HcgSplitPane.prototype._pixelSizesToPercent = function (sizes, count) {
    const track = this._trackSize();
    const out = [];

    if (!Array.isArray(sizes) || sizes.length === 0) {
      const even = track > 0 ? track / count : 0;
      sizes = new Array(count).fill(even);
    }

    for (let i = 0; i < count; i++) {
      const px = typeof sizes[i] === 'number' ? sizes[i] : 0;
      out.push(track > 0 ? (px / track) * 100 : 100 / count);
    }

    return normalizeSizes(out, count);
  };

  HcgSplitPane.prototype._parseInitialSizes = function (sizes) {
    if (this._sizeUnit === 'pixel') {
      return this._pixelSizesToPercent(sizes, this.panes.length);
    }
    return normalizeSizes(sizes, this.panes.length);
  };

  HcgSplitPane.prototype._resolvePanes = function () {
    const el = this.el;
    let panes = [];

    if (this.options.panes) {
      if (!Array.isArray(this.options.panes)) {
        throw new Error('hcg-split-pane: panes must be an array');
      }
      this._paneSnapshots = [];
      for (let i = 0; i < this.options.panes.length; i++) {
        const node = resolvePane(this.options.panes[i]);
        if (!node) {
          throw new Error('hcg-split-pane: pane not found: ' + this.options.panes[i]);
        }
        this._paneSnapshots.push({
          node,
          parent: node.parentNode,
          next: node.nextSibling
        });
        panes.push(node);
      }
      for (let i = 0; i < panes.length; i++) {
        el.appendChild(panes[i]);
      }
    } else {
      panes = elementChildren(el).filter((node) => {
        return !node.classList.contains('hcg-split-pane_gutter');
      });
      this._paneSnapshots = null;
    }

    if (panes.length < 2) {
      throw new Error('hcg-split-pane: at least 2 panes are required');
    }

    this.panes = panes;
    this.paneA = panes[0];
    this.paneB = panes[1];
  };

  HcgSplitPane.prototype._restorePaneSnapshots = function () {
    if (!this._paneSnapshots) return;
    for (let i = this._paneSnapshots.length - 1; i >= 0; i--) {
      const snap = this._paneSnapshots[i];
      if (!snap.parent) continue;
      if (snap.next && snap.next.parentNode === snap.parent) {
        snap.parent.insertBefore(snap.node, snap.next);
      } else {
        snap.parent.appendChild(snap.node);
      }
    }
  };

  HcgSplitPane.prototype._createGutter = function (index) {
    const gutter = document.createElement('div');
    const dir = this.options.direction === 'vertical' ? 'vertical' : 'horizontal';

    gutter.className = 'hcg-split-pane_gutter';
    gutter.setAttribute('role', 'separator');
    gutter.setAttribute('aria-orientation', dir === 'vertical' ? 'horizontal' : 'vertical');
    gutter.setAttribute('aria-valuemin', '0');
    gutter.setAttribute('aria-valuemax', '100');
    gutter.setAttribute('data-gutter-index', String(index));

    const onDown = (e) => { this._onDown(e, index); };

    this._gutterHandlers.push({ gutter, onDown });
    return gutter;
  };

  HcgSplitPane.prototype._initDom = function () {
    const dir = this.options.direction === 'vertical' ? 'vertical' : 'horizontal';

    this.el.classList.add('hcg-split-pane');
    this.el.classList.toggle('hcg-split-pane-vertical', dir === 'vertical');
    this.el.classList.toggle('hcg-split-pane-horizontal', dir === 'horizontal');
    this.el.classList.toggle('hcg-split-pane-disabled', !this._enabled);

    for (let i = 0; i < this.panes.length; i++) {
      this.panes[i].classList.add('hcg-split-pane_pane');
    }

    for (let i = 0; i < this.panes.length - 1; i++) {
      const gutter = this._createGutter(i);
      this.gutters.push(gutter);
      this.el.insertBefore(gutter, this.panes[i + 1]);
    }

    this._applyGutterSize();
  };

  HcgSplitPane.prototype._applyGutterSize = function () {
    const gs = this.options.gutterSize;
    const vertical = this.options.direction === 'vertical';

    for (let i = 0; i < this.gutters.length; i++) {
      const gutter = this.gutters[i];
      gutter.style.flex = '0 0 ' + gs + 'px';
      gutter.style.minWidth = vertical ? '' : gs + 'px';
      gutter.style.minHeight = vertical ? gs + 'px' : '';
      gutter.style.width = vertical ? '' : gs + 'px';
      gutter.style.height = vertical ? gs + 'px' : '';
    }
  };

  HcgSplitPane.prototype._trackSize = function () {
    const rect = this.el.getBoundingClientRect();
    const gs = this.options.gutterSize;
    const gutterTotal = (this.panes.length - 1) * gs;
    return this.options.direction === 'vertical'
      ? Math.max(0, rect.height - gutterTotal)
      : Math.max(0, rect.width - gutterTotal);
  };

  HcgSplitPane.prototype._minPercents = function () {
    const track = this._trackSize();
    if (track <= 0) {
      return this.panes.map(() => 0);
    }
    return this._mins.map((min) => (min / track) * 100);
  };

  HcgSplitPane.prototype._maxPercents = function () {
    const track = this._trackSize();
    if (track <= 0) {
      return this.panes.map(() => 100);
    }
    return this._maxs.map((max) => {
      if (!isFinite(max)) return 100;
      return Math.min(100, (max / track) * 100);
    });
  };

  HcgSplitPane.prototype._enforceSizeLimits = function (sizes, minPct, maxPct) {
    const count = sizes.length;

    for (let pass = 0; pass < count; pass++) {
      let changed = false;
      for (let i = 0; i < count; i++) {
        if (sizes[i] < minPct[i]) {
          let deficit = minPct[i] - sizes[i];
          sizes[i] = minPct[i];
          for (let j = count - 1; j >= 0 && deficit > 0; j--) {
            if (j === i) continue;
            const spare = sizes[j] - minPct[j];
            if (spare > 0) {
              const take = Math.min(spare, deficit);
              sizes[j] -= take;
              deficit -= take;
              changed = true;
            }
          }
        }
      }
      if (!changed) break;
    }

    for (let pass = 0; pass < count; pass++) {
      let changed = false;
      for (let i = 0; i < count; i++) {
        if (sizes[i] > maxPct[i]) {
          let surplus = sizes[i] - maxPct[i];
          sizes[i] = maxPct[i];
          for (let j = count - 1; j >= 0 && surplus > 0; j--) {
            if (j === i) continue;
            const spare = maxPct[j] - sizes[j];
            if (spare > 0) {
              const take = Math.min(spare, surplus);
              sizes[j] += take;
              surplus -= take;
              changed = true;
            }
          }
        }
      }
      if (!changed) break;
    }

    return sizes;
  };

  HcgSplitPane.prototype._clampPair = function (left, right, minLeft, minRight, maxLeft, maxRight) {
    const pairTotal = left + right;
    minLeft = Math.max(minLeft, pairTotal - maxRight);
    minRight = Math.max(minRight, pairTotal - maxLeft);
    maxLeft = Math.min(maxLeft, pairTotal - minRight);
    maxRight = Math.min(maxRight, pairTotal - minLeft);
    left = clamp(left, minLeft, maxLeft);
    right = pairTotal - left;
    return [left, right];
  };

  HcgSplitPane.prototype._applySizes = function () {
    const minPct = this._minPercents();
    const maxPct = this._maxPercents();
    let sizes = this._enforceSizeLimits(this._sizes.slice(), minPct, maxPct);

    sizes = normalizeSizes(sizes, this.panes.length);
    this._sizes = sizes;

    const gs = this.options.gutterSize;
    const gutterTotalPx = (this.panes.length - 1) * gs;

    for (let p = 0; p < this.panes.length; p++) {
      const pct = sizes[p];
      const deduct = gutterTotalPx * pct / 100;
      if (deduct > 0) {
        const rounded = Math.round(deduct * 1000) / 1000;
        this.panes[p].style.flex = '0 0 calc(' + pct + '% - ' + rounded + 'px)';
      } else {
        this.panes[p].style.flex = '0 0 ' + pct + '%';
      }
    }

    for (let g = 0; g < this.gutters.length; g++) {
      let sum = 0;
      for (let k = 0; k <= g; k++) sum += sizes[k];
      this.gutters[g].setAttribute('aria-valuenow', String(Math.round(sum)));
    }
  };

  HcgSplitPane.prototype._persistSizes = function () {
    this.el.setAttribute('data-hcg-sizes', this.getSizes().join(','));
  };

  HcgSplitPane.prototype._bindEvents = function () {
    for (const h of this._gutterHandlers) {
      h.gutter.addEventListener('pointerdown', h.onDown);
    }
  };

  HcgSplitPane.prototype._unbindEvents = function () {
    for (const h of this._gutterHandlers) {
      h.gutter.removeEventListener('pointerdown', h.onDown);
    }
    document.removeEventListener('pointermove', this._onMove);
    document.removeEventListener('pointerup', this._onUp);
    document.removeEventListener('pointercancel', this._onUp);
  };

  HcgSplitPane.prototype._activeGutter = function () {
    return this._dragGutterIndex >= 0 ? this.gutters[this._dragGutterIndex] : null;
  };

  HcgSplitPane.prototype._onDown = function (e, gutterIndex) {
    if (!this._enabled || this._dragging || e.button > 0) return;

    e.preventDefault();
    this._dragging = true;
    this._dragGutterIndex = gutterIndex;
    this._pointerId = e.pointerId;
    this._startPos = this.options.direction === 'vertical' ? e.clientY : e.clientX;
    this._startSizes = this._sizes.slice();

    const gutter = this.gutters[gutterIndex];
    if (gutter.setPointerCapture) {
      gutter.setPointerCapture(e.pointerId);
    }

    document.body.classList.add('hcg-split-pane-dragging');
    gutter.classList.add('hcg-split-pane_gutter-active');

    document.addEventListener('pointermove', this._onMove);
    document.addEventListener('pointerup', this._onUp);
    document.addEventListener('pointercancel', this._onUp);

    dispatch(this, 'onDragStart', {
      event: e,
      sizes: this.getSizes(),
      gutterIndex
    });
  };

  HcgSplitPane.prototype._onMove = function (e) {
    if (!this._dragging || e.pointerId !== this._pointerId) return;

    e.preventDefault();

    const gi = this._dragGutterIndex;
    const track = this._trackSize();
    if (track <= 0 || gi < 0) return;

    const minPct = this._minPercents();
    const maxPct = this._maxPercents();
    const pos = this.options.direction === 'vertical' ? e.clientY : e.clientX;
    const delta = pos - this._startPos;
    const deltaPct = (delta / track) * 100;

    const left = this._startSizes[gi] + deltaPct;
    const right = this._startSizes[gi + 1] - deltaPct;
    const pair = this._clampPair(
      left, right,
      minPct[gi], minPct[gi + 1],
      maxPct[gi], maxPct[gi + 1]
    );

    this._sizes = this._startSizes.slice();
    this._sizes[gi] = pair[0];
    this._sizes[gi + 1] = pair[1];
    this._applySizes();

    dispatch(this, 'onDrag', {
      event: e,
      sizes: this.getSizes(),
      gutterIndex: gi
    });
  };

  HcgSplitPane.prototype._onUp = function (e) {
    if (!this._dragging || e.pointerId !== this._pointerId) return;

    const gutter = this._activeGutter();
    const gi = this._dragGutterIndex;

    this._dragging = false;
    this._dragGutterIndex = -1;
    this._pointerId = null;
    this._startSizes = null;

    if (gutter?.releasePointerCapture) {
      try { gutter.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }

    document.body.classList.remove('hcg-split-pane-dragging');
    if (gutter) gutter.classList.remove('hcg-split-pane_gutter-active');

    document.removeEventListener('pointermove', this._onMove);
    document.removeEventListener('pointerup', this._onUp);
    document.removeEventListener('pointercancel', this._onUp);

    this._persistSizes();

    dispatch(this, 'onDragEnd', {
      event: e,
      sizes: this.getSizes(),
      gutterIndex: gi
    });
  };

  // ---- Public API ----------------------------------------------------------

  HcgSplitPane.prototype.getSizes = function () {
    if (this._sizeUnit === 'pixel') {
      const track = this._trackSize();
      return this._sizes.map((pct) => Math.round((pct / 100) * track));
    }
    return this._sizes.slice();
  };

  HcgSplitPane.prototype.setSizes = function (sizes) {
    if (!Array.isArray(sizes) || sizes.length !== this.panes.length) return this;
    if (this._sizeUnit === 'pixel') {
      this._sizes = this._pixelSizesToPercent(sizes, this.panes.length);
    } else {
      this._sizes = normalizeSizes(sizes, this.panes.length);
    }
    this._applySizes();
    this._persistSizes();
    return this;
  };

  HcgSplitPane.prototype.option = function (name, value) {
    if (arguments.length === 1) return this.options[name];
    return this.setOption(name, value);
  };

  HcgSplitPane.prototype.setOption = function (name, value) {
    if (name === 'minSize') {
      this.options.minSize = value;
      this._mins = parseMinSize(value, this.panes.length);
      this._applySizes();
      return this;
    }

    if (name === 'maxSize') {
      this.options.maxSize = value;
      this._maxs = parseMaxSize(value, this.panes.length);
      this._applySizes();
      return this;
    }

    if (name === 'sizeUnit') {
      const unit = value === 'pixel' ? 'pixel' : 'percent';
      this.options.sizeUnit = unit;
      this._sizeUnit = unit;
      return this;
    }

    if (name === 'sizes') {
      this.setSizes(value);
      return this;
    }

    if (name === 'direction') {
      const dir = value === 'vertical' ? 'vertical' : 'horizontal';
      this.options.direction = dir;
      this.el.classList.toggle('hcg-split-pane-vertical', dir === 'vertical');
      this.el.classList.toggle('hcg-split-pane-horizontal', dir === 'horizontal');
      for (const gutter of this.gutters) {
        gutter.setAttribute('aria-orientation', dir === 'vertical' ? 'horizontal' : 'vertical');
      }
      this._applyGutterSize();
      this._applySizes();
      return this;
    }

    if (name === 'gutterSize') {
      this.options.gutterSize = typeof value === 'number' ? value : this.options.gutterSize;
      this._applyGutterSize();
      this._applySizes();
      return this;
    }

    if (name === 'disabled') {
      return value ? this.disable() : this.enable();
    }

    if (name === 'panes') {
      return this;
    }

    if (Object.prototype.hasOwnProperty.call(DEFAULTS, name) ||
        name === 'onDragStart' || name === 'onDrag' || name === 'onDragEnd') {
      this.options[name] = value;
    }
    return this;
  };

  HcgSplitPane.prototype.enable = function () {
    this._enabled = true;
    this.options.disabled = false;
    this.el.classList.remove('hcg-split-pane-disabled');
    return this;
  };

  HcgSplitPane.prototype.disable = function () {
    this._enabled = false;
    this.options.disabled = true;
    this.el.classList.add('hcg-split-pane-disabled');
    return this;
  };

  HcgSplitPane.prototype.destroy = function () {
    this._unbindEvents();

    if (this._dragging) {
      document.body.classList.remove('hcg-split-pane-dragging');
    }

    const idx = INSTANCES.indexOf(this);
    if (idx !== -1) INSTANCES.splice(idx, 1);

    for (const pane of this.panes) {
      pane.classList.remove('hcg-split-pane_pane');
      pane.style.flex = '';
    }

    for (const gutter of this.gutters) {
      if (gutter.parentNode === this.el) {
        this.el.removeChild(gutter);
      }
    }

    if (this._paneSnapshots) {
      this._restorePaneSnapshots();
    }

    this.el.classList.remove(
      'hcg-split-pane',
      'hcg-split-pane-vertical',
      'hcg-split-pane-horizontal',
      'hcg-split-pane-disabled'
    );
    delete this.el._hcgSplitPane;
  };

  HcgSplitPane.init = (root) => {
    const scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope?.querySelectorAll) return [];
    const nodes = scope.querySelectorAll('[data-hcg-split-pane]');
    const list = [...nodes];
    if (scope.nodeType === 1 && scope.hasAttribute?.('data-hcg-split-pane')) {
      if (!list.includes(scope)) list.unshift(scope);
    }
    return list.map((el) => el._hcgSplitPane || (el._hcgSplitPane = new HcgSplitPane(el)));
  };

  HcgSplitPane.destroyAll = () => {
    INSTANCES.slice().forEach((inst) => inst.destroy());
  };

  HcgSplitPane.version = '1.0.0';

  return HcgSplitPane;
});
