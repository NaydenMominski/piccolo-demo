/* Четене и запис на стаите. В демото промените стоят в localStorage на този браузър. */
(function () {
  'use strict';
  var KEY = 'piccolo-demo-rooms';

  function defaults() { return JSON.parse(JSON.stringify(window.PICCOLO_ROOMS || [])); }

  window.RoomStore = {
    all: function () {
      try {
        var saved = JSON.parse(localStorage.getItem(KEY));
        if (Array.isArray(saved)) return saved;
      } catch (e) { /* повреден или недостъпен запис: показваме стаите от файла */ }
      return defaults();
    },
    visible: function () { return this.all().filter(function (r) { return r.visible !== false; }); },
    save: function (rooms) { localStorage.setItem(KEY, JSON.stringify(rooms)); },
    reset: function () { localStorage.removeItem(KEY); },
    isEdited: function () { try { return localStorage.getItem(KEY) !== null; } catch (e) { return false; } }
  };

  window.el = function (tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k in node) node[k] = props[k]; else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) node.append(c); });
    return node;
  };
  var el = window.el;

  function guestsText(n) { return n === 1 ? '1 гост' : 'до ' + n + ' гости'; }

  // Началната страница: първите три видими стаи
  var homeList = document.getElementById('home-rooms');
  if (homeList) {
    homeList.replaceChildren.apply(homeList, RoomStore.visible().slice(0, 3).map(function (r) {
      return el('li', {}, [el('a', { href: 'rooms.html#room-' + r.id }, [
        r.photos[0] && el('img', { src: r.photos[0], alt: '' }),
        el('span', { textContent: r.name })
      ])]);
    }));
  }

  // Страница „Стаи“
  var list = document.getElementById('rooms-list');
  if (list) {
    var rooms = RoomStore.visible();
    if (!rooms.length) {
      list.append(el('p', { className: 'empty', textContent: 'В момента няма публикувани стаи. Обадете се на рецепцията и ще ви помогнем.' }));
    }
    rooms.forEach(function (r) {
      var main = el('img', { className: 'room-main', src: r.photos[0] || 'assets/img/room-stone.jpg', alt: r.name });
      var photos = el('div', { className: 'room-photos' }, [main]);
      if (r.photos.length > 1) {
        var thumbs = el('div', { className: 'room-thumbs' });
        r.photos.forEach(function (src, i) {
          var b = el('button', { type: 'button', 'aria-label': 'Снимка ' + (i + 1) + ' от ' + r.photos.length, 'aria-pressed': String(i === 0) }, [el('img', { src: src, alt: '' })]);
          b.addEventListener('click', function () {
            main.src = src;
            thumbs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          });
          thumbs.append(b);
        });
        photos.append(thumbs);
      }
      var facts = el('dl', { className: 'facts' });
      [['Гости', guestsText(r.guests)], ['Площ', r.size ? r.size + ' кв. м' : ''], ['Легло', r.bed], ['Включено', (r.amenities || []).join(', ')]].forEach(function (f) {
        if (f[1]) facts.append(el('dt', { textContent: f[0] }), el('dd', { textContent: f[1] }));
      });
      list.append(el('article', { className: 'room', id: 'room-' + r.id }, [
        photos,
        el('div', {}, [
          el('h2', { textContent: r.name }),
          el('p', { className: 'room-desc', textContent: r.description }),
          facts,
          el('div', { className: 'room-foot' }, [
            el('p', { className: 'price' }, [el('strong', { textContent: r.price + ' €' }), ' на нощувка']),
            el('a', { className: 'btn btn-gold', href: 'contacts.html?room=' + encodeURIComponent(r.id) + '#reservation', textContent: 'Резервирай' })
          ])
        ])
      ]));
    });
    // Стаите се рисуват след зареждането, затова превъртаме до избраната ръчно
    var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
})();
