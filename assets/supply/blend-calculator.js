(() => {
  "use strict";

  const numbers = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  const blendNames = { house: "House Blend", tiramisu: "Tiramisu Blend", both: "Both blends", recommend: "Help me choose" };
  const limits = {
    drinks: "Enter 1–5,000 whole drinks per day.",
    days: "Enter 1–7 whole open days per week.",
    dose: "Enter a dose from 1 to 100 g, to the nearest 0.1 g.",
    loss: "Enter a loss from 0 to 50%, to the nearest 0.1%."
  };

  function quantity(kg) {
    return kg < 1 ? numbers.format(kg * 1000) + " g" : numbers.format(kg) + " kg";
  }

  function bind(section) {
    const form = section.querySelector("form");
    const fields = form.elements;
    const find = selector => section.querySelector(selector);
    const total = find("[data-total]");
    const result = find("[data-yield]");
    const allocation = find("[data-allocation]");
    const rows = find("[data-blend-rows]");
    const bar = find("[data-house-bar]");
    const error = find("[data-error]");
    const recipe = find("[data-recipe]");
    const quote = find("[data-estimate-quote]");
    const contact = new URL(quote.getAttribute("href"), document.baseURI);
    const sampleForm = new URL("../samples/", contact);
    const productDir = new URL("../coffees/", contact);
    const sample = document.createElement("a");
    sample.className = "ip-link";
    sample.dataset.estimateSamples = "";
    sample.textContent = "Request paid samples";
    const actions = document.createElement("div");
    actions.className = "ip-direct";
    quote.before(actions);
    actions.append(quote, sample);
    const buyerLinks = [];
    for (const anchor of document.querySelectorAll("main a[href]")) {
      if (section.contains(anchor) || anchor.hasAttribute("data-pin-contact")) continue;
      const url = new URL(anchor.href);
      if (url.origin !== contact.origin) continue;
      const wholesaleQuote = url.pathname === contact.pathname && (url.searchParams.get("interest") || "Wholesale coffee") === "Wholesale coffee";
      if (wholesaleQuote ||
          url.pathname === sampleForm.pathname || url.pathname.startsWith(productDir.pathname)) {
        buyerLinks.push({ anchor, url });
      }
    }
    const pinChecker = document.querySelector("[data-pin-widget] input[name=pin]");
    const split = find(".bc-split");
    let area = section.dataset.area;
    let city = section.dataset.city;
    const market = new URLSearchParams(location.search).get("market")?.trim().toLowerCase();
    if (market && area && !city && area !== "Kerala") {
      const places = document.querySelectorAll("[data-market-list] li[data-place]");
      const selected = Array.from(places).find(item => item.dataset.place.toLowerCase() === market);
      if (selected) {
        city = selected.dataset.place;
        area = city + ", " + area;
        const context = document.createElement("p");
        context.className = "bc-market";
        context.textContent = "Planning for " + area;
        find(".bc-heading h2").after(context);
      }
    }
    error.id = "coffee-estimate-error";
    let edited = false;

    function transfer(url, pin, picks, kg, fromPlanner) {
      const params = url.searchParams;
      if (area) params.set("area", city && area.startsWith(city + ", ") ? area.slice(city.length + 2) : area);
      if (city) params.set("city", city);
      if (pin) params.set("pin", pin);
      if (fields.format.value) params.set("format", fields.format.value);
      if (fromPlanner) {
        params.set("brew", "Espresso");
        if (kg >= .01) params.set("kg", kg.toFixed(2));
        if (!params.has("blend")) picks.forEach(key => params.append("blend", key));
      }
      return url;
    }

    function updateBuyerLinks(pin, picks, kg, estimateQuote) {
      for (const { anchor, url } of buyerLinks) {
        if (edited && estimateQuote && url.pathname === contact.pathname) anchor.href = estimateQuote.href;
        else anchor.href = transfer(new URL(url), pin, picks, kg, edited).href;
      }
    }

    function update() {
      const blend = fields.blend.value;
      const isSplit = blend === "both";
      const picks = isSplit ? ["house", "tiramisu"] : [blend];
      split.hidden = !isSplit;
      fields.split.disabled = !isSplit;
      const invalid = Object.keys(limits).filter(name => !fields[name].validity.valid);
      const pin = fields.pin.value.trim();
      const badPin = pin !== "" && !/^[1-9][0-9]{5}$/.test(pin);
      for (const name of [...Object.keys(limits), "pin"]) {
        if (invalid.includes(name) || (name === "pin" && badPin)) {
          fields[name].setAttribute("aria-invalid", "true");
          fields[name].setAttribute("aria-describedby", error.id);
        } else {
          fields[name].removeAttribute("aria-invalid");
          fields[name].removeAttribute("aria-describedby");
        }
      }
      const problems = invalid.map(name => limits[name]);
      if (badPin) problems.push("Enter a six-digit Indian delivery PIN, or leave it blank.");
      error.textContent = problems.join(" ");
      error.hidden = problems.length === 0;
      for (const action of [quote, sample]) {
        action.hidden = problems.length > 0;
        if (action.hidden) action.removeAttribute("href");
      }
      if (problems.length) updateBuyerLinks(badPin ? "" : pin, picks, 0);
      const dose = fields.dose.valueAsNumber;
      const loss = fields.loss.valueAsNumber;
      recipe.textContent = invalid.includes("dose") || invalid.includes("loss") ? "Check your recipe" :
        numbers.format(dose) + " g per drink · " + numbers.format(loss) + "% loss";
      if (invalid.length) {
        total.textContent = "—";
        result.textContent = "";
        allocation.hidden = true;
        return;
      }

      const drinks = fields.drinks.valueAsNumber;
      const days = fields.days.valueAsNumber;
      const usable = 1 - loss / 100;
      const kg = drinks * days * dose / (1000 * usable);
      const perBag = Math.floor((1000 * usable) / dose + 1e-10);
      total.textContent = quantity(kg);
      result.textContent = "About " + numbers.format(perBag) + " complete drinks per 1 kg of coffee at this recipe.";
      let housePct = 0;
      if (blend === "house") housePct = 100;
      if (isSplit) housePct = Number(fields.split.value);
      const shares = [
        { name: blendNames.house, pct: housePct },
        { name: blendNames.tiramisu, pct: 100 - housePct }
      ].filter(share => share.pct > 0);
      const assigned = blend !== "recommend";
      rows.replaceChildren();
      allocation.hidden = !assigned;
      const breakdown = [];
      if (assigned) {
        bar.style.width = housePct + "%";
        for (const share of shares) {
          const amount = quantity(kg * share.pct / 100);
          const row = document.createElement("div");
          row.className = "bc-row";
          const name = document.createElement("span");
          name.textContent = share.name + " · " + share.pct + "%";
          const weight = document.createElement("strong");
          weight.textContent = amount;
          row.append(name, weight);
          rows.append(row);
          breakdown.push(share.name + " " + share.pct + "% (" + amount + "/week)");
        }
      }
      if (badPin) return;
      const link = transfer(new URL(contact), pin, picks, kg, true);
      const params = link.searchParams;
      params.set("interest", isSplit ? "House and Tiramisu Blends" : blend === "recommend" ? "Wholesale coffee" : blendNames[blend]);
      const message = ["Please quote for about " + quantity(kg) + " of espresso coffee per week."];
      if (area) message.push("Wholesale area: " + area + ".");
      message.push("Blend: " + (assigned ? breakdown.join(" / ") : "Help me choose") + ".");
      message.push("Estimate: " + drinks + " drinks a day × " + days + " open days per week, " + dose + " g per drink, " + loss + "% loss.");
      params.set("message", message.join("\n"));
      quote.href = link.href;
      sample.href = transfer(new URL(sampleForm), pin, picks, kg, true).href;
      updateBuyerLinks(pin, picks, kg, link);
    }

    // Keep the optional PIN consistent with the delivery checker on the same page.
    if (pinChecker) {
      if (pinChecker.value && !fields.pin.value) fields.pin.value = pinChecker.value;
      pinChecker.addEventListener("input", () => {
        fields.pin.value = pinChecker.value;
        update();
      });
      fields.pin.addEventListener("input", () => {
        if (pinChecker.value !== fields.pin.value) {
          pinChecker.value = fields.pin.value;
          pinChecker.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
    }
    function edit() { edited = true; update(); }
    form.addEventListener("input", edit);
    form.addEventListener("change", edit);
    form.addEventListener("submit", event => { event.preventDefault(); update(); });
    update();
    form.hidden = false;
  }

  document.querySelectorAll("[data-calculator]").forEach(bind);
})();
