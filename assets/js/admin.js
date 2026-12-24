/* Примерна админ страница за стаите */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var rooms = RoomStore.all(), currentId = null, photos = [], dirty = false, toastTimer;

  function toast(text) {
    $('toast').textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').textContent = ''; }, 5000);
  }
  function persist(next) {
    try { RoomStore.save(next); } catch (e) {
      toast('Няма достатъчно място в браузъра. Махни някоя снимка и опитай пак.');
      return false;
    }
    rooms = next;
    return true;
  }
  function canLeave() { return !dirty || confirm('Има незапазени промени в стаята. Да продължа ли без тях?'); }

  function drawList() {
    $('list').replaceChildren.apply($('list'), rooms.map(function (r, i) {
      var pick = el('button', { type: 'button', className: 'pick' }, [
        r.photos[0] ? el('img', { src: r.photos[0], alt: '' }) : el('span', { className: 'no-photo' }),
        el('span', {}, [el('b', { textContent: r.name }), el('small', { textContent: r.price + ' €' + (r.visible === false ? ', скрита' : '') })])
      ]);
      pick.addEventListener('click', function () { if (canLeave()) open(r.id); });
      var move = function (step, sign, label) {
        var b = el('button', { type: 'button', className: 'move', textContent: sign, disabled: !rooms[i + step], 'aria-label': label + ' ' + r.name });
        b.addEventListener('click', function () {
          var next = rooms.slice();
          next.splice(i + step, 0, next.splice(i, 1)[0]);
          if (persist(next)) drawList();
        });
        return b;
      };
      return el('li', { className: r.id === currentId ? 'active' : '' }, [pick, move(-1, '↑', 'Премести нагоре'), move(1, '↓', 'Премести надолу')]);
    }));
  }

  function drawPhotos() {
    $('photos').replaceChildren.apply($('photos'), photos.map(function (src, i) {
      var first = i === 0 ? el('span', { textContent: 'Основна' }) : el('button', { type: 'button', className: 'link', textContent: 'Основна', 'aria-label': 'Направи снимка ' + (i + 1) + ' основна' });
      if (i) first.addEventListener('click', function () { photos.unshift(photos.splice(i, 1)[0]); dirty = true; drawPhotos(); });
      if (!i) first.style.color = 'var(--ink-soft)';
      var remove = el('button', { type: 'button', className: 'link danger', textContent: 'Махни', 'aria-label': 'Махни снимка ' + (i + 1) });
      remove.addEventListener('click', function () { photos.splice(i, 1); dirty = true; drawPhotos(); });
      return el('li', {}, [el('img', { src: src, alt: 'Снимка ' + (i + 1) }), el('div', {}, [first, remove])]);
    }));
  }

  function setError(input, text) {
    var old = $(input.id + '-err');
    if (old) old.remove();
    input.removeAttribute('aria-invalid');
    if (!text) return;
    input.setAttribute('aria-invalid', 'true');
    input.insertAdjacentElement('afterend', el('span', { className: 'err', id: input.id + '-err', role: 'alert', textContent: text }));
  }

  // id = null отваря празна форма за нова стая
  function open(id) {
    var r = rooms.find(function (x) { return x.id === id; });
    currentId = r ? r.id : null;
    r = r || { name: '', description: '', price: '', guests: 2, size: '', bed: '', amenities: [], photos: [], visible: true };
    $('edit-title').textContent = currentId ? r.name : 'Нова стая';
    $('f-name').value = r.name;
    $('f-desc').value = r.description;
    $('f-price').value = r.price;
    $('f-guests').value = r.guests;
    $('f-size').value = r.size || '';
    $('f-bed').value = r.bed || '';
    $('f-amenities').value = (r.amenities || []).join(', ');
    $('f-visible').checked = r.visible !== false;
    $('delete').hidden = !currentId;
    photos = r.photos.slice();
    [$('f-name'), $('f-price'), $('f-guests')].forEach(function (i) { setError(i, ''); });
    dirty = false;
    drawPhotos();
    drawList();
  }

  // Намаляваме снимките, за да се поберат в паметта на браузъра
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(file.name)); };
      img.src = url;
    });
  }

  $('f-photos').addEventListener('change', async function () {
    var files = Array.from(this.files), target = photos, failed = [];
    this.value = '';
    for (var f of files) {
      try { target.push(await shrink(f)); } catch (e) { failed.push(e.message); }
    }
    if (target !== photos) return; // междувременно е отворена друга стая
    if (files.length > failed.length) dirty = true;
    drawPhotos();
    if (failed.length) toast('Не мога да отворя: ' + failed.join(', ') + '. Използвай JPG, PNG или WebP.');
  });

  $('edit').addEventListener('input', function () { dirty = true; });
  $('edit').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('f-name').value.trim(), price = Number($('f-price').value), guests = Number($('f-guests').value), size = Number($('f-size').value);
    var checks = [
      [$('f-name'), name ? '' : 'Въведи име на стаята.'],
      [$('f-price'), price >= 1 && price % 1 === 0 ? '' : 'Въведи цена като цяло число, например 85.'],
      [$('f-guests'), guests >= 1 && guests <= 20 && guests % 1 === 0 ? '' : 'Въведи число от 1 до 20.']
    ];
    checks.forEach(function (c) { setError(c[0], c[1]); });
    var bad = checks.find(function (c) { return c[1]; });
    if (bad) { bad[0].focus(); return; }
    var room = {
      id: currentId || 'r' + Date.now().toString(36),
      name: name, description: $('f-desc').value.trim(), price: price,
      size: size > 0 ? size : null, guests: guests, bed: $('f-bed').value.trim(),
      amenities: $('f-amenities').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      photos: photos.slice(), visible: $('f-visible').checked
    };
    var next = currentId ? rooms.map(function (r) { return r.id === currentId ? room : r; }) : rooms.concat(room);
    if (persist(next)) { open(room.id); toast('Стаята е запазена.'); }
  });

  $('new-room').addEventListener('click', function () { if (canLeave()) { open(null); $('f-name').focus(); } });
  $('delete').addEventListener('click', function () {
    var r = rooms.find(function (x) { return x.id === currentId; });
    if (!r || !confirm('Да изтрия ли „' + r.name + '“?')) return;
    if (persist(rooms.filter(function (x) { return x !== r; }))) {
      open(rooms[0] ? rooms[0].id : null);
      $('edit-title').focus();
      toast('Стаята е изтрита.');
    }
  });
  $('reset').addEventListener('click', function () {
    if (!confirm('Всички промени по стаите в този браузър ще бъдат изтрити. Да върна ли първоначалните?')) return;
    RoomStore.reset();
    rooms = RoomStore.all();
    open(rooms[0] ? rooms[0].id : null);
    toast('Първоначалните стаи са върнати.');
  });
  $('export').addEventListener('click', function () {
    if (dirty) { toast('Първо запази стаята, после изтегли файла.'); return; }
    var text = '/* Стаите, които вижда всеки посетител. Файлът може да се изтегли обновен от admin.html. */\nwindow.PICCOLO_ROOMS = ' + JSON.stringify(rooms, null, 2) + ';\n';
    var a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/javascript' })), download: 'rooms-data.js' });
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  open(rooms[0] ? rooms[0].id : null);
})();
