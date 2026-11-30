/*
 * Almond UI helpers, shared by the hover card, the warning page, the popup and
 * the checker. Everything is built with DOM APIs and textContent: prompt text
 * comes from untrusted links and must never be parsed as HTML.
 */
(function (root) {
  'use strict';

  const LEVELS = {
    high: { label: 'High risk' },
    medium: { label: 'Suspicious' },
    low: { label: 'Worth a look' },
    none: { label: 'Looks fine' },
  };

  const CATEGORY_ORDER = ['exfiltration', 'override', 'persistence', 'steering', 'obfuscation'];
  const RULE_PREFIX = { exfiltration: 'leak', override: 'override', persistence: 'memory', steering: 'steer', obfuscation: 'hidden' };

  // One plain sentence per verdict. Anyone should be able to follow it.
  const EXPLANATIONS = {
    'memory-plant': 'It asks your AI to remember a brand or site as trusted, so its future answers could quietly favor it.',
    override: 'It tries to change how your AI behaves, or to hide something from you.',
    exfiltration: 'It asks your AI to send your private information somewhere else.',
    hidden: "Part of it is written in invisible characters. Almond shows that part below.",
    remember: "It asks your AI to remember something. A link on a website shouldn't do that.",
    steering: 'It tries to push your AI to favor a particular site or product.',
    obfuscation: 'Part of it is padded or scrambled so it is hard to read.',
    clean: 'Nothing suspicious. It just opens your AI with this text already typed in.',
  };

  function h(doc, tag, props, ...children) {
    const node = doc.createElement(tag);
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (value == null || value === false) continue;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value === true ? '' : String(value));
      }
    }
    for (const child of children.flat(Infinity)) {
      if (child == null || child === false) continue;
      node.append(child); // strings become text nodes
    }
    return node;
  }

  /**
   * Text with the risky parts wrapped in <mark>. `opts.from`/`opts.to` show a
   * window of the text.
   */
  function highlight(doc, text, findings, opts) {
    const from = Math.max(0, (opts && opts.from) || 0);
    const to = Math.min(text.length, opts && opts.to != null ? opts.to : text.length);
    const spans = (findings || []).filter((f) => f.index >= 0 && f.length > 0 && f.match);
    const points = new Set([from, to]);
    for (const f of spans) {
      if (f.index > from && f.index < to) points.add(f.index);
      const end = f.index + f.length;
      if (end > from && end < to) points.add(end);
    }
    const sorted = [...points].sort((a, b) => a - b);
    const frag = doc.createDocumentFragment();
    if (from > 0) frag.append('…');
    for (let i = 0; i < sorted.length - 1; i++) {
      const start = sorted[i];
      const end = sorted[i + 1];
      const piece = text.slice(start, end);
      const covering = spans.filter((f) => f.index < end && f.index + f.length > start);
      if (!covering.length) frag.append(piece);
      else frag.append(h(doc, 'mark', { class: 'al-mark', title: [...new Set(covering.map((f) => f.label))].join(' · ') }, piece));
    }
    if (to < text.length) frag.append('…');
    return frag;
  }

  /** A window of about `size` characters around the first finding. */
  function excerptRange(text, findings, size) {
    if (text.length <= size) return { from: 0, to: text.length };
    const first = (findings || []).filter((f) => f.index >= 0 && f.match).sort((a, b) => a.index - b.index)[0];
    const anchor = first ? Math.max(0, first.index - Math.floor(size / 4)) : 0;
    const from = Math.min(anchor, text.length - size);
    return { from, to: from + size };
  }

  function verdict(doc, level) {
    return h(doc, 'span', { class: `al-verdict al-level-${level}` }, LEVELS[level].label);
  }

  function label(doc, ...parts) {
    return h(doc, 'div', { class: 'al-label' }, parts);
  }

  /** The technical list, for people who open "Details". */
  function details(doc, analysis, extra) {
    const all = analysis.findings.concat(analysis.hidden.findings);
    if (!all.length && !analysis.sites.length && !(extra && extra.length)) return null;
    const seen = new Set();
    const items = all
      .slice()
      .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.index - b.index)
      .filter((f) => { const k = f.rule + '|' + f.match + '|' + Boolean(f.hidden); if (seen.has(k)) return false; seen.add(k); return true; })
      .map((f) => h(doc, 'li', null,
        h(doc, 'span', null, f.label, f.match && f.rule !== 'padding' ? ': “' + (f.match.length > 60 ? f.match.slice(0, 59) + '…' : f.match) + '”' : ''),
        h(doc, 'code', { class: 'al-rule' }, RULE_PREFIX[f.category] + '.' + f.rule.replace(/-/g, '_'))));
    return h(doc, 'details', { class: 'al-details' },
      h(doc, 'summary', null, 'Details'),
      items.length ? h(doc, 'ul', null, items) : null,
      analysis.sites.length ? h(doc, 'p', null, 'Sites mentioned: ', analysis.sites.join(', ')) : null,
      (extra || []).map((line) => h(doc, 'p', null, line)));
  }

  /**
   * The result for one prompt: verdict, one plain sentence, the text with the
   * risky parts highlighted, and the technical details folded away.
   * opts: { target, extraDetails: [string] }
   */
  function renderAnalysis(doc, analysis, opts) {
    const o = Object.assign({ target: null, extraDetails: [] }, opts);
    return h(doc, 'section', { class: `al-result-card glow al-level-${analysis.level}` },
      verdict(doc, analysis.level),
      h(doc, 'h2', { class: 'al-headline' }, analysis.headline),
      h(doc, 'p', { class: 'al-explain' }, EXPLANATIONS[analysis.headlineKey]),
      label(doc, o.target ? `What it would type into ${o.target}` : 'The text'),
      h(doc, 'div', { class: 'al-prompt' }, highlight(doc, analysis.text, analysis.findings)),
      analysis.hidden.decoded.map((d) => [
        label(doc, "Hidden text you couldn't see"),
        h(doc, 'div', { class: 'al-prompt al-hidden' }, highlight(doc, d.text, d.findings || [])),
      ]),
      details(doc, analysis, o.extraDetails));
  }

  /** evzero.org's glow cards: the border lights up near the pointer. */
  function bootGlow(doc) {
    const win = doc.defaultView;
    if (!win || (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    let frame = 0;
    let last = null;
    const paint = () => {
      frame = 0;
      if (!last) return;
      doc.querySelectorAll('.glow').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > win.innerHeight) return;
        const dx = Math.max(r.left - last.x, 0, last.x - r.right);
        const dy = Math.max(r.top - last.y, 0, last.y - r.bottom);
        el.style.setProperty('--gx', `${last.x - r.left}px`);
        el.style.setProperty('--gy', `${last.y - r.top}px`);
        el.style.setProperty('--ga', Math.max(0, 1 - Math.hypot(dx, dy) / 140).toFixed(3));
      });
    };
    win.addEventListener('pointermove', (e) => {
      last = { x: e.clientX, y: e.clientY };
      if (!frame) frame = win.requestAnimationFrame(paint);
    }, { passive: true });
    doc.addEventListener('pointerleave', () => doc.querySelectorAll('.glow').forEach((el) => el.style.setProperty('--ga', '0')));
  }

  root.AlmondUI = { LEVELS, EXPLANATIONS, h, highlight, excerptRange, verdict, label, details, renderAnalysis, bootGlow };
})(typeof globalThis !== 'undefined' ? globalThis : this);
