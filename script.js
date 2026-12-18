'use strict';
/* ===== Helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t.h); t.h = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ===== Theme (dark mode, remembers choice) ===== */
const body = document.body;
body.classList.toggle('dark', store.get('wp-theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') === 'dark');
const themeBtn = $('#theme');
const syncTheme = () => { if (themeBtn) themeBtn.textContent = body.classList.contains('dark') ? '☀️' : '🌙'; };
syncTheme();
if (themeBtn) themeBtn.onclick = () => {
  body.classList.toggle('dark');
  store.set('wp-theme', body.classList.contains('dark') ? 'dark' : 'light');
  syncTheme();
  if (chartEl) drawChart(currentChart);
};

/* ===== Navigation, progress bar, back-to-top, share ===== */
const menuBtn = $('.menu-btn'), menu = $('.site-header ul');
if (menuBtn) menuBtn.onclick = () => menuBtn.setAttribute('aria-expanded', menu.classList.toggle('open'));
const bar = document.createElement('div'); bar.id = 'bar'; body.appendChild(bar);
const topBtn = document.createElement('button'); topBtn.id = 'top'; topBtn.textContent = '↑'; topBtn.setAttribute('aria-label', 'Back to top'); body.appendChild(topBtn);
topBtn.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
  topBtn.style.display = scrollY > 400 ? 'block' : 'none';
});
$$('[data-share]').forEach(b => b.onclick = async () => {
  try {
    if (navigator.share) await navigator.share({ title: document.title, url: location.href });
    else { await navigator.clipboard.writeText(location.href); toast('Link copied to clipboard'); }
  } catch (e) {}
});

/* ===== Scroll effects: reveal, counters, animated bars ===== */
function count(el) {
  const t = +el.dataset.count, dec = t % 1 ? 1 : 0; let n = 0;
  const id = setInterval(() => { n += t / 50; if (n >= t) { n = t; clearInterval(id); } el.textContent = n.toFixed(dec); }, 20);
}
const io = new IntersectionObserver(items => items.forEach(i => {
  if (!i.isIntersecting) return;
  const el = i.target;
  el.classList.add('show');
  if (el.dataset.count) count(el);
  if (el.dataset.w) el.style.width = el.dataset.w + '%';
  io.unobserve(el);
}), { threshold: 0.2 });
$$('.card,.stat,details,.flip').forEach(el => el.classList.add('reveal'));
$$('.reveal,[data-count],[data-w]').forEach(el => io.observe(el));

/* ===== Home: myth vs fact cards, newsletter ===== */
$$('.flip').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.classList.toggle('on')));
const news = $('#news');
if (news) news.onsubmit = e => {
  e.preventDefault();
  const mail = $('#email').value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast('Please enter a valid email address.');
  store.set('subs', [...store.get('subs', []), mail]); news.reset();
  toast('Thanks for subscribing! (Demo: saved in your browser only)');
};

