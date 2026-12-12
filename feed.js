const $ = (selector) => document.querySelector(selector);
const key = 'dark-game:posts:v1',
  types = ['Сник-пик', 'Новость', 'Объявление'];
const dialog = $('#editor'),
  form = $('#publish'),
  status = $('#storage'),
  preview = $('#preview');
const banner = 'public/media/banner.png';
function validate(list) {
  if (!Array.isArray(list)) throw Error('Нужен массив записей.');
  return list.map(({ type, author, title, text, date, image, demo }) => {
    if (
      !types.includes(type) ||
      ![author, title, text].every((v) => typeof v === 'string' && v.trim()) ||
      author.length > 40 ||
      title.length > 100 ||
      text.length > 3000
    )
      throw Error('Проверь тип, автора, заголовок и текст каждой записи.');
    if (
      !(date === null && demo === true) &&
      !(typeof date === 'string' && /^\d{4}-\d\d-\d\dT/.test(date) && Number.isFinite(Date.parse(date)))
    )
      throw Error('Дата должна быть в формате ISO.');
    if (
      image &&
      ![banner, 'public/media/orb.webp', 'public/media/path.webp'].includes(image) &&
      !(typeof image === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(image))
    )
      throw Error('Недопустимый формат изображения.');
    return { type, author, title, text, date, image: image || undefined, demo: demo === true };
  });
}
async function compress(file) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 20 * 1024 * 1024)
    throw Error('Выбери PNG, JPEG или WebP до 20 МБ.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.77);
}
export async function setupFeed(notify) {
  let posts = [],
    initial,
    removed,
    photo,
    upload = 0;
  function message(text) {
    if (dialog.open) status.textContent = text;
    else notify(text);
  }
  function usage() {
    const size = JSON.stringify(posts).length;
    status.textContent =
      size > 2000000 ? 'Память браузера близка к заполнению. Экспортируй ленту и удали старые записи.' : '';
  }
  const narrow = matchMedia('(max-width:940px)');
  let page = 0;
  function choosePage(number) {
    const limit = narrow.matches ? 1 : 3;
    const pages = Math.ceil(posts.length / limit);
    page = Math.max(0, Math.min(number, pages - 1));
    $('#pager').hidden = pages <= 1;
    $('#prev').disabled = !page;
    $('#next').disabled = page >= pages - 1;
    $('#pager span').textContent = page + 1 + ' / ' + pages;
    Array.from($('#posts').children).forEach((item, i) => (item.hidden = Math.floor(i / limit) !== page));
  }
  narrow.onchange = () => choosePage(0);
  $('#prev').onclick = () => choosePage(page - 1);
  $('#next').onclick = () => choosePage(page + 1);
  function render() {
    const list = $('#posts');
    list.replaceChildren();
    if (!posts.length) list.textContent = 'Публикаций пока нет.';
    posts.forEach((post, index) => {
      const card = document.createElement('article');
      card.className =
        post.text.length > 150 || post.title.length > 36 || post.author.length > 18 ? 'card long' : 'card';
      card.innerHTML =
        '<span class="tag"></span><button class="delete"><svg><use href="#bin"/></svg></button><div class="meta"></div><h3></h3><p></p>';
      const [tag, del, meta, title, body] = card.children;
      tag.textContent = post.type + (post.demo ? ' · Демо' : '');
      meta.textContent =
        post.author + ' · ' + (post.date ? new Date(post.date).toLocaleDateString('ru-RU') : 'Без даты');
      title.textContent = post.title;
      body.textContent = post.text;
      if (post.image) {
        const img = new Image();
        img.loading = 'lazy';
        if (post.image === banner) {
          img.width = 1280;
          img.height = 508;
        } else if (post.image.endsWith('orb.webp')) {
          img.width = img.height = 1080;
          img.className = 'vinyl';
        } else if (post.image.endsWith('path.webp')) {
          img.width = 840;
          img.height = 380;
        }
        img.src = post.image.startsWith('public/media/')
          ? post.image.replace(/\.(png|webp)$/, '-small.webp')
          : post.image;
        img.alt = post.image === banner ? 'Арена DARK GAME на закате' : post.title;
        card.append(img);
      }
      del.ariaLabel = 'Удалить запись «' + post.title + '»';
      del.onclick = () =>
        save(
          posts.filter((_, i) => i !== index),
          { post, index },
        );
      list.append(card);
    });
    choosePage(removed ? page : 0);
    $('#undo').hidden = !removed;
    $('#reset').disabled = !initial;
    usage();
  }
  function save(next, undo = null) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      message('Запись не сохранена. Проверь доступ к хранилищу и свободное место в браузере.');
      return false;
    }
    posts = next;
    removed = undo;
    render();
    if (status.textContent && !dialog.open) notify(status.textContent);
    return true;
  }
  try {
    if (location.protocol === 'file:') {
      initial = validate(window.DARK_GAME_LOCAL.posts);
    } else {
      const result = await fetch('posts.json', { cache: 'no-cache' });
      if (!result.ok) throw Error();
      initial = validate(await result.json());
    }
    posts = initial;
  } catch {
    notify('Не удалось прочитать posts.json. Открой сайт через HTTP и проверь файл.');
  }
  try {
    const local = localStorage.getItem(key);
    if (local !== null) posts = validate(JSON.parse(local));
  } catch {
    notify('Не удалось прочитать локальную ленту.');
  }
  render();
  $('#developer').onclick = () => {
    usage();
    dialog.showModal();
  };
  $('#undo').onclick = () => {
    const next = posts.slice();
    next.splice(removed.index, 0, removed.post);
    save(next);
  };
  $('#reset').onclick = () => {
    if (!initial || !confirm('Заменить местные правки записями из posts.json?')) return;
    try {
      localStorage.removeItem(key);
    } catch {
      notify('Не удалось сбросить локальную ленту.');
      return;
    }
    posts = initial;
    removed = null;
    render();
  };
  $('#photo').onchange = async (e) => {
    const id = ++upload,
      file = e.target.files[0];
    photo = undefined;
    preview.hidden = true;
    usage();
    const submit = form.querySelector('button');
    submit.disabled = !!file;
    if (!file) return;
    try {
      const data = await compress(file);
      if (id !== upload) return;
      preview.src = photo = data;
      preview.hidden = false;
      if (data.length + JSON.stringify(posts).length > 2000000)
        status.textContent = 'Мало места. Перед публикацией экспортируй ленту.';
    } catch (err) {
      if (id === upload) {
        e.target.value = '';
        status.textContent = 'Картинка не загружена. ' + err.message;
      }
    } finally {
      if (id === upload) submit.disabled = false;
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    for (const name in fields) fields[name] = fields[name].trim();
    if (!fields.author || !fields.title || !fields.text) {
      status.textContent = 'Заполни все текстовые поля.';
      return;
    }
    if (!save([{ ...fields, date: new Date().toISOString(), image: photo }, ...posts])) return;
    form.reset();
    preview.hidden = true;
    photo = undefined;
    dialog.close();
    $('#posts').scrollTop = 0;
    location.hash = 'feed';
    $('#feed').scrollIntoView();
    notify(status.textContent || 'Запись опубликована в этом браузере');
  };
  $('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(posts, null, 2)], { type: 'application/json' }));
    a.download = 'posts.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#import').onclick = () => $('#source').click();
  $('#source').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 8 * 1024 * 1024) throw Error('Файл больше 8 МБ.');
      const next = validate(JSON.parse(await file.text()));
      if (confirm('Заменить ленту записями из файла (' + next.length + ')?') && save(next))
        status.textContent = 'Лента импортирована. ' + status.textContent;
    } catch (err) {
      status.textContent = 'Импорт отменён. ' + err.message;
    }
  };
}
