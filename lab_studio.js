// The same controls remain live when switching between instrument and data.
(() => {
  const $ = s=>document.querySelector(s);
  const root=document.body;
  const name=root.dataset.lab;
  const labels={flame:'焰色實驗',hydrogen:'氫原子光譜',organic:'官能基檢驗',equilibrium:'化學平衡',diagram:'三相圖',protein:'蛋白質展示'};
  const title=labels[name];
  if(title){
    const heading=document.createElement('header');
    heading.className='lab-heading';
    heading.textContent=title;
    const close=$('.close-btn,#viewer-close-btn,[onclick*="closeOrganicLab"]');
    if(close){
      close.classList.add('lab-back');
      close.setAttribute('aria-label','返回實驗室選單');
      close.replaceChildren(studioIcon('arrow-left'));
      heading.prepend(close);
    }
    root.prepend(heading);
  }
  function controls(items){
    const nav=document.createElement('nav');
    nav.className='lab-rail';
    nav.setAttribute('aria-label','實驗操作');
    items.forEach(([label,action])=>{
      const b=document.createElement('button');
      b.textContent=label;
      b.onclick=action;
      nav.append(b);
    });
    root.append(nav);
    return nav;
  }
  if(name==='flame'||name==='hydrogen'){
    const nav=controls([
      [name==='flame'?'離子試劑':'譜系選取',()=>select('select')],
      [name==='flame'?'儀器調節':'單位與計算',()=>select('adjust')],
      ['觀察數據',()=>select('read')]
    ]);
    function select(mode){
      root.dataset.section=mode;
      [...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',mode===['select','adjust','read'][i]));
      $('#controls').scrollTop=0;
      $('#analytics').scrollTop=0;
    }
    select('select');
  }
  if(name==='organic'){
    const nav=controls([['選擇試劑',()=>toggleDrawer()],['重置實驗',()=>location.reload()]]);
    nav.firstChild.prepend(studioIcon('list'));
    nav.lastChild.prepend(studioIcon('refresh-ccw'));
    $('#reportContent').textContent='請點選「選擇試劑」，再選擇待測物質。';
  }
  if(name==='protein'){
    const nav=controls([['選擇蛋白質',()=>openProteinSelectModal()],['顯示設定',()=>{
      const on=root.classList.toggle('lab-options');
      nav.children[1].setAttribute('aria-pressed',on);
      window.dispatchEvent(new Event('resize'));
    }],['重置視角',()=>refreshView()]]);
  }
  for(const el of document.querySelectorAll('div.lab-back,.guide-container .close-btn')){
    el.tabIndex=0;
    el.setAttribute('role','button');
    el.onkeydown=e=>{if(['Enter',' '].includes(e.key))el.click()};
  }
})();
