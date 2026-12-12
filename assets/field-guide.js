(() => {
  const root = document.querySelector('[data-state-story]');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const kerala = root.dataset.stateStory === 'kerala';
  const clean = text => text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
    .replace(/\bmysore\b/g,'mysuru').replace(/\bbangalore\b/g,'bengaluru').replace(/\bcochin\b/g,'kochi')
    .replace(/\bcalicut\b/g,'kozhikode').replace(/\btrivandrum\b/g,'thiruvananthapuram').replace(/\balleppey\b/g,'alappuzha');
  const cards = [...root.querySelectorAll('.field-card')].map(el=>({el,key:clean(el.dataset.find),tags:el.dataset.tags.split('|')}));
  const input = $('#district-search'), choices = [...root.querySelectorAll('.field-chips button')];
  let chosen = 0;
  function filter(){
    const words = clean(input.value).split(' ');
    let n=0;
    cards.forEach(({el,key,tags})=>{
      el.hidden = !!((chosen && !tags.includes(choices[chosen].textContent)) || words.some(w=>!key.includes(w)));
      if (!el.hidden) n++;
    });
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
    $('#matches').textContent = n ? n+' of '+cards.length+' districts' : 'No matches. Try another name or clear the filters.';
  }
  choices.forEach((b,i)=>b.addEventListener('click',()=>{chosen=i;filter()}));
  input.addEventListener('input',filter);
  $('#reset-guide').addEventListener('click',()=>{input.value='';chosen=0;cards.forEach(({el})=>el.querySelector('details').open=false);filter();input.focus()});
  filter();
  function crop(){
    const [a,b]=$('#crop-area').value.split(',').map(Number), x=a/(a+b)*100;
    $('.field-bar').style.setProperty('--share',x+'%');
    $('#crop-numbers').textContent='Arabica  '+a.toLocaleString('en-IN')+' t ('+x.toFixed(1)+'%)  ·  Robusta  '+b.toLocaleString('en-IN')+' t ('+(100-x).toFixed(1)+'%)';
  }
  function brew(){
    const n=Number($('#brew-size').value);
    $('#brew-dose').textContent=kerala ? (15*n)+' g coffee  ·  '+(240*n)+' ml water' : (15*n)+' g coffee  ·  '+(55*n)+' ml water  ·  milk to taste';
  }
  function cost(){
    const fields = ['price','grams','cups'].map(k=>$('#'+k));
    const [p,g,n] = fields.map(e=>e.valueAsNumber);
    $('#cup-cost').textContent=fields.every(e=>e.value && e.validity.valid) && Number.isFinite(p*g/n) ?
      (p*g/1000/n).toLocaleString('en-IN',{style:'currency',currency:'INR'})+' per cup' : 'Enter a positive price and weight, and a whole number of cups.';
  }
  $('#crop-area').addEventListener('change',crop);$('#brew-size').addEventListener('change',brew);
  $('.field-inputs').addEventListener('input',cost);crop();brew();cost();
  root.querySelectorAll('.field-search,.field-widget').forEach(e=>e.hidden=false);
})();
