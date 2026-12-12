window.CalibrationChapters = (() => {
  const books = [
    ['必修化學','高一基礎化學',['物質的組成','物質間的反應','水溶液中的變化','生活中的化學']],
    ['選修化學 I','物質與能量',['物質鑑定與化學反應','氣體','溶液']],
    ['選修化學 II','物質構造與反應速率',['原子構造與元素週期性','化學鍵結與分子構造','反應速率']],
    ['選修化學 III','化學反應與平衡一',['化學平衡','電解質與沉澱反應','酸鹼與鹽類']],
    ['選修化學 IV','化學反應與平衡二',['氧化還原反應','電化學','元素化學']],
    ['選修化學 V','有機化學與應用科技',['有機化合物與烴類','有機化合物的衍生物','聚合物與生物分子','化學與應用科技']]
  ];
  const sections=[
    ['1-1 物質的分類與性質',['classify','mixture','properties','changes']],
    ['1-2 物質的分離',['method','principle','tool','product','sequence']],
    ['1-3 原子構造與週期表',['dalton','laws','symbol','position','particles','ion','isotope']],
    ['1-4 原子量與莫耳',['average','abundance','weight','mole']]
  ];
  const reactions=[
    ['2-1 化學鍵與物質性質',['bond','structure']],
    ['2-2 化學式與組成',['naming','atomCount','composition']],
    ['2-3 化學反應式與計量',['balance','ratio','yieldMass']],
    ['2-4 反應熱',['reactionHeat']]
  ];
  const chapterTitles={B1:'必修化學 ／ 第一章',B2:'必修化學 ／ 第二章'};
  const routes={
    B1:['物質的組成',sections],
    B2:['物質間的反應',reactions],
    bonding:['化學鍵與物質性質',[reactions[0]]],
    matter:['物質分類與分離',sections.slice(0,2)],
    theory:['原子說與化學基本定律',[['原子說與基本定律',['dalton','laws']]]],
    periodic:['同位素與核種關係',[['原子構造',['isotope']]]],
    electron:['平均原子量與豐度',[['同位素計算',['average','abundance']]]],
    formula:['相對質量與化學式組成',[['原子量、分子量與式量',['weight']],reactions[1]]],
    mole:['莫耳換算與反應計量',[['質量、莫耳與粒子數',['mole']],reactions[2]]],
    thermo:['吸放熱與熱量換算',[reactions[3]]]
  };
  const sources=[window.CalibrationFoundation,window.CalibrationReactions];
  const labels=Object.assign({},...sources.map(s=>s.labels));
  const calculation=sources.flatMap(s=>s.calculation);
  const byId=id=>document.getElementById(id);
  let mode='chapter', active=null, panel, home, tabs, library, limit, countHint;
  const saved=new Map();
  const countButtons=()=>[...byId('quiz-setup-area').querySelectorAll('.setup-btns:first-of-type button')];
  function poolsFor(keys,onlyCalc=false) {
    const selected=new Set(keys), all={}, seen=new Set(), result=new Map();
    for(const source of sources){
      if(Object.keys(source.labels).some(k=>selected.has(k)))Object.assign(all,source.build());
    }
    for(const key of selected) {
      const rows=all[key].filter(q=>{
        if(onlyCalc&&!q.numeric&&!q.calculation)return false;
        const id=q.question+'|'+q.answer;
        if(seen.has(id))return false;
        seen.add(id);
        return true;
      });
      if(rows.length)result.set(key,rows);
    }
    return result;
  }
  function schedule(pools,total) {
    const queues=new Map(), deck=[];
    for(const [key,rows] of pools) {
      const types=new Map();
      for(const q of rows) {
        if(!types.has(q._templateId))types.set(q._templateId,[]);
        types.get(q._templateId).push(q);
      }
      queues.set(key,calibrationShuffle([...types.values()].map(xs=>calibrationShuffle([...xs]))));
    }
    while(queues.size && deck.length<total) {
      for(const key of calibrationShuffle([...queues.keys()])) {
        const variants=queues.get(key), group=variants.shift();
        deck.push({key,type:58,q:group.pop()});
        if(group.length)variants.push(group);
        if(!variants.length)queues.delete(key);
        if(deck.length===total)break;
      }
    }
    return deck;
  }
  function scrollTop(){home.closest('.calibration-scroll').scrollTop=0;}
  function switchMode(next) {
    mode=next;
    try {localStorage.setItem('calibration.entry',mode);} catch {}
    home.classList.toggle('chapter-mode',mode==='chapter');
    library.hidden=mode!=='chapter';
    for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
    byId('quiz-status-text').textContent=mode==='chapter'?'章節練習':'主題練習';
    scrollTop();
  }
  function init() {
    home=byId('cal-category-area');
    try {if(localStorage.getItem('calibration.entry')==='topic')mode='topic';} catch {}
    tabs=document.createElement('div');
    tabs.className='cal-tabs';
    tabs.innerHTML='<button data-mode="chapter">章節練習</button><button data-mode="topic">主題練習</button>';
    tabs.onclick=e=>{if(e.target.dataset.mode)switchMode(e.target.dataset.mode);};
    home.prepend(tabs);
    library=document.createElement('div');
    library.className='cal-books';
    books.forEach(([title,subtitle,chapters],i)=>{
      const book=document.createElement('details');
      book.open=i===0;
      book.innerHTML='<summary>'+title+'<small>'+subtitle+'</small></summary>';
      chapters.forEach((label,j)=>{
        const b=document.createElement('button');
        const id=i===0?'B'+(j+1):null;
        b.disabled=!chapterTitles[id];
        b.innerHTML='<span>0'+(j+1)+'</span>'+label+'<small>'+(b.disabled?'規劃中':'開始練習 ›')+'</small>';
        if(!b.disabled){b.dataset.chapter=id;b.onclick=()=>open(id);}
        book.append(b);
      });
      library.append(book);
    });
    home.append(library);
    for(const [id,desc] of [['matter','物質性質、變化、分離原理與操作'],['theory','原子說、質量守恆、定比與倍比定律'],['bonding','鍵結辨識、晶體分類與導電性']]) {
      const b=document.createElement('button');
      b.className='diff-card diff-b';
      b.dataset.topic=id;
      b.innerHTML='<span class="diff-info"><span class="diff-title">'+routes[id][0]+'</span><span class="diff-range">'+desc+'</span><span class="diff-tag">選擇子題型</span></span>';
      b.onclick=()=>open(id);
      home.append(b);
    }
    for(const id of ['periodic','electron','formula','mole','thermo']){
      const info=home.querySelector('[onclick="selectCalCategory(\''+id+'\')"] .diff-info');
      const b=document.createElement('button');
      b.className='cal-extra';
      b.dataset.topic=id;
      b.textContent=routes[id][0]+' ›';
      b.onclick=e=>{e.stopPropagation();open(id);};
      info.append(b);
    }
    panel=document.createElement('section');
    panel.className='cal-sections';
    home.after(panel);
    countHint=document.createElement('small');
    countHint.className='cal-capacity';
    byId('quiz-setup-area').querySelector('.setup-btns').after(countHint);
  }
  function reset(){
    if(!home)init();
    if(active){
      if(window.quizState)window.quizState.totalQ=active.lastCount;
      window.calCategory=null;
    }
    active=null;
    panel.hidden=true;
    countHint.hidden=true;
    limit?.remove();
    limit=null;
    switchMode(mode);
    window.updateSetupButtons();
  }
  function open(id) {
    const [title,sections]=routes[id];
    const state=saved.get(id)||{keys:sections.flatMap(s=>s[1]),calc:false};
    saved.set(id,state);
    active={id,title,lastCount:window.quizState?.totalQ||10};
    window.calCategory='chapter';
    home.style.display='none';
    panel.hidden=false;
    byId('quiz-cancel-btn').style.display='block';
    byId('quiz-status-text').textContent=chapterTitles[id]||'主題練習';
    panel.innerHTML='<h2>'+title+'</h2><div class="cal-picks"><button data-select="all">全選</button><button data-select="clear">清除</button></div>';
    const keys=sections.flatMap(s=>s[1]);
    if(keys.some(k=>calculation.includes(k)))panel.querySelector('.cal-picks').insertAdjacentHTML('beforeend','<button data-select="calc">僅計算</button>');
    for(const [heading,items] of sections) {
      const block=document.createElement('details');
      block.open=true;
      block.innerHTML='<summary>'+heading+'</summary><div class="cal-checks"><label><input type="checkbox" class="cal-group">本節全選</label>'+
        items.map(k=>'<label><input type="checkbox" value="'+k+'" '+(state.keys.includes(k)?'checked':'')+'>'+labels[k]+'</label>').join('')+'</div>';
      panel.append(block);
    }
    const start=document.createElement('button');
    start.className='start-cal-btn';
    panel.append(start);
    const checks=node=>[...node.querySelectorAll('input:not(.cal-group)')];
    function refresh(){
      state.keys=checks(panel).filter(b=>b.checked).map(b=>b.value);
      for(const box of panel.querySelectorAll('details')){
        const group=box.querySelector('.cal-group'), rows=checks(box);
        group.checked=rows.every(b=>b.checked);
        group.indeterminate=!group.checked&&rows.some(b=>b.checked);
      }
      panel.querySelector('[data-select=calc]')?.setAttribute('aria-pressed',state.calc);
      start.disabled=!state.keys.length;
      start.textContent=start.disabled?'請選擇子題型':'已選 '+state.keys.length+' 項　選擇題數 ›';
    }
    panel.onchange=e=>{
      state.calc=false;
      if(e.target.classList.contains('cal-group'))checks(e.target.closest('details')).forEach(b=>b.checked=e.target.checked);
      refresh();
    };
    panel.querySelector('.cal-picks').onclick=e=>{
      const pick=e.target.dataset.select;
      if(!pick)return;
      state.calc=pick==='calc';
      checks(panel).forEach(b=>b.checked=pick==='all'||(state.calc&&calculation.includes(b.value)));
      refresh();
    };
    start.onclick=()=>setup(state);
    refresh();
    scrollTop();
  }
  function setup(state){
    const pools=poolsFor(state.keys,state.calc);
    active.capacity=[...pools.values()].reduce((sum,r)=>sum+r.length,0);
    if(!active.capacity)return;
    panel.hidden=true;
    window.startQuiz(null);
    const quiz=window.quizState;
    quiz.pool=[];
    quiz.chapterTitle=active.title;
    quiz.generateTypeDeck=(_,n)=>{
      quiz.practiceDeck=schedule(pools,n);
      return quiz.practiceDeck.map(r=>r.type);
    };
    if(active.capacity<20&&![10,15].includes(active.capacity)) {
      limit=document.createElement('button');
      limit.className='setup-btn';
      limit.textContent=active.capacity+' 題';
      limit.setAttribute('onclick',"setQuizParam('count', "+active.capacity+", this)");
      countButtons()[0].parentElement.prepend(limit);
    }
    quiz.totalQ=Math.min(active.lastCount,active.capacity);
    countHint.hidden=false;
    countHint.textContent='所選範圍可出 '+active.capacity+' 題';
    byId('quiz-status-text').textContent=active.title+' ／ 選擇題數';
    window.updateSetupButtons();
    scrollTop();
  }
  function back(){
    const {id}=active, atPanel=!panel.hidden;
    if(!atPanel&&[10,15,20].includes(window.quizState.totalQ))active.lastCount=window.quizState.totalQ;
    window.resetToDifficultySelection();
    if(!atPanel)open(id);
  }
  return {books,routes,poolsFor,schedule,reset,back,get active(){return active;}};
})();
