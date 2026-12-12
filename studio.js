// One set of live controls serves both layouts. Markers retain desktop order.
(() => {
  const $ = s => document.querySelector(s);
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const button = (label, action, icon, cls='studio-btn') => {
    const b = make('button', cls, label);
    b.type = 'button';
    if (icon) b.prepend(studioIcon(icon));
    b.onclick = action;
    return b;
  };
  const body = document.body, panel = $('#controls-panel'), content = $('.controls-content');
  const [display, advanced, labs] = content.querySelectorAll(':scope > details');
  advanced.append($('.fortune-entry-btn'));
  const [point, face] = advanced.querySelectorAll('.panel-wrapper');
  const labGrid = labs.querySelector('.panel-wrapper');
  const bar = make('nav','studio-bar'), sheet = make('section','studio-sheet');
  const head = make('header','studio-head'), title = make('h2','studio-title');
  const tools = make('div','studio-tools'), page = make('div','studio-page');
  const exit = button('返回分子', () => loadMolecule(currentKey,currentVariantKey),'arrow-left','studio-exit');
  const restore = button('恢復介面', close, 'minimize','studio-restore');
  bar.setAttribute('aria-label','主功能');
  sheet.setAttribute('aria-labelledby',title.id='studio-title');
  head.append(title,tools);
  const indicator=make('span','studio-scroll-indicator');
  indicator.setAttribute('aria-hidden','true');
  sheet.append(head,page,indicator);
  body.append(bar,restore,exit);
  const entries = [
    ['data','資料','chart-column'], ['model','結構','tools'], ['rx','反應','shuffle'],
    ['lab','實驗室','beaker'], ['more','更多','grid-3x3']
  ];
  const labels = {data:'物質資料', model:'結構工具',geo:'結構工具', rx:'化學反應',
    balance:'平衡反應式',lab:'化學實驗室',more:'更多功能',orbit:'原子軌域',settings:'介面設定',about:'關於本站'};
  const parent = {geo:'model',balance:'rx',orbit:'more',settings:'more',about:'more',focus:'more'};
  const media = matchMedia('(max-width:768px), (max-height:500px)');
  const side = matchMedia('(orientation:landscape) and (max-height:500px)');
  for(const el of document.querySelectorAll('details.control-group > summary,.expandable-toggle,.orbital-summary')) {
    const arrow=studioIcon('chevron-down');
    arrow.classList.add('studio-arrow');
    el.append(arrow);
  }
  const slots = new Map();
  let active='', mobile=false, last='', historyOpen=false;
  let dataOffset=0, dataKey, dataVariant;
  let hintTimer;
  function updateScrollHint() {
    const height=page.clientHeight, range=page.scrollHeight-height;
    sheet.classList.toggle('has-more', range-page.scrollTop>2);
    indicator.hidden=range<=2;
    if(range<=2) return;
    const track=height-10, thumb=Math.max(22,track*height/page.scrollHeight);
    const offset=Math.max(0,Math.min(1,page.scrollTop/range))*(track-thumb);
    indicator.style.height=thumb+'px';
    indicator.style.transform='translateY('+(head.offsetHeight+6+offset)+'px)';
  }
  page.addEventListener('scroll',()=>{
    updateScrollHint();
    sheet.classList.add('is-scrolling');
    clearTimeout(hintTimer);
    hintTimer=setTimeout(()=>sheet.classList.remove('is-scrolling'),650);
  },{passive:true});
  const resizeHint=new ResizeObserver(updateScrollHint);
  resizeHint.observe(page);
  resizeHint.observe($('#data-card'));
  resizeHint.observe($('#knowledge-card'));
  const dock = (el, target=page) => {
    const mark = document.createComment('desktop');
    el.before(mark);
    slots.set(el,mark);
    target.append(el);
  };
  function reset() {
    if(active==='data') dataOffset=page.scrollTop;
    sheet.classList.remove('has-more','is-scrolling');
    for (const [el,mark] of slots) mark.replaceWith(el);
    slots.clear();
    page.replaceChildren();
    tools.replaceChildren();
    sheet.remove();
    body.classList.remove('studio-focus');
    if (isFaceBuildMode && active==='geo') toggleFaceBuildMode();
    if(active==='balance') {
      body.classList.remove('eq-kbd-open');
      const keyboard=$('#equation-soft-keyboard');
      keyboard.classList.remove('active');
      keyboard.setAttribute('aria-hidden','true');
      $('#equation-editor').classList.remove('balance-kbd-active');
    }
  }
  function layout() {
    if (!mobile) return;
    const focus = active==='focus';
    const wide = side.matches && active && !focus;
    const top = focus ? 0 : Math.ceil($('.calibration-entry-btn').getBoundingClientRect().bottom)+4;
    const bottom = wide || !active ? bar.getBoundingClientRect().top : sheet.getBoundingClientRect().top;
    const end = focus ? innerHeight : bottom;
    const gap = Math.max(0,Math.min(top,end-90));
    body.style.setProperty('--stage-top',gap+'px');
    body.style.setProperty('--stage-bottom',Math.max(0,innerHeight-end)+'px');
    body.style.setProperty('--stage-right',wide ? sheet.offsetWidth+'px' : '0px');
    const w = $('#viewport').clientWidth, h = Math.max(1,end-gap);
    // Fit the original molecular camera into the usable rectangle without altering user zoom.
    const factor = Math.min(h/460,w/425);
    if (factor > 0) $('#molecule-svg').setAttribute('viewBox',[-w/factor/2,-h/factor/2,w/factor,h/factor].join(' '));
    if (window.currentOrbitalMode) renderOrbitals();
  }
  new ResizeObserver(layout).observe(sheet);
  new ResizeObserver(layout).observe($('.viewport-header'));
  window.addEventListener('resize',layout);
  function close() {
    if (!active) return;
    show('');
    if (historyOpen && history.state?.studio) history.back();
    historyOpen=false;
  }
  window.studioClose=close;
  function back() {
    if (parent[active] && !['geo','focus'].includes(active)) show(parent[active]);
    else close();
  }
  function tabs(items) {
    const row=make('div','studio-tabs');
    for(const [id,label] of items) {
      const b=button(label,()=>show(id));
      b.setAttribute('aria-pressed',active===id);
      row.append(b);
    }
    page.append(row);
  }
  function show(id) {
    if (!mobile) return;
    if (window.currentOrbitalMode && ['data','rx','model','geo'].includes(id)) loadMolecule(currentKey,currentVariantKey);
    if (id && !active && !historyOpen) {
      history.pushState({studio:true},'');
      historyOpen=true;
    }
    reset();
    active=id;
    body.dataset.sheet=id;
    for(const b of bar.children) b.setAttribute('aria-expanded',b.dataset.id===(parent[id]||id));
    if (!id || id==='focus') {
      body.classList.toggle('studio-focus',!!id);
      layout();
      return;
    }
    title.textContent=labels[id];
    if (parent[id] && id!=='geo') tools.append(button('返回',back));
    const x=button('',close,'x','studio-close');
    x.setAttribute('aria-label','關閉');
    tools.append(x);
    if (id==='data') {
      dock($('#data-card'));
      dock($('#knowledge-card'));
    } else if(id==='model'||id==='geo') {
      tabs([['model','顯示設定'],['geo','幾何分析']]);
      if(id==='model') {
        const grid=make('div','studio-switches');
        page.append(grid);
        for(const row of display.querySelectorAll('.switch-container')) dock(row,grid);
        dock($('#mode-toggle'),grid);
      } else {
        dock(point);
        dock(face);
      }
    } else if(id==='rx') {
      tabs([['rx','分子反應'],['balance','平衡反應式']]);
      dock($('#variant-selector'));
      dock($('#reaction-container'));
      const hint=make('p','studio-hint','目前物質沒有可用的分子反應。可切換至平衡反應式。');
      page.append(hint);
    } else if(id==='balance') dock($('#balance-card'));
    else if(id==='lab') dock(labGrid);
    else if(id==='orbit') {
      dock($('#orbital-controls'));
      page.querySelector('details').open=true;
    } else if(id==='more') {
      const grid=make('div','studio-grid');
      page.append(grid);
      const add=(name,icon,fn)=>grid.append(button(name,fn,icon));
      add('電子組態','orbit',()=>$('#btn-open-config').click());
      add('原子軌域','axis-3d',()=>show('orbit'));
      add('點群對稱','gem',()=>{show('geo');point.classList.add('expanded')});
      add('每日運勢','clover',()=>openFortuneModal());
      add('使用導覽','compass',()=>GuideSystem.open());
      add('全螢幕','expand',()=>show('focus'));
      add('節能模式','battery',e=>{
        togglePerformanceMode();
        e.currentTarget.setAttribute('aria-pressed',!!window.isPerformanceMode);
      });
      grid.lastChild.setAttribute('aria-pressed',!!window.isPerformanceMode);
      add('介面設定','settings',()=>show('settings'));
      add('關於本站','info',()=>show('about'));
    } else if(id==='settings') {
      for(const [cls,label] of [['still','減少介面動態'],['quiet','隱藏推薦物質']]) {
        const b=button(label,()=>{
          const on=body.classList.toggle('studio-'+cls);
          b.setAttribute('aria-pressed',on);
          save(cls,on);
          layout();
        });
        b.setAttribute('aria-pressed',body.classList.contains('studio-'+cls));
        page.append(b);
      }
    } else if(id==='about') {
      dock(content.querySelector('a[href*="threads"]'));
      page.append(make('p','studio-hint','CHEM STUDIO  ·  圖示來源 CityPulso / PulsoIcon'));
      const license=make('a','studio-license','圖示授權說明');
      license.href='orbital-icons.LICENSE.txt';
      license.target='_blank';
      page.append(license);
    }
    content.prepend(sheet);
    updateRx();
    content.scrollTop=0;
    page.scrollTop=id==='data' ? dataOffset : 0;
    updateScrollHint();
    layout();
  }
  function updateRx(){
    if(active!=='rx') return;
    const available=[...page.querySelectorAll('.reaction-btn')].some(b=>getComputedStyle(b).display!=='none');
    page.querySelector('.studio-hint').hidden=available;
  }
  new MutationObserver(updateRx).observe($('#reaction-container'),{attributes:true,subtree:true,attributeFilter:['style','class']});
  for(const [id,name,icon] of entries) {
    const b=button(name,()=> (parent[active]||active)===id ? close() : show(id),icon);
    b.dataset.id=id;
    b.setAttribute('aria-expanded','false');
    bar.append(b);
  }
  function sync() {
    const next=media.matches || body.classList.contains('simulate-mobile');
    if (mobile && !next) {
      close();
      $('#molecule-svg').setAttribute('viewBox','-400 -300 800 600');
    }
    mobile=next;
    body.dataset.sheet=active;
    body.classList.toggle('studio-mobile',mobile);
    layout();
  }
  media.addEventListener('change',sync);
  new MutationObserver(()=>{
    if(last!==body.className){last=body.className;sync()}
  }).observe(body,{attributes:true,attributeFilter:['class']});
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('studio.'+key))??fallback}catch{return fallback}};
  const save=(key,value)=>{try{localStorage.setItem('studio.'+key,JSON.stringify(value))}catch{}};
  for(const k of ['still','quiet']) body.classList.toggle('studio-'+k,!!read(k,false));
  const recent=make('div','studio-recent');
  $('#substanceListContainer').before(recent);
  window.studioRemember=(key,v)=>{
    if(key!==dataKey || v!==dataVariant) {
      dataKey=key;
      dataVariant=v;
      dataOffset=0;
      if(active==='data') page.scrollTop=0;
    }
    const items=read('recent',[]).filter(([k])=>k!==key && MOLECULE_DB[k]);
    items.unshift([key,v]);
    save('recent',items.slice(0,8));
    recent.replaceChildren(make('span','','最近瀏覽'));
    for(const [k,variant] of items.slice(0,8)) recent.append(button(variant||k,()=>{
      closeSubstanceModal(); close(); moleculeHistory=[]; loadMolecule(k,variant);
    }));
    requestAnimationFrame(()=>{layout();updateScrollHint()});
  };
  if(currentKey) window.studioRemember(currentKey,currentVariantKey);
  for(const el of [$('#studio-search'),$('.calibration-entry-btn'),$('.fortune-entry-btn')]){
    el.setAttribute('role','button');
    el.tabIndex=0;
    el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.click()}};
  }
  const updateFace=()=>{
    body.classList.toggle('studio-face',isFaceBuildMode);
    if(isFaceBuildMode && active==='geo') page.scrollTop=0;
  };
  new MutationObserver(updateFace).observe($('#btn-face-mode'),{childList:true});
  new MutationObserver(()=>body.classList.toggle('studio-orbital',window.currentOrbitalMode))
    .observe($('#viewport'),{attributes:true,attributeFilter:['class']});
  const overlays = [
    ['#lab-overlay-container',()=>FlameLab.close()], ['#hydrogen-lab-overlay',()=>HydrogenLab.close()],
    ['#organic-lab-wrapper',()=>OrganicLab.close()], ['#equilibrium-lab-wrapper',()=>EquilibriumLab.close()],
    ['#diagram-lab-wrapper',()=>DiagramLab.close()], ['#protein-lab-wrapper',()=>ProteinLab.close()],
    ['#guide-system-wrapper',()=>GuideSystem.close()], ['#fortune-modal.show',()=>closeFortuneModal()],
    ['#substance-modal',()=>closeSubstanceModal()], ['#config-modal',()=>closeConfigModal()],
    ['#calibration-modal',()=>closeCalibrationModal()]
  ];
  const overlay=()=>overlays.find(([s])=>$(s)?.getClientRects().length);
  let previous, returning=false;
  function syncHistory(){
    if(!mobile) return;
    const now=overlay();
    if(now && !previous && !history.state?.overlay) history.pushState({overlay:true},'');
    if(!now && previous && history.state?.overlay){ returning=true; history.back(); }
    previous=now;
  }
  // Observe only overlay roots. The model updates hundreds of SVG nodes every frame.
  const watched = new WeakSet();
  const historyObserver = new MutationObserver(syncHistory);
  function watchOverlays() {
    for (const [selector] of overlays) {
      const el=$(selector.split('.')[0]);
      if (!el || watched.has(el)) continue;
      watched.add(el);
      historyObserver.observe(el,{attributes:true,attributeFilter:['class','style']});
    }
    syncHistory();
  }
  new MutationObserver(watchOverlays).observe(body,{childList:true});
  watchOverlays();
  window.addEventListener('popstate',()=>{
    if(!mobile)return;
    if(returning){ returning=false;return }
    const modal=overlay();
    if(modal){modal[1]();previous=null;return}
    if(active){
      historyOpen=false;
      if(parent[active] && !['geo','focus'].includes(active)) {
        history.pushState({studio:true},'');historyOpen=true;
        show(parent[active]);
      } else show('');
    }
  });
  window.addEventListener('keydown',e=>{
    if(mobile && e.key==='Escape' && !overlay()) back();
  });
  sync();
})();