/* ===== Effects: temperature explorer, impact tabs, glacier compare, charts ===== */
const slider = $('#temp');
if (slider) {
  const impacts = [
    [3, 'Widespread crop failures, much higher seas, and regions too hot to work outdoors safely.'],
    [2, 'Over 99% of coral reefs are lost and the Arctic is ice-free in summer about once a decade. Many more people face water shortage.'],
    [1.5, 'Coral reefs decline sharply (70-90% lost). The Arctic is ice-free in summer about once a century.'],
    [1, 'Today we are at about 1.2°C. Heatwaves, floods and wildfires are already more frequent.']
  ];
  const show = () => {
    const v = +slider.value;
    $('#tempOut').textContent = '+' + v + '°C';
    $('#tempText').textContent = impacts.find(x => v >= x[0])[1];
  };
  slider.oninput = show; show();
}
$$('[role=tab]').forEach(t => t.onclick = () => {
  $$('[role=tab]').forEach(x => x.setAttribute('aria-selected', x === t));
  $$('[role=tabpanel]').forEach(p => p.hidden = p.id !== t.getAttribute('aria-controls'));
});
const cmp = $('#cmp');
if (cmp) cmp.oninput = () => {
  $('.compare .after').style.clipPath = 'inset(0 0 0 ' + cmp.value + '%)';
  $('.compare .line').style.left = cmp.value + '%';
};
const chartData = {
  temp: { label: 'Global temperature change (°C vs 1951-1980)', x: [1900, 1920, 1940, 1960, 1980, 2000, 2010, 2020, 2023], y: [-0.09, -0.27, 0.09, -0.03, 0.26, 0.39, 0.72, 1.0, 1.17], note: 'Approximate values based on NASA GISS data.' },
  co2: { label: 'Atmospheric CO₂ (ppm)', x: [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024], y: [317, 326, 339, 354, 369, 390, 414, 422], note: 'Approximate values based on NOAA Mauna Loa data.' }
};
let currentChart = 'temp';
const chartEl = $('#chart');
function drawChart(key) {
  currentChart = key;
  const d = chartData[key], c = chartEl.getContext('2d'), W = chartEl.width, H = chartEl.height, p = 55;
  const lo = Math.min(...d.y), hi = Math.max(...d.y), x0 = d.x[0], x1 = d.x[d.x.length - 1];
  const px = v => p + (W - 2 * p) * (v - x0) / (x1 - x0), py = v => H - p - (H - 2 * p) * (v - lo) / (hi - lo);
  const ink = getComputedStyle(body).color;
  c.clearRect(0, 0, W, H); c.fillStyle = ink; c.strokeStyle = ink; c.font = '14px sans-serif'; c.lineWidth = 1;
  c.globalAlpha = 0.4; c.beginPath(); c.moveTo(p, 30); c.lineTo(p, H - p); c.lineTo(W - 20, H - p); c.stroke(); c.globalAlpha = 1;
  d.x.forEach(v => c.fillText(v, px(v) - 16, H - p + 22));
  c.fillText(hi, 8, py(hi) + 4); c.fillText(lo, 8, py(lo) + 4); c.fillText(d.label, p + 8, 22);
  c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.beginPath();
  d.y.forEach((v, i) => i ? c.lineTo(px(d.x[i]), py(v)) : c.moveTo(px(d.x[i]), py(v))); c.stroke();
  c.fillStyle = '#e4572e'; d.y.forEach((v, i) => { c.beginPath(); c.arc(px(d.x[i]), py(v), 5, 0, 7); c.fill(); });
  $('#chartNote').textContent = d.note;
  $$('[data-chart]').forEach(b => b.setAttribute('aria-selected', b.dataset.chart === key));
}
if (chartEl) { $$('[data-chart]').forEach(b => b.onclick = () => drawChart(b.dataset.chart)); drawChart('temp'); }

/* ===== Action: calculator, weekly checklist, pledges ===== */
const calc = $('#calc');
if (calc) calc.onsubmit = e => {
  e.preventDefault();
  const v = id => Math.max(0, +$('#' + id).value || 0);
  const parts = [['Travel', v('km') * 52 * 0.17, 'Try public transport, cycling or car-pooling.'],
    ['Electricity', v('kwh') * 12 * 0.7, 'Switch to LEDs, efficient appliances or rooftop solar.'],
    ['Diet', v('meat') * 52 * 2.5, 'Swap a few meat meals for plant-based ones.'],
    ['Flights', v('flights') * 250, 'Choose trains for shorter trips when you can.']];
  const total = parts.reduce((s, p) => s + p[1], 0), t = total / 1000, top = parts.slice().sort((a, b) => b[1] - a[1])[0];
  $('#result').innerHTML = '<h3>Your estimate: <span>' + t.toFixed(1) + ' tonnes</span> CO₂ per year</h3>' +
    '<p class="muted">World average is about 4.7 t and India\'s average is about 2 t per person. ' + (t > 4.7 ? 'You are above the world average.' : t > 2 ? 'You are below the world average.' : 'You are at or below the India average. Great!') + '</p>' +
    parts.map(p => '<div class="bar-row"><div class="t"><span>' + p[0] + '</span><span>' + Math.round(p[1]) + ' kg</span></div><div class="bar"><i style="width:' + (total ? p[1] / total * 100 : 0) + '%"></i></div></div>').join('') +
    (total ? '<p><b>Biggest area: ' + top[0] + '.</b> ' + top[2] + '</p>' : '');
};
const habits = $$('#habits input');
if (habits.length) {
  const saved = store.get('habits', []);
  const update = () => {
    store.set('habits', habits.map(h => h.checked));
    const n = habits.filter(h => h.checked).length;
    $('#habitBar').style.width = n / habits.length * 100 + '%';
    $('#habitText').textContent = n + ' of ' + habits.length + ' habits done this week';
  };
  habits.forEach((h, i) => { h.checked = !!saved[i]; h.onchange = () => { update(); if (habits.every(x => x.checked)) toast('Great job! All habits done this week.'); }; });
  update();
}
const pledgeForm = $('#pledge');
if (pledgeForm) {
  let pledges = store.get('pledges', []);
  const list = $('#pledges');
  const render = () => {
    list.innerHTML = ''; $('#pledgeCount').textContent = pledges.length;
    pledges.forEach(p => { const li = document.createElement('li'); li.textContent = p.name + ' will ' + p.act + '.'; list.appendChild(li); });
  };
  render();
  pledgeForm.onsubmit = e => {
    e.preventDefault();
    const name = $('#pname').value.trim(); if (!name) return;
    pledges.unshift({ name, act: $('#pact').value }); store.set('pledges', pledges); pledgeForm.reset(); render(); toast('Pledge added. Thank you!');
  };
  $('#clearPledges').onclick = () => { pledges = []; store.set('pledges', pledges); render(); };
}

