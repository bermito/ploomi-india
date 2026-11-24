(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const tabs = all('[data-tab]');
  const profiles = all('[data-profile]');
  const knownTabs = tabs.map(el => el.dataset.tab);
  const blends = {house:'House Blend', tiramisu:'Tiramisu Blend'};
  const pours = {dot:'Start with a steady cup and a centred dot of milk.', drop:'Bring the spout closer to the surface. Practise placing a clean drop.', heart:'Finish the shape with a fine stream drawn through the centre.'};
  const shots = {fast:'If the same dose reaches your usual yield early, try a small move finer and taste the next shot.', slow:'If your usual yield takes longer, check the dose and distribution first. Try a small move coarser and taste again.'};
  const machines = {filter:'How many filter coffees go out in your busiest hour? We’ll talk through batch size, holding time and counter space.', espresso:'How many milk drinks do you serve at once? We’ll talk through machine size, grinder and counter layout.'};
  const params = new URLSearchParams(location.search);
  const state = {tab:'coffee',blend:params.get('blend') === 'tiramisu' ? 'tiramisu' : 'house',serve:params.get('serve') === 'milk' ? 'milk' : 'black',pour:'dot',shot:'fast',machine:'filter'};
  let planned = false;
  const rateByBlend = {house:'',tiramisu:''};
  const weight = $('#weight'), dose = $('#dose'), rate = $('#rate');
  const fmt = new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
  const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
  const money = value => rupees.format(value);
  const fieldValue = el => el.validity.valid && el.value.trim() && Number.isFinite(el.valueAsNumber) ? el.valueAsNumber : null;
  const $scene = name => $('.scene-'+name);
  let activeTrigger = null;
  let trainingTimers = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function selectButtons(attribute,value) {
    all('[data-'+attribute+']').forEach(button => button.setAttribute('aria-pressed',String(button.getAttribute('data-'+attribute) === value)));
  }
  function animateOnce(el,cls) {
    if (!el || reduced.matches) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  async function loadLayers(name) {
    const scene = $scene(name);
    if (!scene || scene.dataset.loading) return;
    scene.dataset.loading='true';
    try {
      await Promise.all(Array.from(scene.querySelectorAll('[data-layer]'), img => new Promise((ok,fail)=>{
        img.onload = ok;
        img.onerror = fail;
        img.src = 'assets/counter/'+img.dataset.layer+'.webp';
      })));
      scene.classList.add('layered');
    } catch { delete scene.dataset.loading; }
  }
  function calculate() {
    const kg = fieldValue(weight), grams = fieldValue(dose), price = fieldValue(rate);
    const ok = kg>0 && grams>=1 && grams<=100;
    let error = '';
    if (!ok) error = 'Enter a positive weekly quantity and a dose between 1 and 100 g.';
    else if ((rate.value || rate.validity.badInput) && !(price>0)) error = 'Enter a positive price or leave your quote empty.';
    const count = ok ? Math.floor((kg*1000)/grams + 1e-9) : null;
    $('[data-yield-brief]').textContent = ok ? fmt.format(kg)+' kg ≈ '+fmt.format(count)+' double shot'+(count===1?'':'s') : 'Plan your weekly coffee';
    $('#full-yield').textContent = ok ? fmt.format(count)+' whole double shot'+(count===1?'':'s')+' at '+fmt.format(grams)+' g, before dial-in and wastage.' : '';
    $('#cost-output').textContent = ok && price>0 ? money(kg*price)+' per week · '+money(grams*price/1000)+' in beans per double shot.' : '';
    $('#calc-error').textContent=error;
    const fallback = new URLSearchParams({blend:state.blend,serve:state.serve});
    if (kg>0) fallback.set('kg',String(kg));
    $('[data-enquire="coffee"]').href='samples/index.html?'+fallback;
  }
  function updateCoffee(lift) {
    profiles.forEach(p=>{p.hidden=p.dataset.profile!==state.blend;});
    all('[data-taste]').forEach(p=>{p.hidden=p.dataset.taste!==state.serve;});
    selectButtons('blend',state.blend);
    selectButtons('serve',state.serve);
    if(lift) $scene('drawer').dataset.picked=state.blend;
    $('#blend-guide').href='coffees/'+state.blend+'/index.html';
    rate.value=rateByBlend[state.blend];
    calculate();
  }
  function drawPour(value,move) {
    state.pour=value;
    selectButtons('pour',value);
    $scene('training').dataset.pour=value;
    $('#pour-tip').textContent=pours[value];
    if(move) animateOnce($scene('training'),'pouring');
  }
  function stopTraining() {
    trainingTimers.forEach(id=>clearTimeout(id));
    trainingTimers=[];
  }
  function changeTab(name,move=false) {
    if(!knownTabs.includes(name)) name='coffee';
    stopTraining();
    state.tab=name;
    tabs.forEach(link=>{
      const active=link.dataset.tab===name, panel=document.getElementById(link.dataset.tab);
      link.setAttribute('aria-selected',String(active)); link.tabIndex=active?0:-1; panel.hidden=!active;
    });
    const art = name==='coffee'?'drawer':name;
    loadLayers(art);
    if(name==='training' && move) {
      drawPour('dot',true);
      if(!reduced.matches) {
        trainingTimers.push(setTimeout(()=>drawPour('drop',true),600),setTimeout(()=>drawPour('heart',true),1200));
      }
    }
    if(name==='support' && move) animateOnce($scene('support'),'moved');
  }
  function followHash() {
    let name=location.hash.slice(1).replace(/^offer-/,'');
    if(name==='business'||name==='supply'){location.replace('wholesale/index.html');return;}
    if(name==='contact'){location.replace('contact/index.html');return;}
    if(!knownTabs.includes(name)) name='coffee';
    changeTab(name);
  }
  const rail=$('.service-rail');rail.setAttribute('role','tablist');
  tabs.forEach((link,index)=>{
    const key=link.dataset.tab,panel=document.getElementById(key);
    link.setAttribute('role','tab');link.setAttribute('aria-controls',key);
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',link.id);panel.tabIndex=0;
    function select() {
      changeTab(key,true);
      try { history.replaceState(null,'',location.pathname+location.search+'#'+key); } catch {}
    }
    link.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();select();});
    link.addEventListener('keydown',e=>{
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(next===undefined)return;e.preventDefault();tabs[next].click();tabs[next].focus();
    });
  });
  all('[data-blend]').forEach(b=>b.addEventListener('click',()=>{state.blend=b.dataset.blend;updateCoffee(true);}));
  all('[data-serve]').forEach(b=>b.addEventListener('click',()=>{state.serve=b.dataset.serve;updateCoffee(false);}));
  all('[data-pour]').forEach(b=>b.addEventListener('click',()=>{stopTraining();drawPour(b.dataset.pour,true);}));
  all('[data-shot]').forEach(b=>b.addEventListener('click',()=>{
    state.shot=b.dataset.shot;selectButtons('shot',state.shot);$scene('support').dataset.shot=state.shot;
    $('#shot-tip').textContent=shots[state.shot];animateOnce($scene('support'),'moved');
  }));
  all('[data-machine]').forEach(b=>b.addEventListener('click',()=>{
    state.machine=b.dataset.machine;selectButtons('machine',state.machine);$scene('equipment').dataset.machine=state.machine;
    $('#machine-tip').textContent=machines[state.machine];
  }));
  [weight,dose,rate].forEach(field=>field.addEventListener('input',()=>{
    planned=true;
    if(field===rate)rateByBlend[state.blend]=rate.value;
    calculate();
  }));
  all('[data-delta]').forEach(b=>b.addEventListener('click',()=>{
    planned=true;
    const n=fieldValue(weight)||0;
    weight.value=String(Math.min(10000,Math.max(.01,Math.round((n+Number(b.dataset.delta))*100)/100)));
    calculate();
  }));
  const dialog=$('#enquiry'),message=$('#enquiry-text');
  const titles={coffee:'Your sample request',training:'Ask about training',support:'Your brewing question',equipment:'Discuss your equipment'};
  function refreshDraftLinks() {
    const text=message.value.trim(),subject=$('#enquiry-title').textContent;
    for(const [selector,href] of [['#wa-send','https://wa.me/919847599828?text='+encodeURIComponent(text)],['#mail-send','mailto:hello@bermito.com?subject='+encodeURIComponent('Ploomi Coffee — '+subject)+'&body='+encodeURIComponent(text)]]){
      const link=$(selector);if(text){link.href=href;link.removeAttribute('aria-disabled');}else{link.removeAttribute('href');link.setAttribute('aria-disabled','true');}
    }
  }
  function draft(topic) {
    const kg=fieldValue(weight);
    if(topic==='coffee')return 'Hello Ploomi, I’d like to request a paid sample in the '+blends[state.blend]+' direction. We’d like to taste it '+(state.serve==='milk'?'with milk':'black')+'.'+(kg>0 && (planned || $('#supply-calculator').open)?' We expect to use about '+fmt.format(kg)+' kg per week.':'')+' Please confirm the coffee available, sample fee and delivery.';
    if(topic==='training')return 'Hello Ploomi, I’d like to discuss barista training for our team, including espresso and milk preparation.';
    if(topic==='support')return 'Hello Ploomi, could you help us dial in our espresso? Our shot is running '+state.shot+'. I can share our dose, yield and shot time.';
    return 'Hello Ploomi, I’d like advice on '+(state.machine==='filter'?'a filter brewer':'an espresso machine and grinder')+' for our business. Can we discuss counter space and our busiest hour?';
  }
  all('[data-enquire]').forEach(link=>link.addEventListener('click',event=>{
    if(typeof dialog.showModal!=='function'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();activeTrigger=link;
    $('#enquiry-title').textContent=titles[link.dataset.enquire];
    message.value=draft(link.dataset.enquire);refreshDraftLinks();dialog.showModal();
  }));
  $('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>activeTrigger?.focus({preventScroll:true}));
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  message.addEventListener('input',refreshDraftLinks);
  if(params.has('kg')){const n=Number(params.get('kg'));if(n>0 && n<=10000){weight.value=String(n);planned=true;}}
  document.body.classList.add('pc-enhanced');
  drawPour('dot',false);
  $scene('equipment').dataset.machine='filter';
  $scene('support').dataset.shot='fast';
  updateCoffee(false);
  followHash();
  window.addEventListener('hashchange',followHash);
})();
