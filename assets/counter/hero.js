(() => {
  'use strict';

  const header = document.querySelector('.pc-home .pc-header');
  const hero = document.querySelector('.pc-hero');
  if (!header || !hero) return;

  const film = hero.querySelector('.hero-film');
  const toggle = header.querySelector('.hero-film-toggle');
  const label = toggle.querySelector('.film-control-label');
  const portrait = window.matchMedia('(orientation: portrait)');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = window.matchMedia('(prefers-reduced-data: reduce)');
  const allowsAutoplay = () => !motion.matches && !dataSaver.matches && !navigator.connection?.saveData;
  let wantsPlayback = allowsAutoplay();
  let inView = true;
  let failedSource = null;

  function setControl(playing) {
    toggle.classList.toggle('is-playing', playing);
    label.textContent = playing ? 'Pause background film' : 'Play background film';
  }

  function refreshFilm() {
    const source = portrait.matches ? film.dataset.portrait : film.dataset.landscape;
    toggle.hidden = !inView || !film.canPlayType('video/mp4') || source === failedSource;
    if (film.getAttribute('src') !== source) {
      film.classList.remove('has-frame');
      if (film.hasAttribute('src')) {
        film.removeAttribute('src');
        film.load();
      }
    }
    if (toggle.hidden || !wantsPlayback || !inView || document.hidden) {
      film.pause();
      return;
    }
    if (!film.hasAttribute('src')) film.setAttribute('src', source);
    film.play().catch(error => {
      // An interrupted play can belong to the previous orientation or a user pause.
      if (error.name === 'NotAllowedError') {
        wantsPlayback = false;
        setControl(false);
      }
    });
  }

  function refreshPosition() {
    const bottom = hero.getBoundingClientRect().bottom;
    const visible = bottom > header.getBoundingClientRect().height;
    header.classList.toggle('is-past-film', !visible);
    if (visible !== inView) {
      inView = visible;
      refreshFilm();
    }
  }

  film.addEventListener('playing', () => {
    film.classList.add('has-frame');
    setControl(true);
  });
  film.addEventListener('pause', () => setControl(false));
  film.addEventListener('error', () => {
    // The correctly sized still stays visible when video is unavailable.
    if (!film.error) return;
    failedSource = film.getAttribute('src');
    film.classList.remove('has-frame');
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    wantsPlayback = film.paused;
    refreshFilm();
  });
  function updatePreference() {
    wantsPlayback = allowsAutoplay();
    refreshFilm();
  }
  motion.addEventListener('change', updatePreference);
  dataSaver.addEventListener('change', updatePreference);
  navigator.connection?.addEventListener('change', updatePreference);
  portrait.addEventListener('change', refreshFilm);
  document.addEventListener('visibilitychange', refreshFilm);
  window.addEventListener('scroll', refreshPosition, { passive: true });
  window.addEventListener('resize', refreshPosition);
  window.addEventListener('pageshow', refreshPosition);

  header.classList.add('film-header-ready');
  refreshPosition();
  refreshFilm();
})();