/* ===== Quiz (one question at a time, saves best score) ===== */
const qa = $('#quizApp');
if (qa) {
  const Q = [
    { q: 'Which gas contributes most to human-made warming?', o: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium'], a: 1, n: 'CO₂ from burning fossil fuels is the largest contributor.' },
    { q: 'The Paris Agreement aims to limit warming to well below 2°C and pursue efforts toward...', o: ['3°C', '4°C', '1.5°C', '0°C'], a: 2, n: 'Countries agreed in 2015 to pursue 1.5°C.' },
    { q: 'What is "climate"?', o: ['Today\'s temperature', 'A single storm', 'Only ocean currents', 'Average weather over decades'], a: 3, n: 'Weather changes daily; climate is the long-term pattern.' },
    { q: 'Why does deforestation worsen climate change?', o: ['It releases CO₂ and removes trees that absorb it', 'It makes the Sun hotter', 'It adds oxygen to the sea', 'It stops rain completely'], a: 0, n: 'Trees store carbon, so cutting them hurts twice.' },
    { q: 'Which is a renewable energy source?', o: ['Coal', 'Natural gas', 'Solar', 'Diesel'], a: 2, n: 'Solar makes power without burning fuel.' },
    { q: 'Which sector is the largest source of greenhouse gas emissions?', o: ['Energy (power, heat, transport)', 'Waste', 'Tourism only', 'Fishing'], a: 0, n: 'Energy accounts for roughly three-quarters of emissions.' },
    { q: 'Which greenhouse gas is released by cattle and rice fields?', o: ['Helium', 'Argon', 'Methane', 'Neon'], a: 2, n: 'Methane is far stronger than CO₂ over the short term.' },
    { q: 'What causes sea levels to rise?', o: ['More rainfall only', 'Melting land ice and warmer, expanding water', 'The Moon moving away', 'More fish'], a: 1, n: 'Both melting ice and thermal expansion raise the sea.' }
  ];
  let i = 0, score = 0, locked = false;
  const next = () => { i++; show(); };
  function show() {
    if (i >= Q.length) return finish();
    const q = Q[i]; locked = false;
    qa.innerHTML = '<div class="progress"><span style="width:' + i / Q.length * 100 + '%"></span></div><p class="muted">Question ' + (i + 1) + ' of ' + Q.length + '</p><h2>' + q.q + '</h2><div class="opts">' +
      q.o.map((o, k) => '<button class="opt" data-k="' + k + '">' + o + '</button>').join('') + '</div><div id="fb" aria-live="polite"></div>';
    $$('.opt', qa).forEach(b => b.onclick = () => pick(b, +b.dataset.k));
  }
  function pick(b, k) {
    if (locked) return; locked = true;
    const q = Q[i], ok = k === q.a; if (ok) score++;
    $$('.opt', qa).forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    $('#fb').innerHTML = '<p><b class="' + (ok ? 'ok">Correct!' : 'no">Not quite.') + '</b> ' + q.n + '</p><p><button class="btn small" id="next">' + (i === Q.length - 1 ? 'See results' : 'Next question') + '</button></p>';
    $('#next').onclick = next; $('#next').focus();
  }
  function finish() {
    const best = Math.max(score, store.get('best', 0)); store.set('best', best);
    const msg = score >= 7 ? 'Climate champion! You know your stuff.' : score >= 4 ? 'Good work. Explore the Causes and Effects pages to learn more.' : 'A good start. Read the other pages and try again.';
    qa.innerHTML = '<div class="progress"><span style="width:100%"></span></div><p class="muted">Quiz complete</p><p class="big">' + score + ' / ' + Q.length + '</p><p>' + msg + '</p><p class="muted">Best score on this device: ' + best + ' / ' + Q.length + '</p><p><button class="btn" id="again">Try again</button> <a class="btn dark" href="action.html">Take action</a></p>';
    $('#again').onclick = () => { i = 0; score = 0; show(); };
  }
  show();
}