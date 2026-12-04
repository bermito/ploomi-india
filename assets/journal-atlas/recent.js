(() => {
  "use strict";

  function revealControls(section) {
    section.querySelectorAll("[data-pa-controls]").forEach(control => { control.hidden = false; });
  }

  function bindMachine(section) {
    const notes = {
      "1": ["One basket brewing", "The next prepared portafilter waits until this group is free. A double basket can serve two small drinks if your recipe splits the shot."],
      "2": ["Two baskets brewing together", "Two prepared portafilters can extract side by side. Time the grinder, milk steaming and handoff during your test to see how many finished drinks your team can serve."]
    };
    const buttons = section.querySelectorAll("[data-pa-size]");
    const drawings = section.querySelectorAll("[data-pa-machine-drawing]");
    buttons.forEach(button => button.addEventListener("click", () => {
      const size = button.dataset.paSize;
      buttons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
      drawings.forEach(drawing => { drawing.style.display = drawing.dataset.paMachineDrawing === size ? "" : "none"; });
      section.querySelector("[data-pa-machine-claim]").textContent = notes[size][0];
      section.querySelector("[data-pa-machine-copy]").textContent = notes[size][1];
    }));
    revealControls(section);
  }

  function bindLabel(section) {
    const details = {
      name: ["Café name", "Ferry Road Café is a fictional example. Use the name your regulars know from the sign above your door."],
      coffee: ["Coffee name", "“House espresso” tells a regular which bag contains the coffee they just drank. Match it to the name your baristas use at the counter."],
      format: ["Format and weight", "“Whole beans · 250 g” tells a customer how much coffee they’re taking home and whether they’ll need a grinder. Give a pre-ground version its own format line."],
      taste: ["Tasting notes", "“Cocoa · Almond” describes this example coffee’s flavour. Taste your own lot before choosing the words you print."],
      brew: ["A recipe to try", "For example, start with 18 g of coffee and aim for 36 g of espresso in the cup. Print the starting recipe you tested with this coffee."],
      batch: ["Batch reference", "An example code such as FR-07 can link the pouch to your packing records. Agree on the format with your roaster before printing."]
    };
    const faces = section.querySelectorAll("[data-pa-side]");
    const panels = section.querySelectorAll("[data-pa-panel]");
    const points = section.querySelectorAll("[data-pa-detail]");
    function selectPoint(button) {
      points.forEach(point => point.setAttribute("aria-pressed", String(point === button)));
      const detail = details[button.dataset.paDetail];
      section.querySelector("[data-pa-label-heading]").textContent = detail[0];
      section.querySelector("[data-pa-label-copy]").textContent = detail[1];
    }
    points.forEach(point => {
      point.disabled = false;
      point.addEventListener("click", () => selectPoint(point));
    });
    faces.forEach(button => button.addEventListener("click", () => {
      const side = button.dataset.paSide;
      if (button.getAttribute("aria-pressed") === "true") return;
      section.dataset.paFace = side;
      faces.forEach(face => face.setAttribute("aria-pressed", String(face === button)));
      panels.forEach(panel => {
        panel.hidden = panel.dataset.paPanel !== side;
        if (!panel.hidden) selectPoint(panel.querySelector("[data-pa-detail]"));
      });
    }));
    revealControls(section);
  }

  function bindShelf(section) {
    const calculator = document.getElementById("coffee-calculator");
    const form = calculator?.querySelector("form");
    const total = calculator?.querySelector("[data-total]");
    if (!form || !total) return;
    const drinks = form.elements.namedItem("drinks");
    const days = form.elements.namedItem("days");
    const dose = form.elements.namedItem("dose");
    const loss = form.elements.namedItem("loss");
    if (!drinks || !days || !dose || !loss) return;
    const controls = section.querySelectorAll("[data-pa-change]");
    const bags = Array.from(section.querySelectorAll("[data-pa-bags] use"));
    const heading = section.querySelector("[data-pa-shelf-heading]");
    const copy = section.querySelector("[data-pa-shelf-copy]");
    const more = section.querySelector("[data-pa-more]");
    const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
    const blend = form.elements.namedItem("blend");
    const split = form.elements.namedItem("split");
    const key = section.querySelector("[data-pa-shelf-key]");
    const legendRows = section.querySelectorAll("[data-pa-stock]");
    function quantity(kg) {
      return kg < 1 ? number.format(kg * 1000) + " g" : number.format(kg) + " kg";
    }
    function update() {
      const drinksValid = drinks.validity.valid;
      section.querySelector("[data-pa-drinks]").textContent = drinksValid ? number.format(drinks.valueAsNumber) : "—";
      controls.forEach(control => {
        const decrease = Number(control.dataset.paChange) < 0;
        control.disabled = !drinksValid || (decrease ? drinks.valueAsNumber <= Number(drinks.min) : drinks.valueAsNumber >= Number(drinks.max));
      });
      const valid = [drinks, days, dose, loss].every(field => field.validity.valid);
      let count = 0;
      let stocks = [];
      let colours = [];
      let title = "Check your calculator inputs";
      let description = "Enter a valid drinks count, number of open days, dose and loss above to see your shelf.";
      if (valid) {
        // Both decimal inputs have a step of 0.1. Integer arithmetic keeps bag rounding exact at whole-kilo boundaries.
        const numerator = drinks.valueAsNumber * days.valueAsNumber * Math.round(dose.valueAsNumber * 10);
        const denominator = 10 * (1000 - Math.round(loss.valueAsNumber * 10));
        const choice = blend?.value;
        const houseShare = choice === "both" ? Number(split.value) : (choice === "house" ? 100 : 0);
        const named = ["both", "house", "tiramisu"].includes(choice);
        const shares = named ? [["house", houseShare], ["tiramisu", 100 - houseShare]] : [["unassigned", 100]];
        stocks = shares.filter(([, percent]) => percent > 0).map(([id, percent]) => {
          const kg = numerator * percent / (100 * denominator);
          return { id, kg, count: Math.ceil(numerator * percent / (100 * denominator)) };
        });
        count = stocks.reduce((sum, stock) => sum + stock.count, 0);
        const visible = Math.min(count, bags.length);
        // When both blends exceed the display capacity, keep each represented on the shelf.
        const firstSlots = stocks.length === 1 ? visible : Math.max(1, Math.min(visible - 1, Math.round(visible * stocks[0].count / count)));
        colours = Array.from({ length: visible }, (_, index) => index < firstSlots ? stocks[0].id : stocks[1].id);
        title = number.format(count) + " one-kilo " + (count === 1 ? "bag" : "bags");
        const display = total.textContent.trim();
        const usage = display && display !== "—" ? display : quantity(numerator / denominator);
        description = "Estimated espresso use is " + usage + ". ";
        const remainingGrams = 1000 * (count * denominator - numerator) / denominator;
        if (remainingGrams === 0) {
          description += "This order covers the estimated week exactly.";
        } else {
          let balance;
          if (remainingGrams < 1) balance = "less than 1 g";
          else if (remainingGrams < 1000 && remainingGrams > 999) balance = "just under 1 kg";
          else if (remainingGrams === 1000) balance = "1 kg";
          else if (remainingGrams > 1000) balance = "about " + number.format(remainingGrams / 1000) + " kg";
          else balance = "about " + number.format(Math.round(remainingGrams)) + " g";
          description += (stocks.length > 1 ? "Rounding each blend to whole bags leaves " : "Buying whole bags leaves ") + balance + " for the next week.";
        }
      }
      bags.forEach((bag, index) => {
        bag.style.display = index < count ? "" : "none";
        bag.dataset.paStockBag = colours[index] || "";
      });
      key.hidden = !stocks.some(stock => stock.id !== "unassigned");
      legendRows.forEach(row => {
        const stock = stocks.find(item => item.id === row.dataset.paStock);
        row.hidden = !stock;
        if (!stock) return;
        const label = number.format(stock.count) + (stock.count === 1 ? " bag" : " bags") + " · " + quantity(stock.kg) + " needed";
        const detail = row.querySelector("[data-pa-stock-copy]");
        if (detail.textContent !== label) detail.textContent = label;
      });
      const extra = count - bags.length;
      more.hidden = extra <= 0;
      if (extra > 0) more.textContent = "+ " + number.format(extra) + " more " + (extra === 1 ? "bag" : "bags");
      if (heading.textContent !== title) heading.textContent = title;
      if (copy.textContent !== description) copy.textContent = description;
    }

    controls.forEach(control => control.addEventListener("click", () => {
      if (!drinks.validity.valid) return;
      const value = drinks.valueAsNumber + Number(control.dataset.paChange);
      drinks.value = String(Math.max(Number(drinks.min), Math.min(Number(drinks.max), value)));
      drinks.dispatchEvent(new Event("input", { bubbles: true }));
    }));
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    new MutationObserver(update).observe(total, { childList: true, characterData: true, subtree: true });
    update();
    revealControls(section);
  }

  document.querySelectorAll("[data-pa-machine]").forEach(bindMachine);
  document.querySelectorAll("[data-pa-label]").forEach(bindLabel);
  document.querySelectorAll("[data-pa-weekly]").forEach(bindShelf);
})();
