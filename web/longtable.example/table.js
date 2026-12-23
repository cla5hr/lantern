// The table works without this; with it, it is quicker: nods without a new page, quotes, and answers that arrive while you look.
(function () {
  function $(s) { return document.querySelector(s); }
  var store = {}; try { store = localStorage; } catch (e) { }
  document.querySelectorAll('.talk').forEach(function (a) { if (+a.dataset.last > +(store['seen' + a.dataset.id] || 0) && store.known) a.classList.add('new'); });
  store.known = 1;
  var dialog = $('dialog'), open = $('#new');
  if (dialog && dialog.showModal && open) { open.onclick = function (e) { e.preventDefault(); dialog.showModal(); }; dialog.querySelector('.plain').onclick = function () { dialog.close(); }; }
  document.querySelectorAll('input[name=who]').forEach(function (i) { if (!i.value && store.who) i.value = store.who; i.form.addEventListener('submit', function () { store.who = i.value; }); });
  var posts = $('#posts'); if (!posts) return;
  function seen() { var l = posts.lastElementChild; if (l) store['seen' + posts.dataset.id] = l.dataset.at; }
  seen();
  posts.addEventListener('click', function (e) {
    var b = e.target.closest('button'), p = b && b.closest('.post'), box = $('textarea'); if (!b) return;
    e.preventDefault();
    if (b.name === 'quote') {
      box.value = (box.value ? box.value + '\n' : '') + Array.from(p.querySelectorAll('.words p')).map(function (x) { return x.innerText; }).join('\n').split('\n').map(function (l) { return '> ' + l; }).join('\n') + '\n'; box.focus(); box.setSelectionRange(box.value.length, box.value.length); return;
    }
    fetch('/nod', { method: 'POST', body: new URLSearchParams({ id: posts.dataset.id, n: p.dataset.n }) }).then(function (r) { return r.json(); }).then(function (r) { b.textContent = r.text; b.classList.add('done'); });
  });
  setInterval(function () { // has anybody answered?
    if (document.hidden) return;
    fetch('/since?id=' + posts.dataset.id + '&n=' + posts.children.length).then(function (r) { return r.text(); }).then(function (html) {
      if (!html) return; var n = posts.children.length; posts.insertAdjacentHTML('beforeend', html);
      for (; n < posts.children.length; n++) posts.children[n].classList.add('fresh'); seen();
    }, function () { });
  }, 6000);
})();
