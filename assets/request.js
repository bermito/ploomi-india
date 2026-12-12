(() => {
  const form=document.querySelector('#enquiry-form');
  const recommend=form?.querySelector('input[value="recommend"]');
  if(!recommend)return;
  const options=[...form.querySelectorAll('[name="sample"]')].filter(e=>e!==recommend);
  function update(){
    const picked=options.some(e=>e.checked);
    recommend.nextElementSibling.textContent=picked?'Help me compare':'Help me choose';
  }
  form.addEventListener('change',update);
  form.addEventListener('submit',()=>{
    if(!recommend.checked || !options.some(e=>e.checked))return;
    queueMicrotask(()=>{
      const message=document.querySelector('#draft-text');
      message.value=message.value.replace(', Help me choose.', '. Please help me compare my selection with other options.');
      message.dispatchEvent(new Event('input',{bubbles:true}));
    });
  });
  update();
})();
