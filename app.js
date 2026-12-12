import './public/moments/moments.js';

import './training.js';
import { setupOrb } from './orb.js';
import { setupFeed } from './feed.js';

const $ = (selector) => document.querySelector(selector);
const track = $('#track'),
  sound = $('#sound'),
  toggle = $('#toggle'),
  seek = $('#seek');
if (location.protocol === 'file:' && window.DARK_GAME_LOCAL) {
  track.src = window.DARK_GAME_LOCAL.audio;
}
let context, analyser, bins, toastTimer;

function notify(message) {
  const box = $('#notice');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3500);
}
function connect() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.65;
    bins = new Uint8Array(analyser.frequencyBinCount);
    context.createMediaElementSource(track).connect(analyser).connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
}
function bass() {
  if (!analyser || track.paused || track.ended) return 0;
  analyser.getByteFrequencyData(bins);
  const end = Math.ceil((155 * analyser.fftSize) / context.sampleRate);
  let total = 0;
  for (let i = 1; i < end; i++) total += bins[i];
  return Math.pow(total / ((end - 1) * 255), 2);
}
setupOrb(bass);
function chime() {
  if (track.paused || !context) return;
  const tone = context.createOscillator(),
    gain = context.createGain(),
    now = context.currentTime;
  tone.frequency.value = 587;
  tone.frequency.setValueAtTime(880, now + 0.08);
  gain.gain.setValueAtTime(0.065, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  tone.connect(gain).connect(context.destination);
  tone.start();
  tone.stop(now + 0.43);
}
const formatTime = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
// Уровни сигнала intro.mp3 по равным отрезкам.
const bars = [
  8, 9, 8, 9, 16, 16, 20, 19, 22, 19, 23, 18, 21, 22, 20, 20, 20, 22, 21, 22, 21, 22, 23, 26, 28, 25, 19, 25,
  24, 24, 23, 27, 24, 26, 24, 21, 26, 25, 20, 20, 21, 20, 25, 25, 22, 19, 22, 21, 22, 22, 24, 22, 24, 4,
].map((height) => {
  const bar = document.createElement('i');
  bar.style.height = height + 'px';
  $('.wave div').append(bar);
  return bar;
});
function progress() {
  const duration = track.duration || 65.25;
  seek.max = duration;
  seek.value = track.currentTime;
  $('#current').textContent = formatTime(track.currentTime);
  $('#duration').textContent = formatTime(duration);
  bars.forEach((bar, i) => bar.classList.toggle('on', i / bars.length < track.currentTime / duration));
}
function playerState() {
  const playing = !track.paused && !track.ended;
  sound.ariaPressed = toggle.ariaPressed = String(playing);
  $('#sound span:last-child').textContent = playing
    ? 'Пауза'
    : track.ended
      ? 'Сыграть снова'
      : track.currentTime
        ? 'Продолжить'
        : 'Включить звук';
  toggle.ariaLabel = playing ? 'Пауза' : 'Воспроизвести трек';
  $('#toggle use').setAttribute('href', playing ? '#pause' : '#play');
  progress();
}
async function play() {
  connect();
  try {
    await track.play();
  } catch (e) {
    if (e.name !== 'AbortError') notify('Не удалось запустить трек. Проверь доступ к MP3.');
  }
}
seek.oninput = () => {
  track.currentTime = +seek.value;
  progress();
};
track.ontimeupdate = track.onloadedmetadata = progress;
track.onpause = track.onended = playerState;
track.onplaying = () => {
  connect();
  playerState();
};
track.onerror = () => notify('Не удалось загрузить intro.mp3');
toggle.onclick = sound.onclick = () => (track.paused ? play() : track.pause());
$('#restart').onclick = () => {
  track.currentTime = 0;
  play();
};
playerState();

const logo = $('.logo'),
  menu = $('#menu'),
  links = $('#links');
let clicks = 0,
  expire;
logo.onclick = () => {
  clearTimeout(expire);
  expire = setTimeout(() => (clicks = 0), 1800);
  if (++clicks === 3) {
    clicks = 0;
    chime();
    $('#dossier').showModal();
  }
};
function menuState(open) {
  menu.ariaExpanded = String(open);
  menu.ariaLabel = open ? 'Закрыть меню' : 'Открыть меню';
  links.classList.toggle('open', open);
}
menu.onclick = () => menuState(!links.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) menuState(false);
  if (e.detail && e.target.closest('a[href^="#"]')) {
    document.documentElement.classList.add('follow-link');
    requestAnimationFrame(() => document.documentElement.classList.remove('follow-link'));
  }
});
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard'));
document.addEventListener('keydown', (e) => {
  document.documentElement.classList.add('keyboard');
  if (e.key === 'Escape' && links.classList.contains('open')) {
    menuState(false);
    menu.focus();
  }
  if (
    e.code === 'KeyD' &&
    e.shiftKey &&
    !e.repeat &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !$('dialog[open]')
  ) {
    e.preventDefault();
    $('#developer').click();
  }
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      dialog.close();
  };
}
$('.filters').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  for (const option of $('.filters').children) option.setAttribute('aria-pressed', String(btn === option));
  const rows = [...$('.timeline').children];
  const before = rows.map((row) => ({
    top: row.getBoundingClientRect().top,
    opacity: Number(getComputedStyle(row).opacity),
    hidden: row.hidden,
  }));
  for (const row of rows) {
    row.getAnimations().forEach((animation) => animation.cancel());
    row.hidden = btn.textContent !== 'Все' && btn.textContent !== row.firstElementChild.textContent;
  }
  if (!e.detail || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  rows.forEach((row, i) => {
    if (row.hidden) return;
    const dy = before[i].hidden ? 12 : before[i].top - row.getBoundingClientRect().top;
    const opacity = before[i].hidden ? 0 : before[i].opacity;
    if (dy || opacity < 1)
      row.animate(
        [
          { transform: 'translateY(' + dy + 'px)', opacity },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
      );
  });
};
const faq = [
  [
    'Как попасть в DARK GAME?',
    'Полная игра пока недоступна. В разделе «Испытания» можно пройти три тренировки без регистрации.',
  ],
  [
    'Что нужно сделать, чтобы пройти раунд?',
    'Прочитай условие перед стартом. На сайте можно потренироваться перед игрой.',
  ],
  ['На каких платформах доступна игра?', 'Список поддерживаемых устройств пока не опубликован.'],
  ['Как управлять музыкой?', 'Кнопка звука в шапке запускает музыку. Для перемотки нажми на звуковую волну.'],
  [
    'Где следить за новостями?',
    'Читай объявления и сник-пики в ленте, а историю изменений сайта — в обновлениях.',
  ],
];
for (const [i, [q, a]] of faq.entries()) {
  const row = document.createElement('div');
  row.className = 'question';
  row.innerHTML =
    '<button aria-expanded="false" aria-controls="a' +
    i +
    '">' +
    q +
    '</button><div class="answer" id="a' +
    i +
    '" aria-hidden="true"><p>' +
    a +
    '</p></div>';
  const [button, body] = row.children;
  button.onclick = () => {
    const open = button.ariaExpanded === 'false';
    if (open) document.querySelector('.question button[aria-expanded=true]')?.click();
    button.ariaExpanded = String(open);
    body.ariaHidden = String(!open);
    body.style.height = open ? body.scrollHeight + 'px' : '0px';
    body.style.opacity = open ? '1' : '0';
  };
  new ResizeObserver(() => {
    if (button.ariaExpanded === 'true') body.style.height = body.scrollHeight + 'px';
  }).observe(body.firstChild);
  $('#questions').append(row);
}
Promise.all([setupFeed(notify), document.fonts.ready]).then(() => {
  document.documentElement.dataset.ready = 'true';
});
