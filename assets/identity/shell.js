(() => {
  const root = document.documentElement;
  if (root.classList.contains('pl-arriving')) {
    const events = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'focusin', 'pagehide'];
    function dismissArrival() {
      root.classList.remove('pl-arriving');
      for (const name of events) window.removeEventListener(name, dismissArrival, true);
      window.clearTimeout(deadline);
    }
    const deadline = window.setTimeout(dismissArrival, 750);
    for (const name of events) window.addEventListener(name, dismissArrival, {capture:true, passive:true});
  }

  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const menu = header.querySelector('[data-site-menu]');
  const trigger = menu.querySelector('summary');
  const mobile = matchMedia('(max-width:61rem)');
  const normalize = path => path.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
  const here = normalize(location.pathname);

  for (const link of header.querySelectorAll('nav a[href]')) {
    const target = new URL(link.href, location.href);
    if (!target.hash && normalize(target.pathname) === here) link.setAttribute('aria-current','page');
  }

  function closeMenu(restoreFocus = false) {
    if (!menu.open) return;
    menu.open = false;
    header.classList.remove('pl-menu-active');
    if (restoreFocus) trigger.focus();
  }
  menu.addEventListener('toggle', () => header.classList.toggle('pl-menu-active', menu.open));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      closeMenu(true);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!menu.contains(event.target)) closeMenu();
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target)) closeMenu();
  });
  const closeAtDesktop = () => { if (!mobile.matches) closeMenu(); };
  if (mobile.addEventListener) mobile.addEventListener('change', closeAtDesktop);
  else mobile.addListener(closeAtDesktop);
  window.addEventListener('pagehide', () => closeMenu());

  if (here === '/') {
    document.documentElement.classList.add('pl-home-surface');
    const hero = document.querySelector('[data-ploomi-hero], .pl-home-hero, main > section');
    if (hero) {
      function updateHeader() {
        const end = hero.getBoundingClientRect().bottom;
        header.classList.toggle('pl-scrolled', end <= header.offsetHeight);
      }
      let observer;
      function observeHero() {
        updateHeader();
        if (!('IntersectionObserver' in window)) return;
        observer?.disconnect();
        observer = new IntersectionObserver(updateHeader, {rootMargin: '-' + header.offsetHeight + 'px 0px 0px 0px'});
        observer.observe(hero);
      }
      observeHero();
      if (!('IntersectionObserver' in window)) window.addEventListener('scroll', updateHeader, {passive:true});
      window.addEventListener('resize', observeHero, {passive:true});
      window.addEventListener('pageshow', updateHeader);
    } else header.classList.add('pl-scrolled');
  }
  const compact = matchMedia('(max-width:45rem)');
  const groups = document.querySelectorAll('.pl-footer-group');
  const setFooter = () => { for (const group of groups) group.open = !compact.matches; };
  setFooter();
  if (compact.addEventListener) compact.addEventListener('change', setFooter);
  else compact.addListener(setFooter);
})();
