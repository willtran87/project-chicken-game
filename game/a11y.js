// Accessibility helpers for Chicken League: dialog focus trapping, opener restoration,
// and polite live-region announcements. Zero external deps, safe to require() in Node.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const FOCUSABLE_SEL = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  const LIVE_ID = 'ctl-a11y-live';

  const boundDialogs = new WeakSet();
  const dialogOpeners = new WeakMap();
  const handledEvents = new WeakSet();
  const trackedDialogs = new Set();
  let trackedDoc = null;
  let liveRegion = null;

  function isElementFocusable(el, boundary) {
    if (!el || typeof el !== 'object') return false;
    if (el.disabled || el.hidden || el.inert) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' && String(el.type || '').toLowerCase() === 'hidden') return false;
    if (typeof el.getAttribute === 'function') {
      if (el.getAttribute('disabled') !== null) return false;
      if (el.getAttribute('inert') !== null) return false;
      if (el.getAttribute('aria-hidden') === 'true') return false;
      if (el.getAttribute('tabindex') === '-1') return false;
    }
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
    let cur = el.parentNode || null;
    while (cur && cur !== boundary) {
      if (cur.hidden || cur.inert) return false;
      if (typeof cur.getAttribute === 'function') {
        if (cur.getAttribute('inert') !== null) return false;
        if (cur.getAttribute('aria-hidden') === 'true') return false;
      }
      if (cur.style && (cur.style.display === 'none' || cur.style.visibility === 'hidden')) return false;
      if (String(cur.tagName || '').toUpperCase() === 'DETAILS' && !cur.open) {
        if (!(tag === 'SUMMARY' && el.parentNode === cur)) return false;
      }
      cur = cur.parentNode || null;
    }
    if (typeof globalThis.getComputedStyle === 'function' && typeof el.getClientRects === 'function') {
      try {
        if (el.getClientRects().length === 0) return false;
        const cs = globalThis.getComputedStyle(el);
        if (cs && (cs.visibility === 'hidden' || cs.display === 'none')) return false;
      } catch {}
    }
    return true;
  }

  function getFocusable(dialogEl) {
    if (!dialogEl || typeof dialogEl.querySelectorAll !== 'function') return [];
    const nodes = Array.from(dialogEl.querySelectorAll(FOCUSABLE_SEL));
    return nodes.filter(el => isElementFocusable(el, dialogEl));
  }

  function containsNode(parent, child) {
    if (!parent || !child) return false;
    if (typeof parent.contains === 'function') {
      try { return Boolean(parent.contains(child)); } catch {}
    }
    let cur = child;
    while (cur) {
      if (cur === parent) return true;
      cur = cur.parentNode || null;
    }
    return false;
  }

  function safeFocus(el) {
    if (!el || typeof el.focus !== 'function') return false;
    if (el.isConnected === false) return false;
    if (el.disabled) return false;
    try {
      el.focus({ preventScroll: true });
      return true;
    } catch {
      try {
        el.focus();
        return true;
      } catch {
        return false;
      }
    }
  }

  function restoreOpener(dialogEl) {
    const entry = dialogOpeners.get(dialogEl);
    dialogOpeners.delete(dialogEl);
    if (!entry) return false;
    // Whatever the button did next may have moved the focus already.
    if (typeof document !== 'undefined' && document.activeElement?.closest?.('dialog[open]')) return true;
    if (safeFocus(entry.el)) return true;
    if (entry.doKey && typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      const replacement = Array.from(document.querySelectorAll('[data-do]')).find(
        el => !containsNode(dialogEl, el) && (el.dataset?.do === entry.doKey || el.getAttribute?.('data-do') === entry.doKey) && isElementFocusable(el, null)
      );
      if (replacement) return safeFocus(replacement);
    }
    return false;
  }

  function isTopModal(dialogEl) {
    if (!dialogEl || !dialogEl.open) return false;
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const carnival = document.getElementById('carnival');
      const carried = document.getElementById('carried');
      if (carried && carried !== dialogEl && carried.open) return false;
      if (carnival && carnival !== dialogEl && dialogEl.id !== 'carried' && carnival.open) return false;
    }
    return true;
  }

  function trapTab(dialogEl, e) {
    if (!e || e.key !== 'Tab' || e.defaultPrevented || handledEvents.has(e) || !isTopModal(dialogEl)) return;
    handledEvents.add(e);
    const items = getFocusable(dialogEl);
    if (!items.length) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      safeFocus(dialogEl);
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (e.shiftKey) {
      if (active === first || active === dialogEl || !containsNode(dialogEl, active)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        safeFocus(last);
      }
    } else {
      if (active === last || !containsNode(dialogEl, active)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        safeFocus(first);
      }
    }
  }

  function onDocKeydown(e) {
    if (!e || e.key !== 'Tab' || e.defaultPrevented || handledEvents.has(e)) return;
    for (const dialogEl of trackedDialogs) {
      if (isTopModal(dialogEl)) {
        trapTab(dialogEl, e);
        return;
      }
    }
  }

  function ensureDocTrap() {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    if (trackedDoc === document) return;
    if (trackedDoc && typeof trackedDoc.removeEventListener === 'function') {
      try { trackedDoc.removeEventListener('keydown', onDocKeydown); } catch {}
    }
    trackedDialogs.clear();
    document.addEventListener('keydown', onDocKeydown);
    trackedDoc = document;
  }

  function bind(dialogEl) {
    if (!dialogEl || typeof dialogEl !== 'object') return false;
    if (boundDialogs.has(dialogEl)) return false;
    boundDialogs.add(dialogEl);
    ensureDocTrap();
    trackedDialogs.add(dialogEl);

    if (typeof dialogEl.showModal === 'function') {
      const origShowModal = dialogEl.showModal;
      dialogEl.showModal = function wrappedShowModal() {
        // Only capture opener when transitioning from closed -> open so re-renders keep original opener.
        if (!dialogEl.open && typeof document !== 'undefined' && document.activeElement) {
          const active = document.activeElement;
          if (!containsNode(dialogEl, active) && active !== document.body) {
            const doKey = active.dataset?.do || (typeof active.getAttribute === 'function' ? active.getAttribute('data-do') : '') || '';
            dialogOpeners.set(dialogEl, { el: active, doKey });
          } else {
            dialogOpeners.delete(dialogEl);
          }
        }
        return origShowModal.apply(this, arguments);
      };
    }

    if (typeof dialogEl.addEventListener === 'function') {
      dialogEl.addEventListener('keydown', e => trapTab(dialogEl, e));

      dialogEl.addEventListener('close', () => {
        if (dialogEl.open) return;
        restoreOpener(dialogEl);
      });
    }

    return true;
  }

  function ensureLiveRegion() {
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') {
      return null;
    }
    if (typeof document.getElementById === 'function') {
      const existing = document.getElementById(LIVE_ID);
      if (existing) {
        liveRegion = existing;
        return existing;
      }
    }
    if (liveRegion && liveRegion.isConnected !== false) return liveRegion;

    const el = document.createElement('div');
    el.id = LIVE_ID;
    el.className = 'visuallyHidden';
    if (typeof el.setAttribute === 'function') {
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
    }
    if (typeof document.body.appendChild === 'function') document.body.appendChild(el);
    else if (typeof document.body.append === 'function') document.body.append(el);
    liveRegion = el;
    return el;
  }

  function announce(text) {
    const region = ensureLiveRegion();
    if (!region) return false;
    const msg = String(text ?? '').trim();
    if (!msg) {
      region.textContent = '';
      return false;
    }
    // Flip a trailing NBSP on consecutive identical announcements so screen readers re-announce.
    region.textContent = region.textContent === msg ? msg + '\u00a0' : msg;
    return true;
  }

  C.a11y = {
    bind,
    announce,
    getFocusable
  };
})();
