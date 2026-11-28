(() => {
  "use strict";

  // Both directories use these district and town names to open the same page.
  const keralaTowns = {
    Alappuzha: ["Alleppey", "Cherthala", "Kayamkulam"],
    Ernakulam: ["Kochi", "Cochin", "Fort Kochi", "Aluva", "Angamaly", "Muvattupuzha"],
    Idukki: ["Munnar", "Thodupuzha", "Kattappana"],
    Kannur: ["Cannanore", "Thalassery", "Tellicherry", "Payyanur"],
    Kasaragod: ["Kanhangad", "Nileshwaram"],
    Kollam: ["Quilon", "Karunagappally", "Kottarakkara", "Ashtamudi Lake"],
    Kottayam: ["Pala", "Changanassery", "Kumarakom"],
    Kozhikode: ["Calicut", "Vadakara", "Koyilandy"],
    Malappuram: ["Manjeri", "Tirur", "Perinthalmanna"],
    Palakkad: ["Palghat", "Ottapalam", "Pattambi"],
    Pathanamthitta: ["Adoor", "Thiruvalla"],
    Thiruvananthapuram: ["Trivandrum", "Neyyattinkara", "Varkala", "Kazhakkoottam"],
    Thrissur: ["Trichur", "Guruvayur", "Irinjalakuda"],
    Wayanad: ["Kalpetta", "Mananthavady", "Sulthan Bathery", "Sultan Bathery"]
  };

  function normalize(value) {
    return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function bindFinder(form) {
    const panel = form.closest("section");
    const list = panel.querySelector(".supply-areas");
    const status = panel.querySelector("[data-found]");
    const pinLink = panel.querySelector("[data-area-pin]");
    const box = form.querySelector("input");
    const districtBase = form.dataset.districtBase;
    const entries = [];

    function indexItem(item, name, aliases, isDistrict) {
      const names = [name, ...aliases].map(normalize);
      const qualified = new Set();
      for (const candidate of names) {
        if (candidate !== names[0]) qualified.add(candidate + " " + names[0]);
        if (isDistrict) {
          qualified.add(candidate + " kerala");
          qualified.add(candidate + " " + names[0] + " kerala");
        }
      }
      entries.push({ item, names, qualified, browse: !districtBase || !isDistrict });
    }

    for (const item of list.children) {
      const name = item.querySelector("a").textContent.trim();
      const aliases = districtBase ? (item.dataset.areaNames || "").split("|").filter(Boolean) : keralaTowns[name] || [];
      indexItem(item, name, aliases, !districtBase);
    }
    if (districtBase) {
      for (const [name, towns] of Object.entries(keralaTowns)) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = districtBase + name.toLowerCase() + "/";
        link.textContent = name + " district, Kerala";
        item.append(link);
        list.append(item);
        indexItem(item, name, towns, true);
      }
    }

    function update() {
      const text = box.value.trim();
      const name = normalize(text);
      const query = normalize(name.replace(/\bdistrict\b/g, "")) || name;
      let matches = [];
      if (!text || (!districtBase && query === "kerala")) {
        matches = entries.filter(entry => entry.browse);
      } else if (query) {
        matches = entries.filter(entry => entry.names.includes(query) || entry.qualified.has(query));
        if (!matches.length) matches = entries.filter(entry => entry.names.some(candidate => candidate.includes(query)));
      }
      const visible = new Set(matches);
      for (const entry of entries) entry.item.hidden = !visible.has(entry);
      status.textContent = "";
      if (text) {
        status.textContent = matches.length ? matches.length + (matches.length === 1 ? " match." : " matches.") :
          "No matching area. Try another spelling or check your delivery PIN.";
      }
      pinLink.hidden = !text || matches.length > 0;
      return matches;
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!box.value.trim()) return;
      const matches = update();
      if (matches.length === 1) matches[0].item.querySelector("a").click();
      if (matches.length > 1) matches[0].item.querySelector("a").focus();
    });
    box.addEventListener("input", update);
    update();
    form.hidden = false;
  }

  document.querySelectorAll("form.area-filter").forEach(bindFinder);
})();
