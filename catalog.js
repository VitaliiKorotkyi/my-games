'use strict';

const status = document.querySelector('#status');
const catalog = document.querySelector('#games');
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

function localPath(value) {
  if (typeof value !== 'string' || !/^games\/[a-z0-9-]+\/[a-z0-9._/-]+$/i.test(value) || value.split('/').includes('..')) {
    throw new Error('В списке игр указан недопустимый путь.');
  }
  return value;
}

function renderCards(games) {
  if (!games.length) {
    status.textContent = 'В каталоге пока нет игр.';
    return;
  }
  for (const game of games) {
    const card = element('li');
    const art = element('img', '', 'cover');
    art.src = localPath(game.cover);
    art.alt = '';
    art.loading = 'lazy';
    const body = element('div', '', 'card-body');
    const link = element('a', 'Играть', 'action');
    link.href = 'play.html?' + new URLSearchParams({ game: game.id });
    link.setAttribute('aria-label', 'Играть — ' + game.title);
    body.append(element('h2', game.title), element('p', game.description), link);
    card.append(art, body);
    catalog.append(card);
  }
  status.hidden = true;
}

function renderPlayer(games) {
  const id = new URLSearchParams(location.search).get('game');
  const game = games.find(item => item.id === id);
  if (!game) throw new Error('Игра не найдена. Вернитесь в каталог и выберите другую.');
  const frame = document.querySelector('#game-frame');
  const fullscreen = document.querySelector('#fullscreen');
  const direct = document.querySelector('#direct');
  document.querySelector('#game-name').textContent = game.title;
  document.title = game.title + ' · Мои игры';
  frame.title = game.title;
  frame.src = localPath(game.path);
  frame.hidden = false;
  direct.href = frame.src;
  direct.hidden = false;
  fullscreen.disabled = false;
  const stage = document.querySelector('#game-stage');
  const exit = document.querySelector('#exit-fullscreen');
  const expanded = () => document.fullscreenElement === stage ||
    stage.classList.contains('expanded');
  function syncFullscreen() {
    const active = expanded();
    exit.hidden = !active;
    document.body.classList.toggle('game-expanded', active);
  }
  fullscreen.addEventListener('click', async () => {
    try {
      if (stage.requestFullscreen && document.fullscreenEnabled) {
        await stage.requestFullscreen();
      }
    } catch {
      // Some mobile browsers decline fullscreen even when the API is present.
    }
    if (document.fullscreenElement !== stage) stage.classList.add('expanded');
    syncFullscreen();
    frame.focus();
  });
  async function leaveFullscreen() {
    if (document.fullscreenElement === stage) await document.exitFullscreen();
    stage.classList.remove('expanded');
    syncFullscreen();
    fullscreen.focus();
  }
  exit.addEventListener('click', leaveFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && stage.classList.contains('expanded')) leaveFullscreen();
  });
  status.hidden = true;
}

fetch('games.json')
  .then(response => {
    if (!response.ok) throw new Error('Не удалось загрузить список игр. Обновите страницу.');
    return response.json();
  })
  .then(games => catalog ? renderCards(games) : renderPlayer(games))
  .catch(error => { status.textContent = error.message; status.hidden = false; });
