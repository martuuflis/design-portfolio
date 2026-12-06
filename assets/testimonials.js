/* "What my teammates say about me": add an initials avatar next to each name. */
(function () {
  var box = document.getElementById('testemonials');
  if (!box) return;
  [].forEach.call(box.querySelectorAll('.framer-1rnltkk'), function (row) {
    var name = row.querySelector('h6');
    if (!name || row.querySelector('.tm-avatar')) return;
    var parts = name.textContent.trim().split(/\s+/);
    var initials = (parts[0] ? parts[0][0] : '') + (parts[1] ? parts[1][0] : '');
    var av = document.createElement('div');
    av.className = 'tm-avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = initials.toUpperCase();
    row.insertBefore(av, row.firstChild);
  });
})();
