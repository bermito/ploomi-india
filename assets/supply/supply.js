(() => {
  "use strict";

  const contactNumber = "919847599828";
  const whatsApp = message => "https://wa.me/" + contactNumber + "?text=" + encodeURIComponent(message);
  const displayName = value => value.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase());

  function bindPinChecker(widget) {
    const form = widget.querySelector("form");
    const input = form.elements.pin;
    const result = widget.querySelector(".pin-result");
    const status = widget.querySelector("[data-pin-status]");
    const locationPath = widget.dataset.contact;
    form.hidden = false;

    function hideResult() {
      result.hidden = true;
      status.textContent = "";
    }

    input.addEventListener("input", hideResult);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const pin = input.value.trim();
      if (!/^[1-9][0-9]{5}$/.test(pin)) {
        hideResult();
        input.focus();
        return;
      }

      // A PIN can serve multiple postal districts or cross a state border.
      const matches = (window.ploomiPostalAreas || []).filter(group =>
        (" " + group[2] + " ").includes(" " + pin + " ")
      );
      const labels = [...new Set(matches.map(group =>
        displayName(group[1]) + ", " + displayName(group[0])
      ))];
      const place = labels.length ? labels.join(" / ") : "";
      status.textContent = place ? pin + " · " + place : "Delivery enquiry for PIN " + pin;
      const detail = result.querySelector("[data-pin-detail]");
      detail.textContent = place
        ? "We’ll check this route with our courier and confirm the estimated delivery date for your order."
        : "We’ll verify this PIN and the estimated delivery date with our courier. Include your town or village in the message.";
      const area = widget.dataset.area;
      const enquiry = "Hello Ploomi, please check courier delivery to PIN " + pin +
        (place ? " (" + place + ")" : "") + " for a wholesale coffee order." +
        (area ? " I was viewing your " + area + " supply page." : "");
      result.querySelector("[data-pin-whatsapp]").href = whatsApp(enquiry);
      const other = new URL(locationPath, document.baseURI);
      other.searchParams.set("message", enquiry);
      result.querySelector("[data-pin-contact]").href = other.href;

      const pickup = result.querySelector("[data-pickup]");
      pickup.hidden = pin !== "673001";
      if (!pickup.hidden) {
        pickup.querySelector("a").href = whatsApp("Hello Ploomi, my PIN is 673001. I’d like to arrange a coffee tasting or collection. What times are available?");
      }
      result.hidden = false;
      result.focus();
    });
  }

  function bindAreaSearch(picker) {
    const panel = picker.closest("section");
    const links = [...panel.querySelectorAll("[data-area-name]")];
    const status = panel.querySelector("[data-found]");
    const box = picker.querySelector("input");
    picker.hidden = false;
    box.addEventListener("input", () => {
      const query = box.value.trim().toLowerCase();
      const count = links.filter(item => {
        item.hidden = !item.dataset.areaName.toLowerCase().includes(query);
        return !item.hidden;
      }).length;
      status.textContent = query ? (count ? count + (count === 1 ? " match." : " matches.") :
        "No match. Try a state or district name, or check your PIN below.") : "";
    });
  }

  function bindCalculator(form) {
    const fields = form.elements;
    const output = form.querySelector("output");
    const quote = form.querySelector("[data-weekly-quote]");
    const quoteBase = quote.getAttribute("href");
    function update() {
      if (!form.checkValidity()) {
        output.textContent = "Enter a value within the range shown for each field.";
        quote.hidden = true;
        return;
      }
      const drinks = fields.drinks.valueAsNumber;
      const days = fields.days.valueAsNumber;
      const dose = fields.dose.valueAsNumber;
      const usable = 1 - fields.loss.valueAsNumber / 100;
      const requiredKg = drinks * days * dose / (1000 * usable);
      const perBag = Math.floor(1000 * usable / dose);
      const formatted = requiredKg.toLocaleString("en-IN", { maximumFractionDigits: 2 });
      output.textContent = formatted + " kg per week · about " + perBag + " complete drinks per 1 kg bag at this dose and allowance.";
      const link = new URL(quoteBase, document.baseURI);
      if (requiredKg >= 0.01 && requiredKg <= 10000) link.searchParams.set("kg", requiredKg.toFixed(2));
      link.searchParams.set("message", "Please quote for approximately " + formatted + " kg a week for our café.");
      quote.href = link.href;
      quote.hidden = false;
    }
    form.hidden = false;
    form.addEventListener("input", update);
    form.addEventListener("submit", event => { event.preventDefault(); update(); });
    update();
  }

  document.querySelectorAll("[data-pin-widget]").forEach(bindPinChecker);
  document.querySelectorAll(".area-filter").forEach(bindAreaSearch);
  document.querySelectorAll("form.guide-calculator").forEach(bindCalculator);
})();

