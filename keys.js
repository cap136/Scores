/* Name keys: code → part name, in score order. Shared by the Combine and Split pages.
   Saved in this browser only (localStorage). */
const PCKeys = (() => {
  const DEFAULT_TEXT = `Score, Full Score, Conductor, Cond = Score
Flute, Fl = Flute
Clarinet, Clar, Cl = Clarinet
AS1, Alto 1, Alto Sax 1, Alto Saxophone 1, A Sax 1, Alt 1 = Alto 1
AS2, Alto 2, Alto Sax 2, Alto Saxophone 2, A Sax 2, Alt 2 = Alto 2
TS1, Tenor 1, Tenor Sax 1, Tenor Saxophone 1, T Sax 1, Ten 1 = Tenor 1
TS2, Tenor 2, Tenor Sax 2, Tenor Saxophone 2, T Sax 2, Ten 2 = Tenor 2
BS, Bari, Bari Sax, Baritone Sax, Baritone Saxophone, B Sax = Bari
Tpt1, Trp1, Tp1, Trumpet 1, Trpt 1 = Trumpet 1
Tpt2, Trp2, Tp2, Trumpet 2, Trpt 2 = Trumpet 2
Tpt3, Trp3, Tp3, Trumpet 3, Trpt 3 = Trumpet 3
Tpt4, Trp4, Tp4, Trumpet 4, Trpt 4 = Trumpet 4
Horn, French Horn, Hn = Horn
Tbn1, Trb1, Tb1, Trombone 1, Trom 1 = Trombone 1
Tbn2, Trb2, Tb2, Trombone 2, Trom 2 = Trombone 2
Tbn3, Trb3, Tb3, Trombone 3, Trom 3 = Trombone 3
Tbn4, Trb4, Tb4, Trombone 4, Trom 4, Bass Trombone, Bass Tbn, B Tbn, BTbn, Bass Trb = Bass Trombone
Tuba = Tuba
Vocal, Vox, Voice = Vocal
Gtr, Guitar, Gt = Guitar
Pno, Piano, Keys, Keyboard, Pf = Piano
Vibes, Vibraphone, Vib = Vibes
Bass, Bs, Upright Bass, String Bass, Electric Bass, Bass Gtr, Bass Guitar, Ebass = Bass
Drums, Dr, Drm, Drum Set, Drumset, Kit = Drums
Perc, Percussion, Aux Perc = Percussion`;
  const DEFAULT = { id: 'band', name: 'Big band (standard)', text: DEFAULT_TEXT, builtin: true };
  let keys = [], active = 'band', listeners = [];

  function load() {
    try {
      keys = JSON.parse(localStorage.getItem('pc:keys') || '[]');
      active = localStorage.getItem('pc:activeKey') || 'band';
    } catch (e) { keys = []; }
    if (!keys.find(k => k.id === 'band')) keys.unshift({ ...DEFAULT });
    if (!keys.find(k => k.id === active)) active = 'band';
  }
  function save() {
    try { localStorage.setItem('pc:keys', JSON.stringify(keys)); localStorage.setItem('pc:activeKey', active); } catch (e) {}
  }
  const cur = () => keys.find(k => k.id === active) || keys[0];

  function norm(s) { return ' ' + s.toLowerCase().replace(/\.pdf$/i, '').replace(/[♭]/g, 'b').replace(/[^a-z0-9]+/g, ' ').replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2').trim().replace(/\b(in )?[a-g](b|flat|sharp)?(?= )/g, m => /^in |b$|flat|sharp/.test(m) ? '' : m).replace(/ +/g, ' ') + ' '; }

  function parse(text) {
    const rows = [];
    (text || '').split(/\r?\n/).forEach(line => {
      line = line.trim(); if (!line || line.startsWith('#')) return;
      let codes, name;
      const eq = line.lastIndexOf('=');
      if (eq >= 0) { codes = line.slice(0, eq); name = line.slice(eq + 1).trim(); }
      else { codes = line; name = line.split(',')[0].trim(); }
      const list = codes.split(',').map(c => c.trim()).filter(Boolean);
      if (name && !list.some(c => c.toLowerCase() === name.toLowerCase())) list.push(name);
      if (!name || !list.length) return;
      rows.push({ name, order: rows.length, codes: list, normCodes: list.map(norm) });
    });
    return rows;
  }
  function rows() { return parse(cur().text); }

  // Best (longest) code found in the file name, as a whole word.
  function match(filename) {
    const n = norm(filename); let best = null;
    rows().forEach(r => r.normCodes.forEach(c => {
      if (c.trim() && n.includes(c) && (!best || c.length > best.len)) best = { name: r.name, order: r.order, len: c.length };
    }));
    return best;
  }
  // A whole name that is a code ("AS1") → its part name ("Alto 1").
  function translate(name) {
    const n = norm(name); 
    for (const r of rows()) if (r.normCodes.includes(n)) return r.name;
    return name;
  }
  function names() { return rows().map(r => r.name); }

  function emit() { save(); listeners.forEach(f => f()); }
  function onChange(f) { listeners.push(f); }

  function mount(el) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    el.innerHTML = `<details class="options keypanel">
      <summary>🔑 Name key: <b class="kname"></b> <span class="hint">Tap to see or change how codes become part names</span></summary>
      <div class="krow">
        <select class="ksel" aria-label="Pick a name key"></select>
        <button type="button" data-k="new">＋ New key</button>
        <button type="button" data-k="dup">Copy this key</button>
        <button type="button" data-k="ren">Rename</button>
        <button type="button" data-k="del">Delete</button>
      </div>
      <p class="hint" style="margin:6px 0">One part per line, in score order. Put the codes that can show up in file names first, separated by commas, then <b>=</b> and the name you want. <code>AS1, Alt Sax 1, Alto 1 = Alto 1</code>. Lines are matched as whole words, and the longest match wins, so <i>Bass Trombone</i> beats <i>Bass</i>. Saved in this browser.</p>
      <textarea class="ktext" spellcheck="false" style="min-height:220px"></textarea>
      <div class="krow"><span class="hint kmsg"></span><button type="button" data-k="reset" class="kreset">Reset to the standard big band key</button></div>
    </details>`;
    const sel = el.querySelector('.ksel'), ta = el.querySelector('.ktext');
    function draw() {
      sel.innerHTML = keys.map(k => `<option value="${esc(k.id)}"${k.id === active ? ' selected' : ''}>${esc(k.name)}</option>`).join('');
      el.querySelector('.kname').textContent = cur().name;
      ta.value = cur().text;
      el.querySelector('[data-k=del]').disabled = cur().id === 'band';
      el.querySelector('.kreset').hidden = cur().id !== 'band';
      el.querySelector('.kmsg').textContent = `${rows().length} parts in this key.`;
    }
    let t;
    ta.addEventListener('input', () => { cur().text = ta.value; el.querySelector('.kmsg').textContent = `${rows().length} parts in this key.`; clearTimeout(t); t = setTimeout(emit, 300); });
    sel.addEventListener('change', () => { active = sel.value; draw(); emit(); });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'new' || k === 'dup') {
        const name = prompt('Name for the new key (like a publisher, a band or a song):', k === 'dup' ? cur().name + ' (copy)' : '');
        if (!name || !name.trim()) return;
        const nk = { id: 'k' + Date.now(), name: name.trim(), text: k === 'dup' ? cur().text : 'Score = Score\n' };
        keys.push(nk); active = nk.id;
      } else if (k === 'ren') {
        const name = prompt('New name for this key:', cur().name); if (!name || !name.trim()) return;
        cur().name = name.trim();
      } else if (k === 'del') {
        if (cur().id === 'band' || !confirm(`Delete the key "${cur().name}"?`)) return;
        keys = keys.filter(x => x.id !== active); active = 'band';
      } else if (k === 'reset') {
        if (!confirm('Put the standard big band key back? Your changes to it will be lost.')) return;
        cur().text = DEFAULT_TEXT;
      }
      draw(); emit();
    });
    draw();
  }

  load();
  return { match, translate, names, rows, mount, onChange, current: () => cur() };
})();
