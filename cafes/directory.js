(() => {
  "use strict";

  const form = document.querySelector(".directory-filters");
  if (!form) return;

  const input = form.querySelector("input");
  const state = form.querySelector("select");
  const clear = form.querySelector("button[type=reset]");
  const status = document.querySelector(".directory-status");


  function normalize(value) {
    return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\bmysore\b/g,"mysuru").replace(/\bcochin\b/g,"kochi").replace(/\bbangalore\b/g,"bengaluru").replace(/\bcalicut\b/g,"kozhikode");
  }

  const groups = Array.from(document.querySelectorAll(".cafe-state")).map(element => {
    const region = element.dataset.state;
    const count = element.querySelector(".cafe-state-count");
    const listings = Array.from(element.querySelectorAll("li[data-cafe]")).map(row => ({
      row,
      words: normalize([row.dataset.cafe, row.dataset.city, region, row.dataset.aliases].join(" "))
    }));
    state.add(new Option(region, region));
    return { element, region, count, listings, countLabel: count.textContent };
  });

  let openBeforeFiltering;

  function update() {
    const filtering = Boolean(input.value.trim() || state.value);
    const normalized = normalize(input.value);
    const words = normalized.split(" ").filter(Boolean);
    let total = 0;
    if (filtering && !openBeforeFiltering) {
      openBeforeFiltering = new Set(groups.filter(group => group.element.open));
    }
    for (const group of groups) {
      const inRegion = !state.value || state.value === group.region;
      let matched = 0;
      for (const entry of group.listings) {
        const found = inRegion && (!input.value.trim() || (words.length && words.every(word => entry.words.includes(word))));
        entry.row.hidden = !found;
        if (found) matched++;
      }
      group.element.hidden = filtering && matched === 0;
      if (filtering) group.element.open = matched > 0;
      else if (openBeforeFiltering) group.element.open = openBeforeFiltering.has(group);
      group.count.textContent = filtering ? formatCount(matched) : group.countLabel;
      total += matched;
    }
    if (!filtering) openBeforeFiltering = undefined;
    clear.hidden = !filtering;
    status.textContent = filtering ? (total ? formatCount(total) + " found." : "No cafés found. Try another name or city, or clear the filters.") : "";
  }

  function formatCount(total) {
    return total + (total === 1 ? " café" : " cafés");
  }

  function sync() {
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set("q",input.value.trim());
    else url.searchParams.delete("q");
    url.hash=groups.find(g=>g.region===state.value)?.element.id || "";
    history.replaceState(history.state,"",url);
    update();
  }
  function restore(){
    const group=groups.find(g=>g.element.id===location.hash.slice(1));
    state.value=group?.region || "";
    input.value=new URL(location.href).searchParams.get("q") || "";
    update();
    if (group) form.scrollIntoView({block:"start"});
  }
  input.addEventListener("input",sync);
  state.addEventListener("change",sync);
  form.addEventListener("submit",e=>{e.preventDefault();sync()});
  form.addEventListener("reset",e=>{e.preventDefault();input.value="";state.value="";sync();input.focus()});
  document.querySelectorAll(".directory-hero a[href^='#']").forEach(link=>link.addEventListener("click",e=>{
    const group=groups.find(g=>g.element.id===link.hash.slice(1));
    if (!group) return;
    e.preventDefault();state.value=group.region;input.value="";sync();form.scrollIntoView({block:"start"});
  }));
  window.addEventListener("hashchange",restore);
  form.hidden=false;
  restore();
  // Native fragment scrolling can run after the filters have opened a state.
  if (groups.some(g=>g.element.id===location.hash.slice(1))) {
    window.addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      if(state.value) form.scrollIntoView({block:'start',behavior:'instant'});
    })),{once:true});
  }
})();
