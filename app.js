{
  const R = window.Rhyme;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EXAMPLES = ['밤하늘', '시간이 없어', '돈을 벌어', '사랑', '내 꿈을 향해', 'ㅏㅏㅣ', '같이 가자'];

  let words = [], P = [], keyIndex = new Map(), ready = false;
  let shown = 40, lastRes = [], lastQuery = null;

  $('ex').insertAdjacentHTML('beforeend', EXAMPLES.map(e => `<button class="chip" type="button" data-q="${esc(e)}">${esc(e)}</button>`).join(''));
  $('ex').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { $('q').value = b.dataset.q; run(); } });

  async function load() {
    try {
      const res = await fetch('words.json');
      const reader = res.body.getReader();
      const chunks = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        $('load').textContent = `단어 목록을 불러오는 중입니다… ${Math.round(got / 1024)} KB`;
      }
      const text = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
      words = JSON.parse(text);
    } catch (err) {
      $('load').textContent = '단어 목록을 불러오지 못했습니다. 새로고침해 주세요.';
      return;
    }
    P = words.map(w => R.pronounce(w));
    const PARTICLE = new Set('은 는 이 가 을 를 의 에 와 과 도 만 로 으 아 어 야 요 죠 지 네 군 걸 게 고 다 며 면 서 나 랑 께 엔 앤'.split(' '));
    P.forEach((p, i) => {
      const w = words[i];
      if (p.length > 5) return;
      if (p.length === 1 && (i > 1500 || PARTICLE.has(w))) return;    // 한 글자는 자주 쓰는 실사만
      if (p.length > 1 && new Set(w).size === 1) return;              // 아아, 자자 같은 반복 제외
      const k = R.baseKey(p, 0, p.length);
      if (!keyIndex.has(k)) keyIndex.set(k, []);
      keyIndex.get(k).push(i);
    });
    ready = true;
    $('load').textContent = `단어 ${words.length.toLocaleString('ko-KR')}개 준비됨`;
    run();
  }

  function opts() {
    return { coda: $('coda').checked, sameEnd: $('sameEnd').checked, minLen: +$('minLen').value, lenF: +$('lenF').value };
  }

  function drawSyllables(q, qp, isPattern) {
    let html = '';
    if (isPattern) {
      html = qp.map(x => `<div class="s"><b>${x.v}</b><i>모음</i><div class="j"><em class="v">${x.v}</em></div></div>`).join('');
    } else {
      const d = R.decompose(q);
      html = d.map((x, i) => {
        const p = qp[i];
        const pron = R.compose(p.c, p.v, p.f);
        return (x.sp ? '<div class="s gap"></div>' : '') +
          `<div class="s"><b>${esc(x.ch)}</b><i>[${esc(pron)}]</i><div class="j"><em>${p.c === 'ㅇ' ? '·' : p.c}</em><em class="v">${p.v}</em><em>${p.f || '·'}</em></div></div>`;
      }).join('');
    }
    $('syl').innerHTML = html;
    const pat = qp.map(x => x.base).join('');
    $('pat').innerHTML = qp.length ? `모음 패턴 <strong>${esc(pat)}</strong> · 발음 [${esc(isPattern ? pat : R.pronText(qp))}]` : '';
  }

  function sameEndCount(qs, w) {
    let n = 0;
    while (n < qs.length && n < w.length && qs[qs.length - 1 - n] === w[w.length - 1 - n]) n++;
    return n;
  }

  function run() {
    const q = $('q').value.trim();
    const pattern = R.patternFromJamo(q);
    const qp = pattern || R.pronounce(q);
    drawSyllables(q, qp, !!pattern);
    if (!ready) return;
    if (!qp.length) { $('words').innerHTML = '<li class="empty">한글 단어나 모음(ㅏ, ㅗ…)을 넣어 주세요.</li>'; $('combos').innerHTML = ''; $('cnt').textContent = ''; $('more').hidden = true; return; }
    const o = opts();
    const qs = q.replace(/[^가-힣]/g, '');
    const qWords = new Set(q.split(/\s+/));
    const need = o.minLen || Math.min(2, qp.length);
    const res = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i], p = P[i];
      if (w === qs || qWords.has(w) || (qs.length > 1 && w.endsWith(qs))) continue;
      if (o.lenF && (o.lenF === 5 ? p.length < 5 : p.length !== o.lenF)) continue;
      if (qp.length > 1 && p.length < 2) continue;
      const r = R.compare(qp, p, { coda: o.coda, vowelOnly: !!pattern });
      if (r.len < need) continue;
      const same = pattern ? 0 : sameEndCount(qs, w);
      if (o.sameEnd && same > 0) continue;
      const score = r.score + Math.log10(words.length / (i + 1)) * 0.08 - same * 0.15;
      res.push({ w, p, len: r.len, score, hit: r.hit });
    }
    res.sort((a, b) => b.len - a.len || b.score - a.score);
    lastRes = res; shown = 40; lastQuery = { qp, pattern: !!pattern, qWords };
    $('cnt').textContent = res.length ? `${res.length.toLocaleString('ko-KR')}개 찾음` : '';
    drawWords();
    drawCombos();
  }

  // 라임이 맞는 음절만 강조색으로, 앞에서부터 차례로 튀어나오게 합니다
  function wordHTML(w, hit, row) {
    const hs = new Set(hit); let k = 0;
    return [...w].map((ch, i) => hs.has(i) ? `<mark style="--d:${Math.min(row, 12) * 30 + (k++) * 70}ms">${esc(ch)}</mark>` : esc(ch)).join('');
  }

  function drawWords() {
    if (!lastRes.length) {
      $('words').innerHTML = '<li class="empty">맞는 단어가 없습니다. 최소 맞는 음절을 줄이거나 받침 맞추기를 꺼 보세요.</li>';
      $('more').hidden = true; return;
    }
    $('words').innerHTML = lastRes.slice(0, shown).map((r, i) =>
      `<li><button type="button" data-add="${esc(r.w)}"><span><span class="w">${wordHTML(r.w, r.hit, i)}</span><span class="pr">[${esc(R.pronText(r.p))}]</span></span><span class="n"><strong>${r.len}</strong>음절</span></button></li>`
    ).join('');
    $('more').hidden = lastRes.length <= shown;
  }

  // 두 단어를 이어 붙여 입력의 모음 패턴 전체를 맞추는 구절을 만듭니다
  function drawCombos() {
    const { qp, pattern, qWords } = lastQuery;
    const N = Math.min(qp.length, 6);
    if (N < 2) { $('combos').innerHTML = '<li class="empty">두 음절 이상이면 구절 조합을 만듭니다.</li>'; return; }
    const target = qp.slice(-N);
    const o = opts();
    const pick = list => list[Math.floor(Math.random() ** 2 * Math.min(list.length, 200))];
    const seen = new Set(), out = [];
    for (let s = 1; s < N; s++) {
      const A = keyIndex.get(R.baseKey(target, 0, s)), B = keyIndex.get(R.baseKey(target, s, N));
      if (!A || !B) continue;
      const tries = s === 1 || s === N - 1 ? 25 : 60;
      for (let t = 0; t < tries; t++) {
        const ia = pick(A), ib = pick(B), a = words[ia], b = words[ib];
        const phrase = a + ' ' + b;
        if (a === b || qWords.has(a) || qWords.has(b) || seen.has(phrase)) continue;
        seen.add(phrase);
        const p = R.pronounce(phrase);
        const r = R.compare(target, p, { coda: o.coda, vowelOnly: pattern });
        if (r.len < N) continue;
        const freq = -(Math.log10(ia + 10) + Math.log10(ib + 10)) * 0.06;
        out.push({ phrase, p, score: r.score + freq + Math.random() * 0.2, hit: r.hit });
      }
    }
    out.sort((x, y) => y.score - x.score);
    if (!out.length) { $('combos').innerHTML = '<li class="empty">이 모음 패턴으로는 조합을 만들지 못했습니다. 받침 맞추기를 꺼 보세요.</li>'; return; }
    $('combos').innerHTML = out.slice(0, 16).map((c, row) => {
      const hs = new Set(c.hit); let k = 0, m = 0;
      const html = [...c.phrase].map(ch => ch === ' ' ? ' ' : (hs.has(k++) ? `<mark style="--d:${Math.min(row, 12) * 30 + (m++) * 70}ms">${esc(ch)}</mark>` : esc(ch))).join('');
      return `<li><button type="button" data-add="${esc(c.phrase)}"><span><span class="w">${html}</span><span class="pr">[${esc(R.pronText(c.p))}]</span></span><span class="n"><strong>${N}</strong>음절</span></button></li>`;
    }).join('');
  }

  // 가사 메모: 이 브라우저의 저장소에만 둡니다
  const MEMO_KEY = 'korean-rhyme-memo';
  try { $('memo').value = localStorage.getItem(MEMO_KEY) || ''; } catch (e) {}
  const saveMemo = () => { try { localStorage.setItem(MEMO_KEY, $('memo').value); } catch (e) {} };
  $('memo').addEventListener('input', saveMemo);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const m = $('memo');
    m.value = (m.value && !m.value.endsWith('\n') ? m.value + '\n' : m.value) + b.dataset.add;
    saveMemo();
    $('copied').textContent = `"${b.dataset.add}" 추가함`;
  });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('memo').value); $('copied').textContent = '복사했습니다'; }
    catch (e) { $('memo').select(); $('copied').textContent = '복사가 막혀 있어 전체 선택해 두었습니다'; }
  });
  $('clear').addEventListener('click', () => { $('memo').value = ''; saveMemo(); $('copied').textContent = ''; });

  $('f').addEventListener('submit', e => { e.preventDefault(); run(); });
  let timer;
  $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); });
  for (const id of ['coda', 'sameEnd', 'minLen', 'lenF']) $(id).addEventListener('change', run);
  $('more').addEventListener('click', () => { shown += 40; drawWords(); });
  $('regen').addEventListener('click', () => { if (lastQuery) drawCombos(); });

  addEventListener('claude:export', e => e.detail.setRows('#words', lastRes.slice(0, 200).map(r => ({ 후보: r.w, 발음: R.pronText(r.p), '맞는 음절': r.len }))));

  run();
  load();
}
