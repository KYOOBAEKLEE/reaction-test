// 반응속도 테스트 계산 — 확인일 2026-12-08. 기준값은 해마다 바뀌지 않는다(출처는 페이지 아래 박스).
var MIN_VALID = 100;   // 100ms 미만은 미리 누른 '예측 반응'으로 무효(연구 관행, 기준은 연구마다 다름)
var MAX_VALID = 2000;  // 2초 넘게 걸리면 딴짓으로 보고 무효
var WAIT_MIN = 1500, WAIT_MAX = 4500; // 신호 전 무작위 대기(ms) — 리듬으로 맞히지 못하게

// rnd는 0 이상 1 미만(Math.random). 대기시간은 WAIT_MIN 이상 WAIT_MAX 미만
function waitMs(rnd) { return WAIT_MIN + Math.floor(rnd * (WAIT_MAX - WAIT_MIN)); }

// 한 번 누른 결과 판정: 신호 전이면 early, 100ms 미만 anticipation, 2초 초과 slow, 나머지 ok
function judge(signalAt, pressAt) {
  if (signalAt == null || pressAt < signalAt) return { kind: 'early' };
  var ms = Math.round(pressAt - signalAt);
  if (ms < MIN_VALID) return { kind: 'anticipation', ms: ms };
  if (ms > MAX_VALID) return { kind: 'slow', ms: ms };
  return { kind: 'ok', ms: ms };
}

function stats(xs) {
  if (!xs.length) return null;
  var s = xs.slice().sort(function (a, b) { return a - b; }), n = s.length;
  var mean = s.reduce(function (a, b) { return a + b; }, 0) / n;
  var median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  var sd = Math.sqrt(s.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / n);
  return { n: n, mean: Math.round(mean), median: Math.round(median), best: s[0], worst: s[n - 1], sd: Math.round(sd) };
}

// 참고 구간(시각, 웹 측정 기준). 280ms = Human Benchmark 8,100만 명 평균(Xu·Claypool 2025 인용)
var BANDS = [[200, '매우 빠름', '게이머·운동선수 상위권 수준'], [240, '빠름', '게이머 연구 평균(약 220ms) 근처'], [300, '보통', '온라인 측정 평균(약 280ms) 근처'], [350, '조금 느림', '기기 지연이 큰 폰·무선 마우스면 흔한 값'], [Infinity, '느림', '피곤하거나 기기 지연이 클 수 있음']];
// 청각은 시각보다 약 30ms 빠른 게 보통(실험실 빛 약 190ms·소리 약 160ms, Welford — Jain 2015 인용) → 같은 표에 30ms 더해 비교
function band(ms, mode) {
  var x = mode === 'audio' ? ms + 30 : ms;
  for (var i = 0; i < BANDS.length; i++) if (x < BANDS[i][0]) return { label: BANDS[i][1], note: BANDS[i][2] };
}

// 본문 표용 단순 등속 계산: 이동 거리(m) = km/h ÷ 3.6 × 초, 도달 시간(초) = m ÷ (km/h ÷ 3.6)
function travel(kmh, sec) { return kmh / 3.6 * sec; }
function arrive(m, kmh) { return m / (kmh / 3.6); }
if (typeof module !== 'undefined') module.exports = { waitMs: waitMs, judge: judge, stats: stats, band: band, travel: travel, arrive: arrive };

if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  var a = require('assert');
  a.strictEqual(waitMs(0), 1500); a.strictEqual(waitMs(0.999999), 4499); a.strictEqual(waitMs(0.5), 3000);
  a.deepStrictEqual(judge(null, 500), { kind: 'early' });
  a.deepStrictEqual(judge(1000, 999), { kind: 'early' });
  a.deepStrictEqual(judge(1000, 1099.4), { kind: 'anticipation', ms: 99 });
  a.deepStrictEqual(judge(1000, 1100), { kind: 'ok', ms: 100 });
  a.deepStrictEqual(judge(1000, 1273.6), { kind: 'ok', ms: 274 });
  a.deepStrictEqual(judge(1000, 3000), { kind: 'ok', ms: 2000 });
  a.deepStrictEqual(judge(1000, 3001), { kind: 'slow', ms: 2001 });
  var s = stats([250, 210, 300, 230, 260]);
  a.deepStrictEqual(s, { n: 5, mean: 250, median: 250, best: 210, worst: 300, sd: 30 });
  a.strictEqual(stats([200, 300]).median, 250); a.strictEqual(stats([]), null);
  a.strictEqual(band(199).label, '매우 빠름'); a.strictEqual(band(200).label, '빠름'); a.strictEqual(band(280).label, '보통');
  a.strictEqual(band(320).label, '조금 느림'); a.strictEqual(band(400).label, '느림');
  a.strictEqual(band(250, 'audio').label, '보통'); a.strictEqual(band(165, 'audio').label, '매우 빠름');
  // 본문 예시 3개(평균·중앙값·최고·표준편차·판정)
  var e1 = stats([312, 289, 274, 301, 268]); a.strictEqual(e1.mean, 289); a.strictEqual(e1.median, 289); a.strictEqual(e1.best, 268); a.strictEqual(band(e1.median).label, '보통');
  var e2 = stats([215, 198, 226, 207, 233]); a.strictEqual(e2.mean, 216); a.strictEqual(e2.best, 198); a.strictEqual(e2.sd, 13); a.strictEqual(band(e2.median).label, '빠름');
  var e3 = stats([186, 179, 201, 175, 192]); a.strictEqual(e3.mean, 187); a.strictEqual(band(e3.mean, 'audio').label, '빠름');
  // 본문 '0.1초가 만드는 차이' 표(2026-12-27)
  a.ok(Math.abs(60.5 * 0.3048 - 18.44) < 0.001); // 60피트 6인치
  [[130, '0.51', '0.23'], [140, '0.47', '0.19'], [150, '0.44', '0.16'], [160, '0.41', '0.13']].forEach(function (t) { var s = arrive(18.44, t[0]); a.strictEqual(s.toFixed(2), t[1]); a.strictEqual((s - 0.28).toFixed(2), t[2]); });
  [[30, '2.3', '8.3'], [50, '3.9', '13.9'], [80, '6.2', '22.2'], [100, '7.8', '27.8']].forEach(function (t) { a.strictEqual(travel(t[0], 0.28).toFixed(1), t[1]); a.strictEqual(travel(t[0], 1).toFixed(1), t[2]); });
  a.strictEqual(travel(100, 0.25).toFixed(1), '6.9'); a.strictEqual(Math.round(280 / (1000 / 60)), 17); a.strictEqual(Math.round(220 / (1000 / 60)), 13); a.strictEqual((1000 / 60).toFixed(1), '16.7');
  console.log('ok 반응속도 계산 검증 통과');
}
