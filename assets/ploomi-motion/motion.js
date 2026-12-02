(() => {
  'use strict';

  const figures = document.querySelectorAll('.ploomi-motion[data-clip]');
  if (!figures.length || !('IntersectionObserver' in window)) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedData = matchMedia('(prefers-reduced-data: reduce)');
  const connection = navigator.connection;
  const visible = new Set();
  const players = new Map();
  let active = null;
  let request = 0;
  let timeout;

  const canAnimate = () => !document.hidden && !reducedMotion.matches &&
    !reducedData.matches && !connection?.saveData;

  function release(figure) {
    const player = players.get(figure);
    if (!player) return;
    players.delete(figure);
    player.remove();
    player.removeAttribute('src');
    player.load();
  }

  function pause() {
    if (!active) return;
    const player = players.get(active);
    active = null;
    clearTimeout(timeout);
    request++;
    if (player) {
      player.pause();
      player.hidden = true;
    }
  }

  function finish(figure) {
    if (!players.has(figure)) return;
    if (figure === active) pause();
    observer.unobserve(figure);
    visible.delete(figure);
    release(figure);
    next();
  }

  function next() {
    if (active || !canAnimate()) return;
    const figure = visible.values().next().value;
    if (!figure) return;
    active = figure;
    const attempt = ++request;
    let player = players.get(figure);
    if (!player) {
      player = document.createElement('video');
      player.hidden = true;
      player.muted = true;
      player.playsInline = true;
      player.setAttribute('aria-hidden', 'true');
      player.addEventListener('playing', () => {
        if (figure === active) player.hidden = false;
      });
      const complete = () => {
        if (players.get(figure) === player) finish(figure);
      };
      player.addEventListener('ended', complete);
      player.addEventListener('error', complete);
      players.set(figure, player);
      figure.append(player);
      const small = figure.dataset.clipSmall && figure.clientWidth <= 480;
      player.src = small ? figure.dataset.clipSmall : figure.dataset.clip;
    }
    // A stalled media response must not block the next visible illustration.
    timeout = setTimeout(() => finish(figure), 20000);
    player.play().catch(() => {
      if (attempt === request) finish(figure);
    });
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.15) {
        visible.add(entry.target);
      } else {
        visible.delete(entry.target);
        if (entry.target === active) pause();
      }
    }
    next();
  }, { threshold: [0, 0.15] });

  function refresh() {
    if (!canAnimate()) {
      pause();
      if (!document.hidden) {
        // A preference changed while this page was open. Stop buffering.
        for (const figure of players.keys()) release(figure);
      }
    } else {
      next();
    }
  }

  for (const figure of figures) observer.observe(figure);
  document.addEventListener('visibilitychange', refresh);
  reducedMotion.addEventListener('change', refresh);
  reducedData.addEventListener('change', refresh);
  connection?.addEventListener('change', refresh);
})();
