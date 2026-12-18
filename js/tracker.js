/* ============================================
   Valorant tracker: a riot id in, the rank, the
   peak and the last ten games out.
   The data comes from our server on Railway
   (server/valorant.js), which asks Henrik's API
   and keeps the key out of the browser.
   ============================================ */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const form = $('[data-vt-form]');
  if (!form) return;

  const SERVER = new URLSearchParams(location.search).has('local')
    ? 'http://localhost:8787'
    : 'https://ev-production.up.railway.app';
  const MEDIA = 'https://media.valorant-api.com';
  const TIERS = '03621f52-342b-cf4e-4f86-9350a49c6d04';   // the current rank icon set
  const GAMES = 10;
  const LAST = 'evz-vt-last';

  const input = $('[data-vt-id]', form);
  const button = $('button', form);
  const statusEl = $('[data-vt-status]');
  const box = $('[data-vt]');
  const gamesEl = $('[data-vt-games]');
  const gamesH = $('[data-vt-games-h]');
  const statsEl = $('[data-vt-stats]');
  const STATUS_IDLE = statusEl.textContent;
  const page = $('[data-pp]') || document.body;

  // ---- little helpers ---------------------------------------------------
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const set = (sel, text) => { $(sel, box).textContent = text; };
  const img = (sel, src, alt) => {
    const i = $(sel, box);
    i.alt = alt || '';
    if (src) { i.src = src; i.hidden = false; } else { i.removeAttribute('src'); i.hidden = true; }
  };
  function say(text, err) {
    statusEl.textContent = text;
    statusEl.classList.toggle('is-err', !!err);
  }

  // rank icons come from the rank's name, so old seasons (which counted
  // tiers differently) still get the right picture
  const LADDER = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'ascendant', 'immortal'];
  function tierId(name) {
    const n = String(name || '').toLowerCase().trim();
    if (n.startsWith('radiant')) return 27;
    const m = n.match(/^([a-z]+)\s*(\d)$/);
    const i = m ? LADDER.indexOf(m[1]) : -1;
    return i < 0 ? 0 : 3 + i * 3 + (Number(m[2]) - 1);
  }
  const rankIcon = (name) => `${MEDIA}/competitivetiers/${TIERS}/${tierId(name)}/largeicon.png`;
  const rankName = (name) => (!name || /^unr/i.test(name) ? 'unranked' : String(name).toLowerCase());

  function ago(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!isFinite(s)) return '';
    if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
    if (s < 86400) return `${Math.round(s / 3600)}h`;
    if (s < 86400 * 60) return `${Math.round(s / 86400)}d`;
    return `${Math.round(s / (86400 * 30))}mo`;
  }

  // ---- talking to the server --------------------------------------------
  async function get(path, params) {
    let res;
    try {
      res = await fetch(`${SERVER}${path}?${new URLSearchParams(params)}`);
    } catch {
      throw Object.assign(new Error('offline'), { status: 0 });
    }
    let body = null;
    try { body = await res.json(); } catch { /* not json */ }
    if (!res.ok) {
      const e = new Error('lookup failed');
      e.status = res.status;
      e.code = body && body.errors && body.errors[0] && body.errors[0].code;
      throw e;
    }
    return body;
  }
  function why(err) {
    if (err.status === 0) return "can't reach the tracker right now. try again soon.";
    if (err.code === 22) return 'no one by that riot id.';
    if (err.code === 24) return 'no recent games on that account.';
    if (err.status === 429) return 'too many lookups. give it a minute.';
    if (err.status === 400) return 'that riot id looks off. write it as name#tag.';
    if (err.status === 404) return 'no one by that riot id.';
    return 'something went wrong. try again.';
  }

  // ---- the parts of the card --------------------------------------------
  function showPlayer(acc) {
    img('[data-vt-card]', acc.card ? `${MEDIA}/playercards/${acc.card}/smallart.png` : '', '');
    set('[data-vt-name]', acc.name);
    set('[data-vt-tag]', `#${acc.tag}`);
    set('[data-vt-sub]', [acc.account_level ? `level ${acc.account_level}` : '', acc.region].filter(Boolean).join(' · '));
  }

  function showRank(mmr) {
    const d = (mmr && mmr.data) || {};
    const cur = d.current || {};
    const curName = cur.tier && cur.tier.name;
    img('[data-vt-rank-img]', rankIcon(curName), rankName(curName));
    set('[data-vt-rank]', rankName(curName));
    const bits = [];
    if (tierId(curName) && cur.rr != null) bits.push(`${cur.rr} rr`);
    if (cur.leaderboard_placement && cur.leaderboard_placement.rank) bits.push(`#${cur.leaderboard_placement.rank} on the board`);
    else if (cur.last_change) bits.push(`${cur.last_change > 0 ? '+' : ''}${cur.last_change} last game`);
    set('[data-vt-rr]', bits.join(' · ') || 'no ranked games yet');

    const peak = d.peak || {};
    const peakName = peak.tier && peak.tier.name;
    img('[data-vt-peak-img]', rankIcon(peakName), rankName(peakName));
    set('[data-vt-peak]', rankName(peakName));
    set('[data-vt-peak-s]', peak.season && peak.season.short ? `in ${peak.season.short}` : '');
  }

  function showGames(matches, puuid, rrById, ranked) {
    gamesEl.replaceChildren();
    statsEl.replaceChildren();
    const rows = [];
    let wins = 0, decided = 0, k = 0, d = 0, hs = 0, shots = 0, score = 0, rounds = 0;

    for (const m of matches) {
      const me = (m.players || []).find((p) => p.puuid === puuid);
      if (!me) continue;
      const teams = m.teams || [];
      const mine = teams.find((t) => t.team_id === me.team_id);
      const theirs = teams.find((t) => t.team_id !== me.team_id);
      const s = me.stats || {};
      const played = mine && mine.rounds ? mine.rounds.won + mine.rounds.lost : 0;

      let res = '', cls = '';
      if (mine && theirs) {
        if (mine.won) { res = 'win'; cls = 'is-w'; wins++; decided++; }
        else if (theirs.won) { res = 'loss'; cls = 'is-l'; decided++; }
        else { res = 'draw'; }
      }
      k += s.kills || 0; d += s.deaths || 0;
      hs += s.headshots || 0; shots += (s.headshots || 0) + (s.bodyshots || 0) + (s.legshots || 0);
      if (played) { score += s.score || 0; rounds += played; }

      const meta = m.metadata || {};
      const li = el('li', `vt-g ${cls}`.trim());
      li.append(el('span', 'vt-res', res));
      const agent = el('img', 'vt-agent');
      agent.alt = (me.agent && me.agent.name) || '';
      agent.width = agent.height = 40;
      agent.decoding = 'async';
      agent.loading = 'lazy';
      if (me.agent && me.agent.id) agent.src = `${MEDIA}/agents/${me.agent.id}/displayicon.png`;
      li.append(agent);
      const map = el('span', 'vt-map', ((meta.map && meta.map.name) || 'unknown map').toLowerCase());
      map.append(el('small', null, [(me.agent && me.agent.name || '').toLowerCase(), ago(meta.started_at)].filter(Boolean).join(' · ')));
      li.append(map);
      li.append(el('span', 'vt-score', mine && theirs ? `${mine.rounds.won} : ${theirs.rounds.won}` : ''));
      li.append(el('span', 'vt-kda', `${s.kills || 0} / ${s.deaths || 0} / ${s.assists || 0}`));
      const rr = rrById.get(meta.match_id);
      const rrEl = el('span', 'vt-rr', rr == null ? '' : `${rr > 0 ? '+' : ''}${rr}`);
      if (rr > 0) rrEl.classList.add('is-up');
      li.append(rrEl);
      rows.push(li);
    }

    if (!rows.length) {
      gamesH.textContent = 'recent games';
      statsEl.classList.add('hidden');
      gamesEl.append(el('li', 'vt-empty', 'no recent games to show.'));
      return;
    }
    gamesH.textContent = `last ${rows.length} ${ranked ? 'ranked ' : ''}games`;
    gamesEl.append(...rows);

    const stats = [
      ['win rate', decided ? `${Math.round((wins / decided) * 100)}%` : '·'],
      ['k / d', d ? (k / d).toFixed(2) : String(k)],
      ['headshots', shots ? `${Math.round((hs / shots) * 100)}%` : '·'],
      ['acs', rounds ? String(Math.round(score / rounds)) : '·'],
    ];
    for (const [label, value] of stats) {
      const w = el('div');
      w.append(el('dt', null, label), el('dd', null, value));
      statsEl.append(w);
    }
    statsEl.classList.remove('hidden');
  }

  // ---- one lookup -------------------------------------------------------
  let run = 0;
  async function look(raw) {
    const text = String(raw || '').trim();
    const at = text.lastIndexOf('#');
    const name = at > 0 ? text.slice(0, at).trim() : '';
    const tag = at > 0 ? text.slice(at + 1).trim() : '';
    if (!name || !tag) { say('write it as name#tag.', true); input.focus(); return; }

    const mine = ++run;
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    say('looking…');
    try {
      const acc = (await get('/val/account', { name, tag })).data;
      if (mine !== run) return;
      const who = { region: acc.region, name: acc.name, tag: acc.tag };
      const [mmr, hist] = await Promise.all([
        get('/val/mmr', { ...who, platform: 'pc' }).catch(() => null),
        get('/val/mmr-history', who).catch(() => null),
      ]);
      if (mine !== run) return;

      showPlayer(acc);
      showRank(mmr);
      gamesEl.replaceChildren(el('li', 'vt-empty', 'loading games…'));
      statsEl.classList.add('hidden');
      gamesH.textContent = 'recent games';
      box.classList.remove('hidden');
      page.classList.add('is-found');   // the big search tucks itself up
      box.classList.remove('is-in');
      void box.offsetWidth;
      box.classList.add('is-in');
      say('');

      localStorage.setItem(LAST, `${acc.name}#${acc.tag}`);
      const url = new URL(location.href);
      url.searchParams.set('riot', `${acc.name}#${acc.tag}`);
      url.hash = '';
      // only while this page is still the one showing (pages swap in place)
      if (page.isConnected) history.replaceState(history.state, '', url);

      const rrById = new Map(((hist && hist.data) || []).map((h) => [h.match_id, h.mmr_change_to_last_game]));
      let ranked = true;
      let games = await get('/val/matches', { ...who, platform: 'pc', size: GAMES, mode: 'competitive' }).catch(() => null);
      if (!games || !games.data || !games.data.length) {
        ranked = false;
        games = await get('/val/matches', { ...who, platform: 'pc', size: GAMES }).catch(() => null);
      }
      if (mine !== run) return;
      showGames((games && games.data) || [], acc.puuid, rrById, ranked);
    } catch (err) {
      if (mine !== run) return;
      say(why(err), true);
    } finally {
      if (mine === run) {
        form.removeAttribute('aria-busy');
        button.disabled = false;
      }
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    look(input.value);
  });
  input.addEventListener('input', () => {
    if (statusEl.classList.contains('is-err')) say(STATUS_IDLE);
  });

  // a shared link looks its player up straight away; otherwise the last
  // search is waiting in the box
  const shared = new URLSearchParams(location.search).get('riot');
  if (shared) { input.value = shared; look(shared); }
  else input.value = localStorage.getItem(LAST) || '';
})();
