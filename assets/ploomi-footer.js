(() => {
  const groups = document.querySelectorAll('.ploomi-footer .pf-group');
  if (!groups.length) return;
  const compact = window.matchMedia('(max-width: 40rem)');
  const layout = () => { groups.forEach(group => { group.open = !compact.matches; }); };
  layout();
  if (compact.addEventListener) compact.addEventListener('change', layout);
  else compact.addListener(layout);
})();
