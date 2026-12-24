/* Меню, галерия и примерна форма за резервация */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  // Мобилно меню
  var menuBtn = $('menu-btn'), nav = $('nav');
  if (menuBtn) {
    var toggle = function (open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Затвори менюто' : 'Отвори менюто');
    };
    menuBtn.addEventListener('click', function () { toggle(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menuBtn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) toggle(false);
    });
  }

  // Галерия
  var gallery = $('gallery');
  if (gallery) {
    var items = Array.from(gallery.children), box = $('lightbox'), current = 0;
    var shown = function () { return items.filter(function (i) { return !i.hidden; }); };
    var show = function (i) {
      var list = shown();
      current = (i + list.length) % list.length;
      var img = list[current].querySelector('img');
      $('lightbox-img').src = img.src;
      $('lightbox-img').alt = img.alt;
      $('lightbox-text').textContent = img.alt + ' (' + (current + 1) + ' от ' + list.length + ')';
    };
    gallery.addEventListener('click', function (e) {
      var li = e.target.closest('li');
      if (!li) return;
      show(shown().indexOf(li));
      box.showModal();
    });
    $('lb-prev').addEventListener('click', function () { show(current - 1); });
    $('lb-next').addEventListener('click', function () { show(current + 1); });
    $('lb-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    $('filters').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var f = b.dataset.filter;
      items.forEach(function (i) { i.hidden = f !== 'all' && i.dataset.group !== f; });
      gallery.classList.toggle('filtered', f !== 'all');
    });
  }

  // Форма за резервация: само показва как ще работи, нищо не се изпраща
  var form = $('booking');
  if (form) {
    var rooms = RoomStore.visible(), room = $('b-room'), from = $('b-from'), to = $('b-to'), guests = $('b-guests');
    var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var nextDay = function (v) { var p = v.split('-'); return iso(new Date(+p[0], p[1] - 1, +p[2] + 1)); };
    var human = function (v) { return v.split('-').reverse().join('.') + ' г.'; };
    var nights = function () { return from.value && to.value ? Math.round((Date.parse(to.value) - Date.parse(from.value)) / 864e5) : 0; };
    var picked = function () { return rooms.find(function (r) { return r.id === room.value; }); };
    var nightsText = function (n) { return n === 1 ? '1 нощувка' : n + ' нощувки'; };

    rooms.forEach(function (r) { room.append(new Option(r.name + ', ' + r.price + ' € на нощувка', r.id)); });
    var wanted = new URLSearchParams(location.search).get('room');
    if (rooms.some(function (r) { return r.id === wanted; })) room.value = wanted;
    from.min = iso(new Date());
    to.min = nextDay(from.min);

    var estimate = function () {
      var n = nights(), r = picked();
      $('estimate').textContent = n > 0 && r ? nightsText(n) + ', общо ' + n * r.price + ' €' : '';
    };
    from.addEventListener('change', function () {
      if (from.value) {
        to.min = nextDay(from.value);
        if (to.value && to.value <= from.value) to.value = to.min;
      }
    });
    form.addEventListener('change', estimate);

    var setError = function (input, text) {
      var id = input.id + '-err', old = $(id);
      if (old) old.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      if (!text) return;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
      input.insertAdjacentElement('afterend', el('span', { className: 'err', id: id, textContent: text }));
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = picked(), name = $('b-name'), mail = $('b-email'), g = Number(guests.value);
      var checks = [
        [from, !from.value ? 'Изберете дата на настаняване.' : from.value < from.min ? 'Изберете днешна или бъдеща дата.' : ''],
        [to, !to.value ? 'Изберете дата на напускане.' : nights() < 1 ? 'Напускането трябва да е след настаняването.' : ''],
        [room, r ? '' : 'Изберете стая.'],
        [guests, !(g >= 1) || g % 1 ? 'Въведете броя на гостите.' : r && g > r.guests ? 'Тази стая е за най-много ' + r.guests + ' гости.' : ''],
        [name, name.value.trim() ? '' : 'Въведете име.'],
        [mail, /^\S+@\S+\.\S+$/.test(mail.value.trim()) ? '' : 'Въведете имейл, например ime@example.com.']
      ];
      checks.forEach(function (c) { setError(c[0], c[1]); });
      var bad = checks.find(function (c) { return c[1]; });
      if (bad) { bad[0].focus(); return; }
      $('done-text').textContent = r.name + ', от ' + human(from.value) + ' до ' + human(to.value) + ', ' + nightsText(nights()) + ', общо ' + nights() * r.price + ' €.';
      form.hidden = true;
      $('done').hidden = false;
      $('done').focus();
    });
    $('again').addEventListener('click', function () {
      $('done').hidden = true;
      form.hidden = false;
      from.focus();
    });
  }
})();
