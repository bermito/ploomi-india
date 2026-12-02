(() => {
  'use strict';
  const section = document.getElementById('weekly-order');
  const form = section?.querySelector('.po-form');
  if (!form) return;

  const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
  const weight = form.querySelector('[data-order-weight]');
  const unit = form.querySelector('[data-order-unit]');
  const servings = form.querySelector('[data-order-servings]');
  const recipe = form.querySelector('[data-order-recipe]');
  const quote = form.querySelector('[data-order-quote]');
  const error = form.querySelector('.po-error');
  const feedback = {
    drinks: 'Enter 1–5,000 whole espresso drinks per day.',
    days: 'Enter 1–7 whole open days per week.',
    dose: 'Enter 1–100 g per drink, to the nearest 0.1 g.',
    loss: 'Enter 0–50% dial-in loss, to the nearest 0.1%.'
  };

  function update() {
    const fields = form.elements;
    const problems = [];
    for (const [name, message] of Object.entries(feedback)) {
      const field = fields.namedItem(name);
      if (!field.validity.valid) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', error.id);
        problems.push(message);
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    }
    const dose = fields.dose.valueAsNumber;
    const loss = fields.loss.valueAsNumber;
    recipe.textContent = fields.dose.validity.valid && fields.loss.validity.valid
      ? number.format(dose) + ' g dose · ' + number.format(loss) + '% loss'
      : 'Check your recipe';
    error.textContent = problems.join(' ');
    if (problems.length) {
      weight.textContent = '—';
      unit.textContent = '';
      servings.textContent = 'Check the highlighted fields for your estimate.';
      quote.hidden = true;
      quote.removeAttribute('href');
      return;
    }

    const drinks = fields.drinks.valueAsNumber;
    const days = fields.days.valueAsNumber;
    const weeklyDrinks = drinks * days;
    const kg = weeklyDrinks * dose / (1000 * (1 - loss / 100));
    const grams = kg < 1;
    const amount = number.format(grams ? kg * 1000 : kg);
    const measure = grams ? 'g' : 'kg';
    weight.textContent = amount;
    unit.textContent = measure + ' / week';
    servings.textContent = number.format(weeklyDrinks) + ' espresso ' + (weeklyDrinks === 1 ? 'drink' : 'drinks') + ' a week.';
    const url = new URL('/contact/', location.origin);
    url.searchParams.set('interest', 'Wholesale coffee');
    url.searchParams.set('brew', 'Espresso');
    if (kg >= 0.01) url.searchParams.set('kg', kg.toFixed(2));
    url.searchParams.set('message', 'Please quote for about ' + amount + ' ' + measure + ' of espresso coffee per week.\nEstimate: ' + drinks + ' drinks a day × ' + days + ' open days per week, ' + dose + ' g per drink, ' + loss + '% loss.');
    quote.href = url.href;
    quote.textContent = 'Get a quote for ' + amount + ' ' + measure + '/week';
    quote.hidden = false;
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    update();
  });
  update();
  form.hidden = false;
  section.querySelector('[data-order-fallback]').hidden = true;
})();
