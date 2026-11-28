(() => {
  "use strict";

  const form = document.querySelector(".directory-filters");
  if (!form) return;

  const input = form.querySelector("input");
  const state = form.querySelector("select");
  const clear = form.querySelector("button[type=reset]");
  const status = document.querySelector(".directory-status");
  const shortcut = document.querySelector("[data-kerala-shortcut]");

  function normalize(value) {
    return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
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
    if (location.hash === "#kerala" && state.value !== "Kerala") {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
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

  function selectKerala() {
    if (groups.some(group => group.region === "Kerala")) {
      input.value = "";
      state.value = "Kerala";
      update();
    }
  }

  input.addEventListener("input", update);
  state.addEventListener("change", update);
  form.addEventListener("submit", event => { event.preventDefault(); update(); });
  form.addEventListener("reset", event => {
    event.preventDefault();
    input.value = "";
    state.value = "";
    update();
    input.focus();
  });
  shortcut.addEventListener("click", selectKerala);
  window.addEventListener("hashchange", event => {
    if (location.hash === "#kerala") selectKerala();
    else if (new URL(event.oldURL).hash === "#kerala" && state.value === "Kerala") {
      state.value = "";
      update();
    }
  });
  if (location.hash === "#kerala") selectKerala();
  else update();
  form.hidden = false;
})();
