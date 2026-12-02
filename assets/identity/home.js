(() => {
  'use strict';
  const page = document.querySelector('.ph-root');
  if (!page) return;
  const base = '/assets/identity/';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = window.matchMedia('(max-aspect-ratio: 4/5)');
  const narrow = window.matchMedia('(max-width: 650px)');
  const connection = navigator.connection;
  const motionKey = 'ploomi:background-motion';
  const hero = page.querySelector('[data-ploomi-hero]');
  const film = page.querySelector('.ph-hero-film');
  const toggle = document.querySelector('[data-background-motion]');
  let visitorMotionOff = false;
  try {
    const saved = localStorage.getItem(motionKey);
    visitorMotionOff = saved === 'off' || (saved === null && sessionStorage.getItem('ploomi.roast.paused') === 'true');
  } catch {}
  const deviceMotionOff = () => reduce.matches || !!connection?.saveData;
  const lowMotion = () => visitorMotionOff || deviceMotionOff();
  let heroVisible = true;
  const heroSource = () => base + (portrait.matches ? 'hero-mobile.mp4' : 'hero-desktop.mp4');

  function renderToggle() {
    toggle.hidden = false;
    toggle.disabled = deviceMotionOff();
    toggle.setAttribute('aria-checked', String(!lowMotion()));
    toggle.querySelector('[data-motion-state]').textContent = deviceMotionOff() ? 'Off (device setting)' : visitorMotionOff ? 'Off' : 'On';
    if (toggle.disabled) toggle.setAttribute('aria-description', 'Motion is off in your device settings.');
    else toggle.removeAttribute('aria-description');
  }
  function updateHero() {
    if (lowMotion()) {
      film.pause();
      film.classList.remove('is-playing');
      if (film.hasAttribute('src')) { film.removeAttribute('src'); film.load(); }
      return;
    }
    if (!heroVisible || document.hidden) { film.pause(); return; }
    const src = heroSource();
    if (film.getAttribute('src') !== src) {
      film.pause(); film.classList.remove('is-playing'); film.src = src;
    }
    film.play().catch(() => {});
  }
  film.addEventListener('playing', () => {
    if (!lowMotion()) film.classList.add('is-playing');
  });
  film.addEventListener('error', () => film.classList.remove('is-playing'));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateHero(); }).observe(hero);
  }
  portrait.addEventListener('change', updateHero);
  updateHero();

  const tabs = [...page.querySelectorAll('[data-blend-tab]')];
  const panels = [...page.querySelectorAll('[data-blend]')];
  const list = page.querySelector('.ph-coffee-tabs');
  list.setAttribute('role','tablist');
  function showBlend(name) {
    tabs.forEach(tab => {
      const active = tab.dataset.blendTab === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => panel.hidden = panel.dataset.blend !== name);
  }
  tabs.forEach((tab,i) => {
    const id = tab.dataset.blendTab;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','blend-'+id);
    const panel = document.getElementById('blend-'+id);
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showBlend(id);
    });
    tab.addEventListener('keydown', event => {
      const target = {ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault(); tabs[target].focus(); showBlend(tabs[target].dataset.blendTab);
    });
  });
  const wantedBlend = new URLSearchParams(location.search).get('blend');
  showBlend(tabs.some(t => t.dataset.blendTab === wantedBlend) ? wantedBlend : 'house');

  const scenes = [...page.querySelectorAll('[data-scene]')];
  const sceneState = new Map(scenes.map(scene => [scene, {visible:false, finished:new Set(), movie:null}]));
  function advanceScene(scene) {
    const state = sceneState.get(scene);
    const name = scene.dataset.scene;
    if (lowMotion() || !state.visible || document.hidden) {
      state.movie?.pause();
      if (lowMotion() && state.movie) {
        state.movie.remove();state.movie=null;
      }
      return;
    }
    if (state.finished.has(name)) return;
    if (!state.movie) {
      const movie=document.createElement('video');
      movie.muted=true; movie.defaultMuted=true; movie.playsInline=true; movie.preload='none';
      movie.hidden=true; movie.setAttribute('aria-hidden','true'); movie.tabIndex=-1;
      movie.src=base+'motion/'+name+(narrow.matches?'-480':'')+'.mp4';
      const removeMovie = () => {
        if (state.movie !== movie) return;
        state.finished.add(name); movie.remove(); state.movie=null;
      };
      movie.addEventListener('playing', () => { movie.hidden=false; });
      movie.addEventListener('ended', removeMovie, {once:true});
      movie.addEventListener('error', removeMovie, {once:true});
      state.movie=movie; scene.append(movie);
    }
    const activeMovie=state.movie;
    activeMovie.play().catch(error => {
      if (error.name==='AbortError' || activeMovie !== state.movie) return;
      state.finished.add(name);activeMovie.remove();state.movie=null;
    });
  }
  if ('IntersectionObserver' in window) {
    const sceneObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        sceneState.get(entry.target).visible=entry.isIntersecting;
        advanceScene(entry.target);
      }
    },{threshold:.18});
    scenes.forEach(scene => sceneObserver.observe(scene));
  }
  const servicePicture=page.querySelector('[data-service-picture]');
  const services=[...page.querySelectorAll('[data-service-art]')];
  const altByService={
    pour:'A milk pitcher finishing a heart in a line of espresso cups.',
    shot:'A shot of espresso on a scale next to a timer and recipe sheet.',
    equipment:'A filter brewer and an espresso setup side by side.',
    cupping:'A kettle pouring water over ground coffee in tasting bowls.'
  };
  function focusService(selected) {
    const name=selected.dataset.serviceArt;
    services.forEach(other => { if(other!==selected) other.open=false; });
    if (servicePicture.dataset.scene === name) return;
    const state=sceneState.get(servicePicture);
    if(state.movie) {state.movie.pause();state.movie.remove();state.movie=null;}
    servicePicture.dataset.scene=name;
    const image=servicePicture.querySelector('img');
    image.alt=altByService[name];image.src=base+'motion/'+name+'.webp';
    advanceScene(servicePicture);
  }
  services.forEach(detail => detail.addEventListener('toggle',() => {if(detail.open)focusService(detail);}));
  function followHash() {
    const id=location.hash.slice(1);
    const detail=services.find(item=>item.id===id);
    if(detail) {detail.open=true;focusService(detail);}
    const selected=panels.find(item=>item.id===id);
    if(selected) showBlend(selected.dataset.blend);
  }
  followHash();
  window.addEventListener('hashchange',followHash);
  function refreshMotion() { renderToggle(); updateHero(); scenes.forEach(advanceScene); }
  toggle.addEventListener('click', () => {
    if (deviceMotionOff()) return;
    visitorMotionOff = !visitorMotionOff;
    try { localStorage.setItem(motionKey, visitorMotionOff ? 'off' : 'on'); } catch {}
    refreshMotion();
  });
  window.addEventListener('storage', event => {
    if (event.key !== motionKey) return;
    visitorMotionOff = event.newValue === 'off';
    refreshMotion();
  });
  renderToggle();
  document.addEventListener('visibilitychange',refreshMotion);
  reduce.addEventListener('change',refreshMotion);
  connection?.addEventListener?.('change',refreshMotion);
})();
