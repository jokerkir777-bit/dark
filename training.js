const dialog = document.querySelector('#training');
const board = dialog.querySelector('#board');
const hint = dialog.querySelector('#hint');
const start = dialog.querySelector('#start');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let mode, timer, frame;
function stop() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
}
function finish(message) {
  stop();
  hint.textContent = message;
  start.textContent = 'Ещё раз';
  start.hidden = false;
  start.focus({ preventScroll: true });
  for (const button of board.querySelectorAll('button')) button.disabled = true;
}
function control(label) {
  const button = document.createElement('button');
  button.textContent = label;
  board.append(button);
  return button;
}
function reaction() {
  const target = control('Жди');
  target.focus();
  hint.textContent = 'Нажми, когда появится «Сейчас».';
  let signal;
  timer = setTimeout(
    () => {
      target.textContent = 'Сейчас';
      target.classList.add('go');
      signal = performance.now();
    },
    1400 + Math.random() * 2450,
  );
  target.onclick = () => {
    if (!signal) return finish('Фальстарт. Дождись зелёного сигнала.');
    finish('Твоя реакция — ' + Math.round(performance.now() - signal) + ' мс.');
  };
}
function memory() {
  const tiles = Array.from({ length: 6 }, (_, i) => control(String(i + 1)));
  const sequence = Array.from({ length: 4 }, () => Math.floor(6 * Math.random()));
  hint.textContent = 'Запомни четыре шага.';
  let step = 0;
  function show() {
    const tile = tiles[sequence[step]];
    tile.classList.add('lit');
    hint.textContent = 'Шаг ' + (step + 1) + ' — плита ' + tile.textContent;
    timer = setTimeout(() => {
      tile.classList.remove('lit');
      if (++step < sequence.length) timer = setTimeout(show, 200);
      else {
        hint.textContent = 'Теперь повтори маршрут.';
        let index = 0;
        for (const [i, tile] of tiles.entries()) {
          tile.disabled = false;
          tile.onclick = () => {
            if (i !== sequence[index]) {
              finish('Маршрут прерван. Верный путь — ' + sequence.map((n) => n + 1).join(' → '));
              return;
            }
            index++;
            if (index === sequence.length) finish('Все четыре шага верны. Ты на финише!');
            else hint.textContent = 'Верно. Осталось шагов — ' + (sequence.length - index) + '.';
          };
        }
        tiles[0].focus({ preventScroll: true });
      }
    }, 650);
  }
  for (const tile of tiles) tile.disabled = true;
  timer = setTimeout(show, 400);
}
function timing() {
  hint.textContent = 'Нажми «Стоп», когда метка в светлой зоне.';
  const rail = document.createElement('div'),
    marker = document.createElement('i');
  rail.append(marker);
  board.append(rail);
  const target = control('Стоп');
  target.focus();
  let position = 0;
  const begin = performance.now();
  const margin = 6 / rail.clientWidth;
  function move(now) {
    position = 0.5 - 0.5 * Math.cos((now - begin) * 0.0032);
    if (reduced.matches) position = Math.round(position * 8) / 8;
    marker.style.transform = 'translateX(' + position * 100 + '%)';
    frame = requestAnimationFrame(move);
  }
  frame = requestAnimationFrame(move);
  target.onclick = () =>
    finish(
      Math.abs(position - 0.5) * (1 - 2 * margin) <= 0.115
        ? 'Точно в цель!'
        : 'Метка за границей зоны. Попробуй ещё раз.',
    );
}
for (const button of document.querySelectorAll('.practice')) {
  const card = button.closest('article');
  card.addEventListener('click', (event) => {
    if (!button.contains(event.target) && !window.getSelection()?.toString()) button.click();
  });
  const picture = card.querySelector('img');
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  card.addEventListener('pointermove', (event) => {
    if (!fine.matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    picture.style.transform = 'scale(1.09) translate(' + -x * 7 + '%,' + -y * 7 + '%)';
  });
  const reset = () => picture.style.removeProperty('transform');
  card.addEventListener('pointerleave', reset);
  fine.onchange = reset;
  button.setAttribute('aria-label', 'Начать тренировку «' + card.querySelector('h3').textContent + '»');
  button.onclick = () => {
    mode = Number(button.dataset.game);
    dialog.dataset.game = mode;
    dialog.querySelector('h2').textContent = card.querySelector('h3').textContent;
    hint.textContent = card.querySelector('p').textContent;
    board.replaceChildren();
    start.hidden = false;
    start.textContent = 'Начать';
    dialog.showModal();
    start.focus();
  };
}
start.onclick = () => {
  board.replaceChildren();
  start.hidden = true;
  [reaction, memory, timing][mode]();
};
dialog.addEventListener('close', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && dialog.open && start.hidden) finish('Тренировка прервана. Можно начать заново.');
});
