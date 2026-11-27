(() => {
  const form=document.getElementById('enquiry-form');
  if (!form) return;
  const review=document.getElementById('draft'), draft=document.getElementById('draft-text'), send=document.getElementById('send-draft'), status=document.getElementById('draft-status');
  const p=new URLSearchParams(location.search), names={house:'House Blend',tiramisu:'Tiramisu Blend',christmas:'Christmas Blend',recommend:'Help me choose'};
  const normal=s=>String(s||'').trim().toLowerCase();
  const values=p.getAll('blend').map(normal);
  form.querySelectorAll('[name=sample]').forEach(c=>{c.checked=values.includes(c.value)||values.includes(normal(names[c.value]));});
  for (const k of ['interest','businessType','format','stage','brew','serve','kg','volume','business','city','name','message']) {
    const el=form.elements.namedItem(k),v=p.get(k);
    if (!el||!v)continue;
    if(el.tagName==='SELECT'){const opt=Array.from(el.options).find(o=>normal(o.value)===normal(v));if(opt)el.value=opt.value;}
    else if(el.type==='number'){const n=Number(v);if(Number.isFinite(n)&&n>=Number(el.min)&&n<=Number(el.max))el.value=v;}
    else el.value=v.slice(0,el.maxLength>0?el.maxLength:1500);
  }
  const kind=form.dataset.type==='samples'?'Paid coffee samples':'Wholesale enquiry';
  let channel='whatsapp';
  function refresh(){
    const value=draft.value.trim();
    send.textContent=channel==='email'?'Open email draft':'Open WhatsApp';
    if(!value){send.removeAttribute('href');send.setAttribute('aria-disabled','true');return;}
    send.removeAttribute('aria-disabled');
    send.href=channel==='email'?'mailto:hello@bermito.com?subject='+encodeURIComponent('Ploomi — '+kind)+'&body='+encodeURIComponent(value):'https://wa.me/919847599828?text='+encodeURIComponent(value);
    if(channel==='whatsapp'){send.target='_blank';send.rel='noopener';}else{send.removeAttribute('target');}
  }
  form.hidden=false;
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    const d=new FormData(form);channel=d.get('channel')||'whatsapp';
    const parts=['Hello Ploomi,',kind+'.'];
    if(form.dataset.type==='samples'){const picks=d.getAll('sample').map(k=>names[k]).filter(Boolean);parts.push('Coffee directions: '+(picks.join(', ')||'Please recommend a sample')+'.');}
    const labels={interest:'Interested in',business:'Business',city:'City or town',businessType:'Business type',format:'Coffee format',stage:'Stage',brew:'Brewing method',serve:'Taste preference',kg:'Coffee per week (kg)',volume:'Coffee per month (kg)',name:'Name',message:'More about our setup'};
    Object.entries(labels).forEach(([key,label])=>{let value=String(d.get(key)||'').trim();if(!value)return;if(key==='serve')value=value==='milk'?'With milk':'Black';parts.push(label+': '+value);});
    if(form.dataset.type==='samples')parts.push('Please confirm current availability, sample fees and delivery before payment.');
    draft.value=parts.join('\n');form.hidden=true;review.hidden=false;refresh();status.textContent='';draft.focus();
  });
  draft.addEventListener('input',refresh);
  document.getElementById('change-details').addEventListener('click',()=>{form.hidden=false;review.hidden=true;form.querySelector('input,select,textarea,button')?.focus();});
  document.getElementById('copy-draft').addEventListener('click',async()=>{
    try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(draft.value);status.textContent='Message copied.';}
    catch{draft.focus();draft.select();status.textContent='Your message is selected. Use Copy to copy it.';}
  });
})();
