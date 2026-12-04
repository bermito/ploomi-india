(() => {
  'use strict';

  function choose(root, selector, current) {
    root.querySelectorAll(selector).forEach((button) => {
      button.setAttribute('aria-pressed', String(button === current));
    });
  }

  function originChart(root) {
    const production = {
      species: {
        whole: 80350, main: 78275, total: '80,350 tonnes in Kerala', first: 'Robusta', second: 'Arabica',
        centre: 'Robusta', summary: 'Robusta makes up 97.4% of Kerala’s estimated coffee crop. For your menu, ask which species is in the sample you tasted.'
      },
      wayanad: {
        whole: 78275, main: 68800, total: '78,275 tonnes of Kerala Robusta', first: 'Wayanad', second: 'Rest of Kerala',
        centre: 'Wayanad', summary: 'Wayanad accounts for 87.9% of Kerala’s estimated Robusta. Before naming Wayanad on a menu, confirm which component of your blend comes from there.'
      }
    };
    const number = new Intl.NumberFormat('en-IN');
    root.querySelectorAll('[data-pf-region]').forEach((button) => {
      button.addEventListener('click', () => {
        const item = production[button.dataset.pfRegion];
        const percentage = item.main / item.whole * 100;
        choose(root, '[data-pf-region]', button);
        root.querySelector('[data-pf-arc]').setAttribute('stroke-dasharray', percentage + ' 100');
        const labels = {
          pct: percentage.toFixed(1) + '%', centre: item.centre, total: item.total, first: item.first,
          'first-val': number.format(item.main) + ' t', second: item.second,
          'second-val': number.format(item.whole - item.main) + ' t', take: item.summary
        };
        Object.entries(labels).forEach(([key, value]) => {
          root.querySelector('[data-pf-' + key + ']').textContent = value;
        });
      });
    });
  }

  function sampleFlight(root) {
    const entry = root.querySelector('[data-pf-note]');
    const stages = {
      recipe: ['Recipe', 'Record the dry dose, drink yield, brew time and grinder setting.'],
      black: ['Black coffee', 'Taste it black and as it cools. Describe the aroma, texture and finish.'],
      milk: ['House drink', 'Use your usual milk and cup size. Which flavours carry through?'],
      decision: ['Decision', 'Which drink would you serve this in? Note one thing the next barista should retest.']
    };
    const notes = new Map();
    let cup = 'A';
    let stage = 'recipe';
    function show() {
      entry.value = notes.get(cup + '-' + stage) || '';
      root.querySelector('[data-pf-note-label]').textContent = 'Cup ' + cup + ' · ' + stages[stage][0];
      root.querySelector('[data-pf-hint]').textContent = stages[stage][1];
    }
    entry.addEventListener('input', () => notes.set(cup + '-' + stage, entry.value));
    root.querySelectorAll('[data-pf-cup]').forEach((button) => {
      button.addEventListener('click', () => {
        cup = button.dataset.pfCup;
        choose(root, '[data-pf-cup]', button);
        show();
      });
    });
    root.querySelectorAll('[data-pf-stage]').forEach((button) => {
      button.addEventListener('click', () => {
        stage = button.dataset.pfStage;
        choose(root, '[data-pf-stage]', button);
        show();
      });
    });
  }

  function quoteComparison(root) {
    const fields = Array.from(root.querySelectorAll('[data-pf-input]'));
    const currency = new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2
    });
    const comparison = root.querySelector('[data-pf-difference]');
    function recalculate() {
      const values = {};
      let valid = true;
      fields.forEach((input) => {
        const usable = Number.isFinite(input.valueAsNumber) && input.validity.valid;
        input.setAttribute('aria-invalid', String(!usable));
        if (!usable) valid = false;
        values[input.dataset.pfInput] = input.valueAsNumber;
      });
      const usableGrams = values.kg * 1000 * (1 - values.waste / 100);
      const costs = ['A', 'B'].map((key) => {
        const total = values.kg * values['price' + key] + values['freight' + key];
        return total / usableGrams * values['dose' + key];
      });
      valid = valid && costs.every(Number.isFinite);
      const highest = Math.max(...costs);
      ['A', 'B'].forEach((key, index) => {
        root.querySelector('[data-pf-cost="' + key + '"]').textContent = valid ? currency.format(costs[index]) : '—';
        const share = valid && highest > 0 ? costs[index] / highest * 100 : 0;
        root.querySelector('[data-pf-bar="' + key + '"]').style.width = share + '%';
      });
      if (!valid) {
        comparison.textContent = 'Enter a number in each field. Order size and dose must be positive, and waste must be below 100%.';
        return;
      }
      const pennies = costs.map((amount) => Math.round((amount + Number.EPSILON) * 100));
      if (pennies[0] === pennies[1]) {
        comparison.textContent = 'Both quotes have the same coffee cost per drink to the nearest paisa.';
        return;
      }
      const cheaper = pennies[0] < pennies[1] ? 'A' : 'B';
      const delta = Math.abs(pennies[0] - pennies[1]) / 100;
      comparison.textContent = 'Quote ' + cheaper + ' costs ' + currency.format(delta) + ' less per drink.';
    }
    root.addEventListener('input', recalculate);
    recalculate();
  }

  [
    ['[data-pf-origin]', originChart], ['[data-pf-samples]', sampleFlight], ['[data-pf-quotes]', quoteComparison]
  ].forEach(([selector, initialise]) => {
    document.querySelectorAll(selector).forEach((root) => {
      initialise(root);
      root.classList.add('pf-ready');
    });
  });
})();
