// Keyboard shortcuts for Chicken League.
// Strictly delegates to existing enabled visible controls so every game guard applies.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const LEGEND_TITLE = 'Keyboard shortcuts';
  const legendTitle = () => (C.pad?.active ? 'Controller' : LEGEND_TITLE);
  const GROUPS = Object.freeze([
    Object.freeze({
      heading: 'On the farm',
      items: Object.freeze([
        Object.freeze(['1–5', 'Pick a bird for today’s race']),
        Object.freeze(['1–3', 'Whistle a heat while planning']),
        Object.freeze(['B', 'Open the Farm book']),
        Object.freeze(['D', 'Open the Farm desk']),
        Object.freeze(['M', 'Open the map']),
        Object.freeze(['F', 'Fullscreen']),
        Object.freeze(['Esc', 'Close or go back']),
        Object.freeze(['?', 'Toggle keyboard shortcuts'])
      ])
    }),
    Object.freeze({
      heading: 'Live Coaching Gate',
      items: Object.freeze([
        Object.freeze(['H', 'Hold / Coast this heat']),
        Object.freeze(['W', 'Whistle this heat']),
        Object.freeze(['C', 'Counter (or open More calls)'])
      ])
    })
  ]);

  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function isTypingTarget(el) {
    if (!el || typeof el !== 'object') return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    if (el.isContentEditable) return true;
    if (typeof el.getAttribute === 'function') {
      const ce = el.getAttribute('contenteditable');
      if (ce === '' || String(ce).toLowerCase() === 'true') return true;
    }
    return false;
  }

  function isOpeningActive() {
    if (C.opening && typeof C.opening.active === 'function') {
      try {
        if (C.opening.active()) return true;
      } catch {}
    }
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const opening = document.getElementById('opening');
      if (opening && !opening.hidden) {
        if (!opening.style || opening.style.display !== 'none') return true;
      }
    }
    return false;
  }

  function isCarnivalOpen() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return false;
    const carnival = document.getElementById('carnival');
    return Boolean(carnival && carnival.open);
  }

  function isPopupOpen() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return false;
    const popup = document.getElementById('popup');
    return Boolean(popup && popup.open);
  }

  function isVisibleAndEnabled(el) {
    if (!el || el.disabled) return false;
    if (typeof el.getAttribute === 'function' && el.getAttribute('disabled') !== null) return false;
    if (el.hidden) return false;
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
    if (typeof el.getClientRects === 'function') {
      try {
        // In jsdom/headless mocks getClientRects may not exist; only reject when explicitly empty array on real layout.
        const rects = el.getClientRects();
        if (rects && rects.length === 0 && typeof globalThis.getComputedStyle === 'function') return false;
      } catch {}
    }
    return true;
  }

  function triggerElement(el, e) {
    if (!isVisibleAndEnabled(el)) return false;
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof el.click === 'function') {
      el.click();
      return true;
    }
    return false;
  }

  function queryFirst(selector) {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null;
    const list = document.querySelectorAll(selector);
    for (const el of list) {
      if (isVisibleAndEnabled(el)) return el;
    }
    return null;
  }

  function legendHtml() {
    if (C.pad?.active) return C.pad.legend();
    const sections = GROUPS.map(g => {
      const rows = g.items.map(([k, desc]) =>
        `<div class="hotkey-row"><span>${esc(desc)}</span><kbd>${esc(k)}</kbd></div>`
      ).join('');
      return `<div class="hotkey-group"><h4>${esc(g.heading)}</h4>${rows}</div>`;
    }).join('');
    return `<div class="hotkey-legend" role="region" aria-label="${LEGEND_TITLE}">
      <p class="social-note">Chicken League shortcuts only trigger enabled controls on screen.</p>
      ${sections}
    </div>`;
  }

  function toggleLegend() {
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const popup = document.getElementById('popup');
      const title = document.getElementById('dialog-title');
      if (popup && popup.open && title && title.textContent === legendTitle()) {
        if (typeof popup.close === 'function') popup.close();
        return true;
      }
    }
    if (C.ui && typeof C.ui.dialog === 'function') {
      C.ui.dialog(legendTitle(), legendHtml());
      return true;
    }
    return false;
  }

  function handle(e) {
    if (!e || !e.key || e.defaultPrevented) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    if (C.ui?.busy) return false;
    if (isOpeningActive() || isCarnivalOpen()) return false;

    const target = e.target || (typeof document !== 'undefined' ? document.activeElement : null);
    if (isTypingTarget(target)) return false;

    const rawKey = String(e.key);
    const key = rawKey.toLowerCase();

    if (rawKey === '?') {
      if (isPopupOpen()) {
        const title = typeof document !== 'undefined' && typeof document.getElementById === 'function'
          ? document.getElementById('dialog-title')
          : null;
        if (!title || title.textContent !== LEGEND_TITLE) return false;
      }
      const didToggle = toggleLegend();
      if (didToggle && typeof e.preventDefault === 'function') e.preventDefault();
      return didToggle;
    }

    // Live coaching gate Counter (also works inside the More calls popup dialog).
    if (key === 'c') {
      const counterBtn = queryFirst('[data-do="signal:4"]');
      if (counterBtn) return triggerElement(counterBtn, e);
      if (!isPopupOpen()) {
        const moreBtn = queryFirst('[data-do="signals"]');
        if (moreBtn) return triggerElement(moreBtn, e);
      }
      return false;
    }

    // Do not fire background yard/gate shortcuts while a modal dialog is open.
    if (isPopupOpen()) return false;

    if (key === 'h') {
      const holdBtn = queryFirst('[data-do^="hold:"], [data-do="call:-1"]');
      return triggerElement(holdBtn, e);
    }

    if (key === 'w') {
      const whistleBtn = queryFirst('[data-do="call:0"], [data-do="call:1"], [data-do="call:2"]');
      return triggerElement(whistleBtn, e);
    }

    // The book and desk open from the menu, so their keys work without it.
    const exploring = typeof document !== 'undefined' && Boolean(document.body?.classList?.contains?.('exploring'));
    const atYard = C.ui?.s && C.ui.tab === 'yard';
    if (key === 'b') {
      if (exploring) return false;
      const bookBtn = queryFirst('[data-do="book:0"], [data-do^="book:"]');
      if (!bookBtn && atYard && !C.ui.quickGuest && !C.ui.shut?.('book', '0') && C.ui.book) { e.preventDefault?.(); C.ui.book(0); return true; }
      return triggerElement(bookBtn, e);
    }

    if (key === 'd') {
      if (exploring) return false;
      const deskBtn = queryFirst('[data-do="desk:0"], [data-do^="desk:"]');
      if (!deskBtn && atYard && !C.ui.quickGuest && !C.ui.shut?.('desk', '0') && C.ui.desk) { e.preventDefault?.(); C.ui.desk(0); return true; }
      return triggerElement(deskBtn, e);
    }

    if (key >= '1' && key <= '5') {
      if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return false;
      const idx = Number(key) - 1;
      const flockBtns = document.querySelectorAll('.flockPick[data-do^="choose:"]');
      if (flockBtns.length > idx && isVisibleAndEnabled(flockBtns[idx])) {
        return triggerElement(flockBtns[idx], e);
      }
      const heatBtn = queryFirst(`[data-do="planHeat:${idx}"]`);
      if (heatBtn) return triggerElement(heatBtn, e);
      const walkers = document.querySelectorAll('.walker[data-do^="roam:"]');
      if (walkers.length > idx && isVisibleAndEnabled(walkers[idx])) {
        return triggerElement(walkers[idx], e);
      }
      return false;
    }

    return false;
  }

  let boundDoc = null;
  function bind() {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return false;
    if (boundDoc === document) return true;
    unbind();
    document.addEventListener('keydown', handle);
    boundDoc = document;
    return true;
  }

  function unbind() {
    if (boundDoc && typeof boundDoc.removeEventListener === 'function') {
      boundDoc.removeEventListener('keydown', handle);
    }
    boundDoc = null;
  }

  C.hotkeys = {
    groups: GROUPS,
    handle,
    legendHtml,
    toggleLegend,
    bind,
    unbind
  };
})();
