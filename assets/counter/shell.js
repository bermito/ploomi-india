(() => {
  const menu = document.querySelector('.pc-menu');
  if (!menu) return;
  menu.addEventListener('click', event => { if (event.target.closest('a')) menu.open = false; });
  document.addEventListener('pointerdown', event => { if (!menu.contains(event.target)) menu.open = false; });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  const wide = window.matchMedia('(min-width: 741px)');
  wide.addEventListener?.('change', event => { if (event.matches) menu.open = false; });
})();
