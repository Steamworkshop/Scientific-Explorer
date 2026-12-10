const explorerAppearance=(()=>{
  const root=document.documentElement;
  const key='scientific-explorer:appearance';
  const choices=['classic','ice','yellow','coral'];
  let current='classic';
  let previousView;
  let previousTour;
  let confirmationTimer;

  function selectTheme(value){
    current=choices.includes(value)?value:'classic';
    root.dataset.appearance=current;
  }

  try{selectTheme(localStorage.getItem(key));}catch{selectTheme('classic');}

  document.addEventListener('DOMContentLoaded',()=>{
    const select=document.getElementById('appearance');
    select.value=current;
    select.addEventListener('change',()=>{
      selectTheme(select.value);
      if(current==='classic') document.querySelector('.appearance-confirmation')?.remove();
      try{localStorage.setItem(key,current);}catch{}
    });
  });

  function mark(element,motion){
    if(current!=='classic'&&element) element.dataset.benchMotion=motion;
  }

  function animateRows(container,selector){
    if(current==='classic'||!container) return;
    [...container.querySelectorAll(selector)].slice(0,6).forEach((row,index)=>{
      row.style.setProperty('--bench-delay',(index*32)+'ms');
      mark(row,'row');
    });
  }

  function confirmation(text){
    if(current==='classic') return;
    document.querySelector('.appearance-confirmation')?.remove();
    const notice=document.createElement('p');
    notice.className='appearance-confirmation';
    notice.setAttribute('role','status');
    document.body.append(notice);
    notice.textContent=text;
    clearTimeout(confirmationTimer);
    confirmationTimer=setTimeout(()=>notice.remove(),2000);
  }

  return {
    confirmation,
    view(body,key){
      if(previousView!==undefined&&previousView!==key) mark(body.firstElementChild,'view');
      previousView=key;
    },
    rows:animateRows,
    tour(dock,step,target){
      if(step&&step!==previousTour){
        mark(dock.firstElementChild,previousTour?'tour-step':'tour-open');
        mark(target,'tour-target');
      }
      previousTour=step;
    }
  };
})();
