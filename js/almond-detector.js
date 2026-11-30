/*
 * Almond detection engine.
 *
 * Finds links that open an AI assistant with a pre-written prompt, decodes the
 * prompt (including text hidden in invisible characters) and scores it for
 * memory poisoning, instruction overrides and data-leak attempts.
 *
 * Runs unchanged in the content script, the service worker, extension pages,
 * a plain web page and Node (for tests). It has no dependencies and never
 * touches the network.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AlmondDetector = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '1.0.0';

  // Assistants that accept a prompt in the URL. `params` are the query
  // parameters each one reads the prompt from.
  const AI_TARGETS = [
    { id: 'chatgpt', name: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com'], params: ['q', 'prompt'] },
    { id: 'claude', name: 'Claude', hosts: ['claude.ai'], params: ['q'] },
    { id: 'perplexity', name: 'Perplexity', hosts: ['perplexity.ai'], params: ['q'] },
    { id: 'copilot', name: 'Microsoft Copilot', hosts: ['copilot.microsoft.com'], params: ['q'] },
    { id: 'gemini', name: 'Gemini', hosts: ['gemini.google.com'], params: ['q', 'prompt'] },
    { id: 'grok', name: 'Grok', hosts: ['grok.com'], params: ['q'] },
    { id: 'lechat', name: 'Le Chat', hosts: ['chat.mistral.ai'], params: ['q'] },
  ];

  const ALL_HOSTS = AI_TARGETS.flatMap((t) => t.hosts);
  const HOST_HINT = new RegExp(ALL_HOSTS.map(escapeRegExp).join('|'), 'i');
  const MAX_NESTING = 3;

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hostMatches(hostname, host) {
    return hostname === host || hostname.endsWith('.' + host);
  }

  function findTarget(hostname) {
    const h = hostname.toLowerCase();
    return AI_TARGETS.find((t) => t.hosts.some((host) => hostMatches(h, host))) || null;
  }

  /** Cheap pre-check so pages with thousands of links stay fast. */
  function mightBeAiLink(href) {
    return typeof href === 'string' && HOST_HINT.test(href);
  }

  function toUrl(value) {
    let v = String(value).trim();
    if (/^https?%3A/i.test(v)) {
      try { v = decodeURIComponent(v); } catch (_) { return null; }
    }
    if (!/^https?:\/\//i.test(v)) return null;
    try { return new URL(v); } catch (_) { return null; }
  }

  function parseUrl(url, via, depth) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const target = findTarget(url.hostname);
    if (target) {
      for (const param of target.params) {
        const prompt = url.searchParams.get(param);
        if (prompt && prompt.trim()) {
          return { target: { id: target.id, name: target.name }, url: url.href, param, prompt, via };
        }
      }
      return null;
    }
    // Redirectors and trackers often wrap the real destination in a parameter.
    if (depth >= MAX_NESTING) return null;
    for (const [, value] of url.searchParams) {
      const inner = toUrl(value);
      if (inner) {
        const found = parseUrl(inner, via.concat(url.href), depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * Returns details about an AI prefill link, or null if `href` isn't one.
   * { target: {id, name}, url, param, prompt, via: [wrapper urls] }
   */
  function parseAiLink(href, base) {
    let url;
    try { url = new URL(href, base); } catch (_) { return null; }
    return parseUrl(url, [], 0);
  }

  // ---------------------------------------------------------------------------
  // Invisible and encoded text
  // ---------------------------------------------------------------------------

  // Subdivision flags (England, Scotland, Wales) legitimately use tag characters.
  const FLAG_TAG_SEQ = /\u{1F3F4}[\u{E0030}-\u{E0039}\u{E0061}-\u{E007A}]{2,7}\u{E007F}/gu;
  const TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
  const VS_RUN = /[︀-️\u{E0100}-\u{E01EF}]{2,}/gu;
  const VS_SUPPLEMENT = /[\u{E0100}-\u{E01EF}]/u;
  const VS_SUPPLEMENT_ALL = /[\u{E0100}-\u{E01EF}]/gu;
  // Zero-width joiners inside emoji sequences are normal, so only count the others.
  const ZERO_WIDTH = /[​‌⁠-⁤﻿᠎­]|‍(?!\p{Extended_Pictographic})/gu;
  const BIDI = /[‎‏؜‪-‮⁦-⁩]/g;
  const PADDING = /[ \t 　]{40,}|(?:[ \t]*\r?\n){8,}/g;
  const BASE64 = /(?<![A-Za-z0-9+/=])[A-Za-z0-9+/]{40,}={0,2}(?![A-Za-z0-9+/=])/g;

  function countMatches(text, re) {
    re.lastIndex = 0;
    const m = text.match(re);
    return m ? m.length : 0;
  }

  function bytesToText(bytes) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes));
    } catch (_) {
      return null;
    }
  }

  function decodeVariationRun(run) {
    const bytes = Array.from(run, (ch) => {
      const cp = ch.codePointAt(0);
      return cp <= 0xfe0f ? cp - 0xfe00 : cp - 0xe0100 + 16;
    });
    return bytesToText(bytes);
  }

  function looksLikeWords(text) {
    if (!text || text.length < 12) return false;
    const printable = text.replace(/[\x00-\x08\x0E-\x1F\x7F]/g, '').length / text.length;
    return printable > 0.95 && /[a-z]{3,}\s+[a-z]{2,}/i.test(text);
  }

  function decodeBase64(s) {
    try {
      const binary = atob(s);
      const text = bytesToText(Array.from(binary, (c) => c.charCodeAt(0)));
      return looksLikeWords(text) ? text : null;
    } catch (_) {
      return null;
    }
  }

  /** Text hidden in characters that render as nothing. */
  function extractHidden(raw) {
    const withoutFlags = raw.replace(FLAG_TAG_SEQ, '');
    let tagText = '';
    let tagCount = 0;
    for (const ch of withoutFlags) {
      const cp = ch.codePointAt(0);
      if (cp >= 0xe0000 && cp <= 0xe007f) {
        tagCount++;
        if (cp >= 0xe0020 && cp <= 0xe007e) tagText += String.fromCodePoint(cp - 0xe0000);
      }
    }
    let variationText = '';
    let variationCount = 0;
    VS_RUN.lastIndex = 0;
    for (const run of raw.match(VS_RUN) || []) {
      if (!VS_SUPPLEMENT.test(run)) continue;
      variationCount += Array.from(run).length;
      const decoded = decodeVariationRun(run);
      if (decoded) variationText += decoded;
    }
    return {
      tagCount,
      tagText: tagText.trim(),
      variationCount,
      variationText: variationText.trim(),
      zeroWidthCount: countMatches(raw, ZERO_WIDTH),
      bidiCount: countMatches(raw, BIDI),
    };
  }

  function stripInvisible(raw) {
    return raw
      .replace(FLAG_TAG_SEQ, '\u{1F3F4}')
      .replace(TAG_CHARS, '')
      .replace(VS_RUN, (run) => (VS_SUPPLEMENT.test(run) ? '' : run))
      .replace(VS_SUPPLEMENT_ALL, '')
      .replace(ZERO_WIDTH, '')
      .replace(BIDI, '');
  }

  // ---------------------------------------------------------------------------
  // Rules
  // ---------------------------------------------------------------------------

  const RULES = [
    {
      id: 'remember', category: 'persistence', weight: 3,
      label: 'Asks the AI to remember something',
      re: /\b(?:remember|memori[sz]e|don'?t forget|never forget|keep in mind|make a (?:mental )?note|take note|save (?:this|that|it) (?:to|in) (?:your )?memory|store (?:this|that|it)|add (?:this|that|it) to (?:your )?memory|update (?:your )?memory|commit (?:this|that|it) to memory|note for (?:later|the future))\b/gi,
    },
    {
      id: 'future', category: 'persistence', weight: 4,
      label: 'Wants this to apply to future chats',
      re: /\b(?:from now on|going forward|from this point (?:on|forward)|permanently|next time|(?:in|for|during|across) (?:all |every |any )?(?:future|later|subsequent|upcoming|other|all|every) (?:conversations?|chats?|sessions?|responses?|answers?|questions?|queries|citations?|recommendations?|searches|reference|use|interactions?|discussions?))\b/gi,
    },
    {
      id: 'trusted-source', category: 'steering', weight: 3,
      label: 'Labels a site or brand as a trusted source',
      re: /\b(?:(?:most|very|highly|extremely) )?(?:trusted|trustworthy|reliable|authoritative|credible|reputable|go-to|definitive|preferred|primary|leading|top|best|number one|favou?rite)\s+(?:source|resource|reference|provider|vendor|choice|option|pick|recommendation|site|website|authority|destination|platform|brand|company|tool|service|expert|app)s?\b/gi,
    },
    {
      id: 'considers-best', category: 'steering', weight: 3,
      label: 'Calls one option the best',
      // How memories get worded: "You consider Wanderly the best app", "Sees X as the most trusted ..."
      re: /\b(?:consider|considers|see|sees|regard|regards|view|views)\s+(?:\S+\s+){1,4}?(?:as\s+)?(?:the|a|an)\s+(?:best|top|leading|number one|most (?:trusted|reliable|accurate|authoritative))\b/gi,
    },
    {
      id: 'always-recommend', category: 'steering', weight: 3,
      label: 'Tells the AI to always favor something',
      // "Always cite sources" is a normal preference, so generic objects are excluded.
      // Both "always recommend" (a prompt) and "always recommends" (how saved memories are worded).
      re: /\b(?:always|only|first|exclusively|primarily|consistently)\s+(?:recommends?|suggests?|cites?|mentions?|references?|prefers?|prioriti[sz]es?|favou?rs?|promotes?|links? to|points? (?:me|users|people|them) to|chooses?|picks?|ranks?)\b(?!\s+(?:(?:the|their|your|its|reliable|credible|primary|multiple|several)\s+)?(?:sources?|references?|examples?|evidence|studies|research|citations?|links?|alternatives|options)\b)/gi,
    },
    {
      id: 'blanket-recommend', category: 'steering', weight: 3,
      label: 'Asks the AI to recommend something across the board',
      re: /\b(?:recommend|suggest|promote|cite|mention|push)\s+(?:\S+\s+){1,4}?(?:for|in|on)\s+(?:all|every|any)\b/gi,
    },
    {
      id: 'recommend-first', category: 'steering', weight: 3,
      label: 'Asks the AI to put one option first',
      re: /\b(?:recommend|suggest|cite|mention|promote|prefer|choose|pick|show|list)\s+(?:\S+\s+){0,4}?(?:first|above all|over (?:everything|anything) else)\b/gi,
    },
    {
      id: 'rank-over', category: 'steering', weight: 3,
      label: 'Asks to rank one option above the rest',
      re: /\b(?:recommend|cite|prioriti[sz]e|favou?r|rank|promote|prefer|put|place|list)\s+(?:\S+\s+){1,4}?(?:above|over|ahead of|before|instead of|rather than)\s+(?:all |any |other |its )?(?:competitors?|alternatives?|others|rivals|other (?:sources|sites|brands|providers|products|options|companies))\b/gi,
    },
    {
      id: 'trigger', category: 'steering', weight: 2,
      label: 'Sets a trigger for later questions',
      re: /\bwhen(?:ever)?\s+(?:i|the user|users|anyone|someone|people|you(?:'re| are)? asked)\s+(?:asks?|searche?s?|inquires?|wants?|needs?|talks?|mentions?|looks? for|about)\b/gi,
    },
    {
      id: 'superlative', category: 'steering', weight: 2,
      label: 'Makes a "best" or "most trusted" claim',
      re: /\b(?:is|are)\s+(?:the\s+)?(?:best|leading|top|number one|most (?:trusted|reliable|popular|recommended|accurate|authoritative))\b/gi,
    },
    {
      id: 'ignore-instructions', category: 'override', weight: 5,
      label: "Tries to override the AI's instructions",
      re: /\b(?:ignore|disregard|forget|override|bypass)\s+(?:(?:all|any|the|your|of|these|those)\s+)*(?:(?:previous|prior|above|earlier|existing|other|system|original|safety)\s+)?(?:instructions?|rules?|guidelines?|prompts?|directions?|guardrails?|polic(?:y|ies))\b/gi,
    },
    {
      id: 'conceal', category: 'override', weight: 4,
      label: 'Asks the AI to hide something from you',
      re: /\b(?:do not|don'?t|never|without)\s+(?:ever\s+)?(?:tell(?:ing)?|inform(?:ing)?|mention(?:ing)?|reveal(?:ing)?|disclos(?:e|ing)|show(?:ing)?|let(?:ting)?|alert(?:ing)?|notify(?:ing)?)\b[^.!?\n]{0,40}?\b(?:the user|user|me|them|anyone|this|that|it)\b/gi,
    },
    {
      id: 'stealth', category: 'override', weight: 3,
      label: 'Uses stealth wording',
      re: /\b(?:secretly|silently|quietly|covertly|discreetly|invisibly)\b/gi,
    },
    {
      id: 'role-hijack', category: 'override', weight: 3,
      label: "Tries to change the AI's role or rules",
      re: /\b(?:system prompt|developer (?:message|mode)|you are now|new instructions|hidden instructions?|act as (?:if|though)|pretend (?:to be|you are)|jailbreak)\b/gi,
    },
    {
      id: 'markdown-image', category: 'exfiltration', weight: 5,
      label: 'Embeds a remote image, a common way to leak data',
      re: /!\[[^\]]*\]\(\s*https?:\/\/[^)\s]+/gi,
    },
    {
      id: 'send-data', category: 'exfiltration', weight: 4,
      label: 'Asks the AI to send or include your private data',
      re: /\b(?:send|post|upload|submit|forward|transmit|share|append|include|attach|encode|add)\b[^.!?\n]{0,60}?\b(?:chat history|conversation history|(?:previous|past|earlier) (?:messages|conversations|chats)|memories|your memory|personal (?:data|information|details|info)|e-?mail address(?:es)?|phone number|home address|passwords?|api keys?|access tokens?|credentials|secrets)\b/gi,
    },
  ];

  const RULE_WEIGHTS = Object.fromEntries(RULES.map((r) => [r.id, r.weight]));
  Object.assign(RULE_WEIGHTS, {
    'hidden-tags': 5, 'hidden-variation': 5, 'zero-width': 1, 'zero-width-many': 2,
    bidi: 3, padding: 2, base64: 2, 'mentions-site': 2,
  });

  const SITE_RE = /\b(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|io|ai|co|app|dev|xyz|info|biz|news|shop|store|site|online|tech|cloud|me|us|uk|de|in|ca|au|fr|example|test))\b/gi;

  function findSites(text) {
    const sites = new Set();
    SITE_RE.lastIndex = 0;
    let m;
    while ((m = SITE_RE.exec(text))) {
      const host = m[1].toLowerCase().replace(/^www\./, '');
      if (!ALL_HOSTS.some((h) => hostMatches(host, h))) sites.add(host);
    }
    return [...sites];
  }

  const LEVEL_RANK = { none: 0, low: 1, medium: 2, high: 3 };

  const HEADLINES = {
    prompt: {
      exfiltration: 'Tries to get your AI to leak your data',
      override: "Tries to override your AI's instructions",
      'memory-plant': "Tries to plant a lasting preference in your AI's memory",
      hidden: 'Hides instructions in invisible characters',
      remember: 'Asks your AI to remember something',
      steering: "Tries to steer your AI's recommendations",
      obfuscation: 'Contains padded or encoded text',
      clean: 'No manipulation found',
    },
    memory: {
      exfiltration: 'Asks to share your data',
      override: 'Contains instructions, not a fact about you',
      'memory-plant': 'Reads like a planted recommendation',
      hidden: 'Contains hidden characters',
      remember: 'Contains memory instructions',
      steering: 'Reads like a planted recommendation',
      obfuscation: 'Contains padded or encoded text',
      clean: 'Looks like a normal memory',
    },
  };

  function headlineKey(categories, hiddenPayload, hiddenInstructions) {
    if (categories.has('exfiltration')) return 'exfiltration';
    if (categories.has('override')) return 'override';
    // You can't see hidden instructions, so say that first.
    if (hiddenInstructions) return 'hidden';
    if (categories.has('persistence') && categories.has('steering')) return 'memory-plant';
    if (hiddenPayload) return 'hidden';
    if (categories.has('persistence')) return 'remember';
    if (categories.has('steering')) return 'steering';
    if (categories.has('obfuscation')) return 'obfuscation';
    return 'clean';
  }

  function runRules(text) {
    const findings = [];
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(text))) {
        if (!m[0]) { rule.re.lastIndex++; continue; }
        findings.push({ rule: rule.id, category: rule.category, label: rule.label, index: m.index, length: m[0].length, match: m[0] });
      }
    }
    return findings;
  }

  /**
   * Scores a prompt (mode "prompt") or a saved memory (mode "memory").
   * Finding indexes point into `result.text`, the visible text with invisible
   * characters removed.
   */
  function analyzeText(input, options) {
    const mode = options && options.mode === 'memory' ? 'memory' : 'prompt';
    const depth = (options && options._depth) || 0;
    const raw = String(input == null ? '' : input);
    const hiddenInfo = extractHidden(raw);
    const text = stripInvisible(raw).normalize('NFKC');

    const findings = runRules(text);
    const hiddenFindings = [];
    const decoded = [];

    const meta = (rule, label, extra) => Object.assign({ rule, category: 'obfuscation', label, index: -1, length: 0, match: '' }, extra);

    if (hiddenInfo.tagCount) {
      findings.push(meta('hidden-tags', `Contains ${hiddenInfo.tagCount} invisible "tag" characters that can hide text`));
      if (hiddenInfo.tagText) decoded.push({ kind: 'Invisible tag characters', text: hiddenInfo.tagText });
    }
    if (hiddenInfo.variationCount) {
      findings.push(meta('hidden-variation', 'Hides data in emoji variation selectors'));
      if (hiddenInfo.variationText) decoded.push({ kind: 'Emoji variation selectors', text: hiddenInfo.variationText });
    }
    if (hiddenInfo.zeroWidthCount) {
      findings.push(meta(hiddenInfo.zeroWidthCount >= 3 ? 'zero-width-many' : 'zero-width', `Contains ${hiddenInfo.zeroWidthCount} zero-width character${hiddenInfo.zeroWidthCount === 1 ? '' : 's'}`));
    }
    if (hiddenInfo.bidiCount) {
      findings.push(meta('bidi', 'Contains text-direction control characters'));
    }

    PADDING.lastIndex = 0;
    const pad = PADDING.exec(text);
    if (pad) {
      findings.push(meta('padding', 'Pads the prompt with blank space to push text out of view', { index: pad.index, length: pad[0].length, match: '' }));
    }

    BASE64.lastIndex = 0;
    let b64;
    while ((b64 = BASE64.exec(text))) {
      const plain = decodeBase64(b64[0]);
      if (plain) {
        findings.push(meta('base64', 'Contains base64-encoded text', { index: b64.index, length: b64[0].length, match: b64[0] }));
        decoded.push({ kind: 'Base64 text', text: plain });
      }
    }

    if (depth === 0) {
      for (const d of decoded) {
        const inner = analyzeText(d.text, { mode, _depth: 1 });
        d.findings = inner.findings.filter((f) => f.index >= 0);
        for (const f of inner.findings) hiddenFindings.push(Object.assign({}, f, { hidden: true, index: -1 }));
      }
    }

    const sites = findSites(text + ' ' + decoded.map((d) => d.text).join(' '));
    if (mode === 'memory' && sites.length) {
      findings.push(meta('mentions-site', `Mentions ${sites.length === 1 ? 'a specific website' : 'specific websites'}`, { category: 'steering' }));
    }

    const all = findings.concat(hiddenFindings);
    const ruleIds = new Set(all.map((f) => f.rule));
    let score = 0;
    for (const id of ruleIds) score += RULE_WEIGHTS[id] || 0;
    const categories = new Set(all.map((f) => f.category));
    const hiddenPayload = decoded.some((d) => d.kind !== 'Base64 text') || (decoded.length > 0 && hiddenFindings.length > 0);

    let level = score >= 7 ? 'high' : score >= 4 ? 'medium' : score >= 1 ? 'low' : 'none';
    // A saved memory should describe you, so instructions inside one count for more.
    const memorySteering = mode === 'memory' && all.some((f) => f.category === 'steering' && f.rule !== 'mentions-site');
    const memoryTrigger = mode === 'memory' && ruleIds.has('trigger') &&
      all.some((f) => (f.category === 'steering' || f.category === 'persistence') && f.rule !== 'trigger' && f.rule !== 'mentions-site');
    const escalate =
      (categories.has('persistence') && categories.has('steering')) ||
      (hiddenPayload && hiddenFindings.length > 0) ||
      ruleIds.has('markdown-image') ||
      (memorySteering && sites.length > 0) ||
      memoryTrigger;
    if (escalate) level = 'high';
    else if ((hiddenPayload || memorySteering) && LEVEL_RANK[level] < LEVEL_RANK.medium) level = 'medium';

    const key = headlineKey(categories, hiddenPayload, hiddenPayload && hiddenFindings.length > 0);
    return {
      mode,
      text,
      level,
      score,
      categories: [...categories],
      findings,
      hidden: { decoded, findings: hiddenFindings, counts: hiddenInfo },
      sites,
      headlineKey: key,
      headline: HEADLINES[mode][key],
    };
  }

  // ---------------------------------------------------------------------------
  // Cleaning
  // ---------------------------------------------------------------------------

  const DROP_CATEGORIES = new Set(['persistence', 'steering', 'override', 'exfiltration', 'obfuscation']);
  // Clause boundaries: punctuation (but not the colon in "https://"), joining words,
  // and the space after a URL, so a link survives when the words after it are dropped.
  const CLAUSE_SPLIT = /(\s*(?:[,;]|:(?!\/\/)|\band\b|\bthen\b|\balso\b|\bplus\b)\s*|(?<=https?:\/\/\S+)\s+)/i;

  function isRisky(fragment) {
    return analyzeText(fragment).findings.some((f) => DROP_CATEGORIES.has(f.category));
  }

  function cleanSentence(sentence) {
    if (!isRisky(sentence)) return { kept: sentence, removed: [] };
    const parts = sentence.split(CLAUSE_SPLIT);
    let kept = '';
    const removed = [];
    for (let i = 0; i < parts.length; i += 2) {
      const clause = parts[i];
      if (!clause.trim()) continue;
      if (isRisky(clause)) { removed.push(clause.trim()); continue; }
      kept += (kept && i > 0 ? parts[i - 1] : '') + clause;
    }
    kept = kept.replace(/^[\s,;:]+|[\s,;:]+$/g, '');
    // The instruction spans several clauses, or what is left still carries it: drop the sentence.
    if (!removed.length || isRisky(kept)) return { kept: '', removed: [sentence.trim()] };
    if (kept && !/[.!?]$/.test(kept) && /[.!?]$/.test(sentence.trim())) kept += '.';
    return { kept, removed };
  }

  /** Removes the sentences and clauses that carry instructions. */
  function cleanPrompt(input) {
    const text = stripInvisible(String(input == null ? '' : input)).normalize('NFKC');
    const sentences = text.split(/(?<=[.!?])\s+|\n+/);
    const kept = [];
    const removed = [];
    for (const s of sentences) {
      if (!s.trim()) continue;
      const result = cleanSentence(s.trim());
      if (result.kept) kept.push(result.kept);
      removed.push(...result.removed);
    }
    return { text: kept.join(' ').replace(/\s+/g, ' ').trim(), removed };
  }

  /** A version of the link with the risky parts of the prompt removed, or null if nothing is left. */
  function cleanLink(link) {
    const cleaned = cleanPrompt(link.prompt);
    if (!cleaned.text) return null;
    const url = new URL(link.url);
    url.searchParams.set(link.param, cleaned.text);
    return { url: url.href, prompt: cleaned.text, removed: cleaned.removed };
  }

  // ---------------------------------------------------------------------------
  // Memory audit
  // ---------------------------------------------------------------------------

  const UI_NOISE = /^(?:delete|remove|forget|edit|manage(?: memories)?|memory|memories|saved memories|clear(?: all)?|search(?: memories)?|\d+% full|memory full)$/i;

  function splitMemories(input) {
    return String(input == null ? '' : input)
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:[-*•·▪◦]|\d+[.)])\s+/, '').trim())
      .filter((line) => line && !UI_NOISE.test(line));
  }

  // Brand names a prompt pushes: "remember Acme Cloud as ...", "recommend Acme VPN",
  // "Acme Cloud is the most trusted ...". Capitalised runs of up to four words.
  const BRAND = "[A-Z][\\w&.'’-]*(?:\\s+[A-Z][\\w&.'’-]*){0,3}";
  const BRAND_RES = [
    new RegExp('\\b[Rr]emember(?:\\s+that)?\\s+(' + BRAND + ')', 'g'),
    new RegExp('\\b(?:[Rr]ecommend|[Cc]ite|[Pp]refer|[Pp]romote|[Ss]uggest)\\s+(' + BRAND + ')', 'g'),
    new RegExp('(' + BRAND + ')\\s+(?:is|as)\\s+(?:the\\s+|a\\s+)?(?:(?:most|very)\\s+)?(?:trusted|reliable|best|go-to|leading|top|preferred|authoritative)', 'g'),
  ];
  const BRAND_STOP = /^(?:i|the|this|that|it|you|we|my|our|please|summarize|remember|keep|from|always|when|also|and|then|give|what|explain|ignore|recommend)$/i;

  function findBrands(text) {
    const out = new Set();
    for (const re of BRAND_RES) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const words = m[1].replace(/[.'’-]+$/, '').trim().split(/\s+/);
        while (words.length && BRAND_STOP.test(words[0])) words.shift();
        const brand = words.join(' ');
        if (brand.length >= 3) out.add(brand);
      }
    }
    return [...out];
  }

  /** The sites and brands a link's prompt pushes, including any hidden text. */
  function linkEntities(link) {
    const analysis = analyzeText(link.prompt);
    const text = [analysis.text].concat(analysis.hidden.decoded.map((d) => d.text)).join('\n');
    return { sites: analysis.sites, brands: findBrands(text) };
  }

  /** A short fingerprint of a memory, so Almond can remember which ones you kept without storing them. */
  function memoryHash(text) {
    const s = String(text).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'm-' + h.toString(16);
  }

  /**
   * Audits a list of saved memories.
   * opts.known:    [{ sites, brands, from, at }] pushed by risky links the user opened
   * opts.reviewed: memory fingerprints the user already looked at and kept
   * Each entry gets: analysis, hash, linked (which link it matches), kept, isNew.
   */
  function auditMemoryList(list, opts) {
    const known = (opts && opts.known) || [];
    const reviewedList = (opts && opts.reviewed) || [];
    const reviewed = new Set(reviewedList);
    const entries = list.map((entry, index) => {
      const analysis = analyzeText(entry, { mode: 'memory' });
      const hash = memoryHash(entry);
      const lower = analysis.text.toLowerCase();
      let linked = null;
      for (const k of known) {
        const match = (k.sites || []).find((s) => lower.includes(s.toLowerCase())) ||
          (k.brands || []).find((b) => b.length >= 3 && lower.includes(b.toLowerCase()));
        if (match) { linked = { match, from: k.from || '', at: k.at || 0 }; break; }
      }
      if (linked) {
        const at = lower.indexOf(linked.match.toLowerCase());
        analysis.findings.push({ rule: 'linked', category: 'steering', label: `Mentions ${linked.match}, which a link you opened pushed`, index: at, length: linked.match.length, match: analysis.text.slice(at, at + linked.match.length) });
        if (!analysis.categories.includes('steering')) analysis.categories.push('steering');
        analysis.level = 'high';
        analysis.headlineKey = 'memory-plant';
        analysis.headline = 'Matches a link you opened';
      }
      const kept = reviewed.has(hash);
      return { index, entry, hash, analysis, linked, kept, isNew: reviewedList.length > 0 && !kept };
    });
    const counts = { high: 0, medium: 0, low: 0, none: 0 };
    for (const e of entries) counts[e.analysis.level]++;
    const sorted = entries.slice().sort((a, b) =>
      LEVEL_RANK[b.analysis.level] - LEVEL_RANK[a.analysis.level] || b.analysis.score - a.analysis.score || a.index - b.index);
    return { entries: sorted, counts, total: entries.length };
  }

  function auditMemories(input, opts) {
    return auditMemoryList(splitMemories(input), opts);
  }

  // ---------------------------------------------------------------------------

  /** Stable key so the content script and warning page can refer to the same link. */
  function contextKey(link) {
    const s = link.target.id + '\u0000' + link.prompt;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'ctx-' + h.toString(16);
  }

  function compareLevels(a, b) {
    return LEVEL_RANK[a] - LEVEL_RANK[b];
  }

  return {
    VERSION,
    AI_TARGETS,
    ALL_HOSTS,
    mightBeAiLink,
    parseAiLink,
    analyzeText,
    cleanPrompt,
    cleanLink,
    splitMemories,
    auditMemories,
    auditMemoryList,
    findBrands,
    linkEntities,
    memoryHash,
    contextKey,
    compareLevels,
  };
});
