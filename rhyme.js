// 한국어 라임 엔진: 음절 분해 → 발음 변환 → 모음·받침 비교
// 발음 규칙은 표준 발음법의 주요 규칙(연음, 겹받침, ㅎ 축약·탈락, 구개음화,
// 받침 대표음, 비음화, 유음화, 경음화)을 단순화해 직접 구현했습니다.
(function (root) {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const CLUSTER = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };
  // 자음 앞·말끝에서 겹받침이 남기는 소리
  const CLUSTER_KEEP = { 'ㄳ': 'ㄱ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ', 'ㄺ': 'ㄱ', 'ㄻ': 'ㅁ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㄿ': 'ㅂ', 'ㅀ': 'ㄹ', 'ㅄ': 'ㅂ' };
  const NEUTRAL = { 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ', 'ㅍ': 'ㅂ' };
  const ASP = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅂ': 'ㅍ', 'ㅈ': 'ㅊ' };
  const TENSE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };
  const NASAL = { 'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ' };

  // 느슨한 비교용 기본 모음(반모음 ㅣ/ㅗ/ㅜ 를 떼어 냄)
  const BASE = { 'ㅏ': 'ㅏ', 'ㅑ': 'ㅏ', 'ㅘ': 'ㅏ', 'ㅐ': 'ㅔ', 'ㅔ': 'ㅔ', 'ㅒ': 'ㅔ', 'ㅖ': 'ㅔ', 'ㅙ': 'ㅔ', 'ㅞ': 'ㅔ', 'ㅚ': 'ㅔ', 'ㅓ': 'ㅓ', 'ㅕ': 'ㅓ', 'ㅝ': 'ㅓ', 'ㅗ': 'ㅗ', 'ㅛ': 'ㅗ', 'ㅜ': 'ㅜ', 'ㅠ': 'ㅜ', 'ㅡ': 'ㅡ', 'ㅢ': 'ㅣ', 'ㅣ': 'ㅣ', 'ㅟ': 'ㅣ' };
  // 엄격 비교용: 요즘 발음에서 구별하지 않는 ㅐ/ㅔ, ㅒ/ㅖ, ㅙ/ㅞ/ㅚ 는 합침
  const STRICT = { 'ㅐ': 'ㅔ', 'ㅒ': 'ㅖ', 'ㅙ': 'ㅞ', 'ㅚ': 'ㅞ' };
  // 귀로 들으면 꽤 가까운 모음 쌍
  const NEAR = new Set(['ㅓㅗ', 'ㅗㅓ', 'ㅡㅜ', 'ㅜㅡ', 'ㅡㅓ', 'ㅓㅡ', 'ㅔㅣ', 'ㅣㅔ', 'ㅡㅣ', 'ㅣㅡ']);

  function decompose(text) {
    const out = [];
    let gap = false;
    for (const ch of text) {
      const code = ch.charCodeAt(0) - 0xac00;
      if (code >= 0 && code < 11172) {
        out.push({ ch, sp: gap && out.length > 0, c: CHO[Math.floor(code / 588)], v: JUNG[Math.floor((code % 588) / 28)], f: JONG[code % 28] });
        gap = false;
      } else gap = true;
    }
    return out;
  }

  function compose(c, v, f) {
    const i = CHO.indexOf(c), j = JUNG.indexOf(v), k = JONG.indexOf(f || '');
    if (i < 0 || j < 0 || k < 0) return '?';
    return String.fromCharCode(0xac00 + i * 588 + j * 28 + k);
  }

  // 표기 → 발음. 띄어쓰기는 무시하고 한 호흡으로 이어 읽는다고 봅니다(랩 발성 기준).
  function pronounce(text) {
    const s = decompose(text).map(x => ({ c: x.c, v: x.v, f: x.f, sp: x.sp }));
    for (let i = 0; i < s.length; i++) {
      const cur = s[i], nx = s[i + 1];
      let f = cur.f;
      if (!nx) { // 말끝
        if (CLUSTER_KEEP[f]) f = CLUSTER_KEEP[f];
        cur.f = NEUTRAL[f] || f;
        break;
      }
      if (nx.c === 'ㅇ' && nx.sp) { // 띄어 쓴 말 사이: 대표음으로 바꾼 뒤 이어 읽음(옷 입고→오딥꼬)
        if (f === 'ㅎ') { cur.f = ''; continue; }
        if (CLUSTER_KEEP[f]) f = CLUSTER_KEEP[f];
        f = NEUTRAL[f] || f;
        if (f && f !== 'ㅇ') { cur.f = ''; nx.c = f; } else cur.f = f;
        continue;
      }
      if (nx.c === 'ㅇ') { // 다음 음절이 모음으로 시작: 연음
        if (CLUSTER[f]) {
          let [a, b] = CLUSTER[f];
          if (b === 'ㅎ') { cur.f = ''; nx.c = a; } // 않아→아나
          else { cur.f = a; nx.c = b === 'ㅅ' ? 'ㅆ' : b; } // 없어→업써, 앉아→안자
        } else if (f === 'ㅎ') { cur.f = ''; } // 좋아→조아
        else if (f && f !== 'ㅇ') {
          let m = f;
          if (nx.v === 'ㅣ' && (f === 'ㄷ' || f === 'ㅌ')) m = f === 'ㄷ' ? 'ㅈ' : 'ㅊ'; // 같이→가치
          cur.f = ''; nx.c = m;
        }
        continue;
      }
      // 다음 음절이 자음으로 시작
      let h = false;
      if (f === 'ㅎ') { h = true; f = ''; }
      else if (f === 'ㄶ') { h = true; f = 'ㄴ'; }
      else if (f === 'ㅀ') { h = true; f = 'ㄹ'; }
      if (h) {
        if (ASP[nx.c]) nx.c = ASP[nx.c];          // 좋고→조코
        else if (nx.c === 'ㅅ') nx.c = 'ㅆ';       // 좋소→조쏘
        else if (nx.c === 'ㄴ' && !f) f = 'ㄴ';    // 놓는→논는
        cur.f = f;
      } else {
        if (f === 'ㄺ' && nx.c === 'ㄱ') { f = 'ㄹ'; nx.c = 'ㄲ'; }  // 맑게→말께
        else if ((f === 'ㄼ' || f === 'ㄾ') && TENSE[nx.c]) { f = 'ㄹ'; nx.c = TENSE[nx.c]; } // 넓고→널꼬
        else if (CLUSTER_KEEP[f]) f = CLUSTER_KEEP[f];
        if (nx.c === 'ㅎ' && f) { // 거센소리 되기: 축하→추카
          const base = f === 'ㅈ' || f === 'ㅊ' ? 'ㅈ' : (NEUTRAL[f] || f);
          if (ASP[base]) { nx.c = ASP[base]; f = ''; }
        }
        f = NEUTRAL[f] || f;
        cur.f = f;
      }
      // 자음끼리 만나는 동화
      f = cur.f;
      if ((nx.c === 'ㄴ' || nx.c === 'ㅁ') && NASAL[f]) cur.f = NASAL[f];          // 국물→궁물
      else if (nx.c === 'ㄹ') {
        if (f === 'ㄴ') cur.f = 'ㄹ';                                               // 신라→실라
        else if (f === 'ㅁ' || f === 'ㅇ') nx.c = 'ㄴ';                             // 음료→음뇨
        else if (NASAL[f]) { cur.f = NASAL[f]; nx.c = 'ㄴ'; }                       // 협력→혐녁
      } else if (f === 'ㄹ' && nx.c === 'ㄴ') nx.c = 'ㄹ';                          // 칼날→칼랄
      else if (NASAL[f] && TENSE[nx.c]) nx.c = TENSE[nx.c];                         // 학교→학꾜
    }
    // ㅢ: 자음 뒤에서는 ㅣ, ㅖ: ㅇ·ㄹ 외 자음 뒤에서는 ㅔ (표준 발음법 제5항)
    for (const x of s) {
      if (x.v === 'ㅢ' && x.c !== 'ㅇ') x.v = 'ㅣ';
      if (x.v === 'ㅖ' && x.c !== 'ㅇ' && x.c !== 'ㄹ') x.v = 'ㅔ';
    }
    return s.map(x => ({ c: x.c, v: x.v, f: x.f, strict: STRICT[x.v] || x.v, base: BASE[x.v] }));
  }

  function pronText(p) { return p.map(x => compose(x.c, x.v, x.f)).join(''); }

  const STOP = new Set(['ㄱ', 'ㄷ', 'ㅂ']), NAS = new Set(['ㄴ', 'ㅁ', 'ㅇ']);
  function vowelScore(a, b) {
    if (a.strict === b.strict) return 1;
    if (a.base === b.base) return 0.85;
    if (NEAR.has(a.base + b.base)) return 0.35;
    return 0;
  }
  function codaScore(a, b) {
    if (a === b) return 1;
    if (STOP.has(a) && STOP.has(b)) return 0.6;
    if (NAS.has(a) && NAS.has(b)) return 0.6;
    if ((a === '' && b === 'ㄹ') || (a === 'ㄹ' && b === '')) return 0.2;
    return 0;
  }

  // 끝에서부터 맞춰 보는 다음절 라임 점수
  // opts.coda: true 면 받침 소리 계열까지 맞아야 연속으로 셈
  // opts.vowelOnly: 모음 패턴 검색(받침·초성 무시)
  function compare(q, c, opts) {
    opts = opts || {};
    const K = Math.min(q.length, c.length);
    let len = 0, score = 0;
    const hit = [];
    for (let k = 1; k <= K; k++) {
      const a = q[q.length - k], b = c[c.length - k];
      const v = vowelScore(a, b);
      const cd = opts.vowelOnly ? 1 : codaScore(a.f, b.f);
      const on = !opts.vowelOnly && a.c === b.c && a.c !== 'ㅇ' ? 1 : 0;
      const ok = v >= 0.85 && (!opts.coda || cd >= 0.6);
      if (!ok) {
        if (len === 0 && v > 0) score += v * 0.3 + cd * 0.1; // 마지막 음절만 비슷한 경우 약한 점수
        break;
      }
      len++;
      hit.push(c.length - k);
      score += v * 1 + cd * (opts.vowelOnly ? 0 : 0.45) + on * 0.12;
    }
    return { len, score, hit };
  }

  // 모음 패턴만 입력된 경우(예: "ㅏㅏㅣ") 가상 음절 열을 만듭니다
  function patternFromJamo(text) {
    const vs = [...text].filter(ch => JUNG.includes(ch));
    if (!vs.length || vs.length !== [...text.replace(/[\s\-·.,]/g, '')].length) return null;
    return vs.map(v => ({ c: 'ㅇ', v, f: '', strict: STRICT[v] || v, base: BASE[v] }));
  }

  function baseKey(p, from, to) {
    let k = '';
    for (let i = from; i < to; i++) k += p[i].base;
    return k;
  }

  const api = { CHO, JUNG, JONG, decompose, compose, pronounce, pronText, compare, vowelScore, codaScore, patternFromJamo, baseKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rhyme = api;
})(typeof window !== 'undefined' ? window : globalThis);
