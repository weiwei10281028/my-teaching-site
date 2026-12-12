window.CalibrationFoundation = (() => {
  const D = window.CalibrationFoundationData;
  const shuffle = xs => calibrationShuffle([...xs]);
  const labels = {
    classify:'物質分類', mixture:'均勻與非均勻混合物', properties:'物理與化學性質', changes:'物理與化學變化',
    method:'分離方法判斷', principle:'分離原理', tool:'實驗器材', product:'分離結果', sequence:'多步驟分離',
    dalton:'道耳頓原子說', laws:'化學基本定律', symbol:'元素名稱與符號', position:'原子序與週期表位置',
    particles:'質子、中子、電子數', ion:'原子與離子', isotope:'同位素辨識',
    average:'平均原子量', abundance:'同位素豐度', weight:'原子量、分子量與式量', mole:'質量、莫耳與粒子數'
  };
  const calculation = ['particles','ion','average','abundance','weight','mole'];
  const fmt = n => String(+n.toFixed(6));
  function createBuilder(chapter,labels) {
    const pools = Object.fromEntries(Object.keys(labels).map(k=>[k,[]]));
    function ask(key, question, answer, reason, distractors, basis=labels[key], variant=key) {
      const wrong = new Map(shuffle(distractors));
      wrong.delete(answer);
      const entries = [...wrong].slice(0,3);
      if(entries.length!==3) throw Error('缺少干擾選項 '+question);
      pools[key].push({question,answer,type:labels[key],forcedOpts:[answer,...entries.map(([s])=>s)],
        optionRationales:Object.fromEntries(entries), correctReason:reason,showExplanation:true,
        explanation:{basis,steps:reason,conclusion:answer,labels:['依據','判斷','答案']},
        displayMode:'text',_templateId:chapter+':'+variant});
    }
    function number(k,q,n,steps,basis,unit='',alternatives=[],variant=k) {
      const value=x=>fmt(x)+unit;
      const wrong=[...alternatives,n+1,n-1,n+2,n+3,n+4,n-2,n-3].filter(x=>(k==='ion'||x>=0) && (unit!=='%'||x<=100) && (unit!==' 種'||x<=6));
      ask(k,q,value(n),steps,wrong.map(x=>[value(x),value(x)+' 不符合「'+basis+'」的計算結果。'+steps]),basis,variant);
      pools[k].at(-1).numeric=true;
    }
    // 每筆關係可從不同欄位反查；排除同組也正確的選項。
    function match(k,rows,from,to,prompt,why,variant=k) {
      for(const r of rows) {
        const wrong=rows.filter(t=>t[from]!==r[from] && t[to]!==r[to]).map(t=>[t[to],why(t)]);
        ask(k,prompt(r[from]),r[to],why(r),wrong,labels[k],variant);
      }
    }
    return {pools,ask,number,match};
  }
  function build() {
    const {pools,ask,number,match}=createBuilder('B1',labels);
    const {samples,classes,methods}=D;
    const explain=([name,c,detail])=>name+'（'+detail+'）屬於'+classes[c]+'。';
    const materials=samples.map(r=>[r[0],classes[r[1]],explain(r)]);
    match('classify',materials,0,1,x=>x+' 屬於哪一類物質？',r=>r[2]);
    match('classify',materials,1,0,x=>'下列哪一項是'+x+'？',r=>r[2],'classReverse');
    for(const r of samples) {
      const [name,c]=r;
      const statements=classes.map((label,i)=>[name+'屬於'+label,explain(r)]);
      ask('classify','關於'+name+'，何者正確？',statements[c][0],explain(r),statements,'依成分與相態分類','statement');
      if(c>=2) {
        const target=c===2?'均勻':'非均勻';
        ask('mixture','下列何者與'+name+'一樣，屬於'+target+'混合物？',
          samples.find(t=>t!==r&&t[1]===c)[0],explain(r)+explain(samples.find(t=>t!==r&&t[1]===c)),
          samples.filter(t=>t[1]>=2&&t[1]!==c).map(t=>[t[0],explain(t)]));
      }
    }
    for(let i=0;i<samples.length;i++) {
      const group=shuffle(Array.from({length:6},(_,j)=>samples[(i+j)%samples.length]));
      const pure=group.filter(t=>t[1]<2).map(t=>t[0]),mixed=group.filter(t=>t[1]>=2).map(t=>t[0]);
      number('classify',group.map(t=>t[0]).join('、')+' 中有幾種純物質？',group.filter(t=>t[1]<2).length,
        (pure.length?pure.join('、')+' 各只含一種物質。':'')+
        (mixed.length?mixed.join('、')+' 為混合物。':''),'元素與化合物皆為純物質',' 種',[1,2,3,4],'count');
    }
    for(const a of samples.filter(t=>t[1]===0))for(const b of samples.filter(t=>t[1]===1)){
      ask('classify',a[0]+'和'+b[0]+'有何共同點？','均為純物質',explain(a)+explain(b),
        [['均為元素',explain(b)],['均為化合物',explain(a)],['均為混合物','兩者各只有一種成分。']],'物質的組成','common');
    }
    for(const [k,kind] of [['properties','性質'],['changes','變化']]) {
      const rows=D[k];
      for(const [i,[name,why]] of rows.entries()) {
        const physical=i<rows.length/2, tag=(physical?'物理':'化學')+kind;
        const alt=rows.filter((_,j)=>(j<rows.length/2)!==physical);
        ask(k,'下列何者屬於'+tag+'？',name,why+'，屬於'+tag+'。',alt.map(([x,y])=>[x,y+'，屬於'+(physical?'化學':'物理')+kind+'。']),'判斷是否涉及生成新物質');
        ask(k,'「'+name+'」的分類和理由何者正確？',tag+'，'+why,why+'。',[
          [(physical?'化學':'物理')+kind+'，'+why,'分類相反。'+why+'。'],
          ['化學'+kind+'，因為一定有原子核改變','一般化學變化不改變原子核。'],
          ['物理'+kind+'，因為一定沒有能量轉移','物理過程也可能伴隨能量轉移。']
        ],'判斷是否涉及生成新物質','reason');
      }
    }
    const relation=r=>r[0]+'利用的原理為「'+r[1]+'」。';
    const byMethod=new Map(methods.map(r=>[r[0],r]));
    for(const [mix,goal,answer,wrong] of D.goals){
      ask('method','欲從「'+mix+'」進行分離，目標是'+goal+'。下列何者最適合？',
          answer,relation(byMethod.get(answer)),wrong.map(x=>[x,relation(byMethod.get(x))]),'由回收目標選擇方法','goal');
    }
    match('method',methods,3,0,x=>'處理'+x+'。對應哪種方法？',relation);
    match('method',methods,0,3,x=>'哪個操作情境最符合「'+x+'」？',relation,'reverse');
    match('principle',methods,0,1,x=>x+'的主要原理為何？',relation);
    match('principle',methods,1,0,x=>'「'+x+'」對應哪一種方法？',relation,'reverse');
    match('tool',methods,2,0,x=>x+'，這項操作稱為什麼？',r=>r[2]+'，對應'+r[0]+'。');
    match('tool',methods,0,2,x=>'下列哪組器材及操作對應'+x+'？',r=>r[2]+'，對應'+r[0]+'。','reverse');
    for(const [m,p,,s,place,result] of methods) {
      ask('product',s+'。'+place+(place.endsWith('為')||place.endsWith('代表')?'何者？':'主要收集到什麼？'),
        result,m+'利用「'+p+'」，此處得到'+result+'。',methods.filter(t=>t[5]!==result && !['較易揮發的成分','在此條件下移動最快的色素'].includes(t[5])).map(t=>[t[5],'這是「'+t[3]+'」的分離結果。']));
    }
    for(const salt of D.salts) {
      ask('method','為何一般濾紙無法從澄清的'+salt+'水溶液中分離出已溶解的鹽？','水合離子可隨水通過濾紙','溶解後的離子遠小於一般濾紙孔隙。',[
        ['鹽已完全蒸發','鹽仍溶在水中。'],['離子比濾紙孔隙大','這樣反而會被截留。'],['水分子不能通過濾紙','濾液中含有水。']
      ],'過濾與粒徑','error');
      for(const solid of D.residues) {
        const mix=salt+'、'+solid+'與足量水充分混合，鹽完全溶解且各物質不反應。';
        const reason=solid+'不溶，留在濾紙上，'+salt+'溶於水，隨濾液通過。';
        ask('product',mix+'用一般濾紙過濾，濾渣為何？',solid,reason,[[salt,'鹽已溶解。'],['水','水會通過濾紙。'],[salt+'水溶液','這是濾液。']]);
        for(const recover of [false,true]) {
          const end=recover?'簡單蒸餾':'蒸發至乾';
          const intro='有鐵粉、'+salt+'和'+solid+'的乾混合物。先乾式取出鐵粉，再用水將鹽與不溶物分開，最後'+(recover?'回收純水':'讓水逸散只留下乾鹽')+'。應依何順序操作？';
          ask('sequence',intro,'磁選 → 加水 → 過濾 → '+end,reason+'最後以'+end+'達成目標。',[
            ['磁選 → 過濾 → 加水 → '+end,'過濾前須加水溶解鹽。'],
            ['加水 → 磁選 → 過濾 → '+end,'題設要求先處理乾混合物。'],
            ['磁選 → 加水 → 過濾 → '+(recover?'蒸發至乾':'簡單蒸餾'),recover?'未冷凝收集水。':'題設要求讓水直接逸散。']
          ]);
        }
      }
    }

    const theory=r=>r[2]+'。';
    match('dalton',D.dalton,0,1,x=>'檢視「'+x+'」這項主張，哪一項最直接提供修正或支持的依據？',theory);
    match('dalton',D.dalton,1,0,x=>'「'+x+'」最直接用來檢驗哪個原子說命題？',theory,'reverse');
    const lawRows=[
      ['密閉容器中反應前後總質量相等','質量守恆定律','比較封閉系統的反應前後總質量'],
      ['不同來源的純水中氫氧質量比固定','定比定律','比較同一化合物的元素質量比'],
      ['固定碳質量後，CO 和 CO₂ 中氧質量比為 1 比 2','倍比定律','比較同兩元素形成不同化合物時的質量關係'],
      ['同溫同壓下，反應氣體的體積比為簡單整數比','氣體化合體積定律','比較氣體反應的體積比']
    ];
    for(const [fact,law,why] of lawRows.slice(0,3)) ask('laws',fact+'，直接說明哪個定律？',law,why+'。',lawRows.map(([,l,w])=>[l,w+'。']));
    for(let n=1;n<=10;n++) {
      number('laws','密閉系統內有 '+(10*n)+' g 反應物完全轉化為兩種產物，其中一種為 '+(3*n)+' g，另一種有多少克？',7*n,10*n+' − '+3*n+' ＝ '+7*n+' g','質量守恆，兩產物質量之和等於反應物總質量',' g',[3*n,10*n,13*n],'conserve');
      number('laws','純水中氫與氧質量比約 1 比 8。若氫有 '+n+' g，氧約有多少克？',8*n,n+' × 8 ＝ '+(8*n)+' g','定比定律，同一化合物的元素質量比固定',' g',[n,9*n,n/8],'fixed');
      number('laws','兩種碳氧化合物中，每 12 g 碳分別結合 16 g 與 32 g 氧。若第一種中有 '+(n*16)+' g 氧，第二種與相同質量碳結合的氧有多少克？',n*32,n*16+' × (32 ÷ 16) ＝ '+n*32+' g','倍比定律，固定碳質量時氧的質量比為 1 比 2',' g',[n*16,n*8,n*48],'multiple');
    }
    const elements=ELECTRON_DATA.filter(e=>e.z<=20);
    const table=elements.map(e=>[e.cn,e.s,String(e.z),'第 '+e.p+' 週期、第 '+e.iupac+' 族']);
    const loc=r=>r[0]+'（'+r[1]+'）原子序為 '+r[2]+'，位於'+r[3]+'。';
    match('symbol',table,0,1,x=>x+'的元素符號為何？',loc);
    match('symbol',table,1,0,x=>'符號 '+x+' 代表哪個元素？',loc,'reverse');
    match('position',table,1,2,x=>x+' 的原子序為何？',loc);
    match('position',table,2,3,x=>'原子序為 '+x+' 的元素在週期表何處？',loc,'location');
    match('position',table,3,1,x=>x+'的元素符號為何？',loc,'reverse');
    for(const [z,a,q] of D.nuclei) {
      const el=elements.find(e=>e.z===z);
      for(const charge of new Set([0,q])) {
        const atom=periodicMakeParticle(el,charge,a);
        const text=periodicParticleLabel(atom)+'（原子序 '+z+'、質量數 '+a+'）';
        const steps='質子數 '+z+'，中子數 '+a+' − '+z+' ＝ '+atom.n+'，電子數 '+z+' − ('+charge+') ＝ '+atom.e+'。';
        for(const [k,v] of [['質子',z],['中子',atom.n],['電子',atom.e]])
          number('particles',text+' 有幾個'+k+'？',v,steps,'質子數＝Z，中子數＝A−Z，電子數＝Z−電荷數','',[z,a,atom.n,atom.e,z+charge],k);
        number('ion','某粒子有 '+z+' 個質子和 '+atom.e+' 個電子，電荷數是多少？',charge,
          z+' − '+atom.e+' ＝ '+charge,'電荷數＝質子數−電子數','',[-charge,0,1,-1,2,-2,3,-3],'charge');
      }
      const pair='原子序 '+z+'、質量數 '+a+' 的原子';
      const describe=(x,y)=>'原子序 '+x+'、質量數 '+y;
      ask('isotope','下列假想核種中，何者與'+pair+'互為同位素？',describe(z,a+1),'質子數同為 '+z+'，中子數相差 1。',[
        [describe(z+1,a),'原子序不同。'],[describe(z-1,a-1),'中子數相同，但原子序不同。'],[describe(z,a),'這是同一核種。']
      ],'同位素的原子序相同，質量數不同');
    }
    for(const lo of [10,20,24,35,60])for(const gap of [2,4]) {
      const hi=lo+gap, intro='假想元素僅有兩種同位素，相對質量為 '+lo+' 與 '+hi+'。';
      for(const p of [10,20,25,40,60,75,80,90]) {
        const avg=lo+gap*p/100, light=100-p;
        const basis='平均原子量＝各同位素相對質量乘豐度後相加';
        const expr=lo+' × '+light+'% ＋ '+hi+' × '+p+'% ＝ '+fmt(avg);
        number('average',intro+'較重者占 '+p+'%，平均原子量為何？',avg,expr,basis,'',[lo,hi,lo+gap/2,hi-gap*p/100],'mean');
        number('average','假想元素只有兩種同位素，較輕者相對質量為 '+lo+'、占 '+light+'%，平均原子量為 '+fmt(avg)+'。較重者相對質量為何？',hi,
          '('+fmt(avg)+' − '+lo+' × '+light+'%) ÷ '+p+'% ＝ '+hi,basis,'',[avg,lo,lo+gap/2],'mass');
        number('abundance',intro+'平均原子量為 '+fmt(avg)+'。較重者豐度為何？',p,
          '('+fmt(avg)+' − '+lo+') ÷ ('+hi+' − '+lo+') ＝ '+p+'%','較重者豐度＝平均值與輕者之差除以兩者質量差','%',[light,50,100-p/2],'inverse');
        const nearer=p>50?'較重者':'較輕者';
        ask('isotope',intro+'平均原子量為 '+fmt(avg)+'，何者較多？',nearer,'平均值較接近'+nearer+'，因此其豐度較大。',[
          [p>50?'較輕者':'較重者','平均值離它較遠。'],['兩者相同','若相同，平均應為 '+(lo+gap/2)+'。'],['無法判斷','已知只有兩種，可由加權平均判斷。']
        ],'豐度與加權平均','near');
      }
      ask('isotope',intro+'較重者比例提高但未達 100%，平均原子量如何變化？','上升但小於 '+hi,'平均值向較重者靠近，兩者仍有正豐度。',[
        ['下降','較重者權重增加使平均上升。'],['不變','兩者質量不同，改變權重會影響平均。'],['大於 '+hi,'加權平均無法超過較重者。']
      ],'加權平均的範圍','trend');
    }
    for(const f of D.formulas) {
      const terms=[...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(([,s,n])=>[s,D.weights[s],Number(n||1)]);
      const name=f.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
      const mass=terms.reduce((sum,[,w,c])=>sum+w*c,0);
      const kind=terms.length===1&&terms[0][2]===1?'原子量':/^(Na|Mg|Ca|K)/.test(f)?'式量':'分子量';
      const info=terms.map(([s,w])=>s+'＝'+w).join('、');
      const steps=terms.map(([,w,c])=>w+' × '+c).join(' ＋ ')+' ＝ '+mass;
      number('weight','採常用近似原子量'+(kind==='原子量'?'':'（'+info+'）')+'，'+name+' 的'+kind+'約為多少？',mass,steps,
        kind==='原子量'?info:'依化學式將各原子量乘下標後加總','',[mass*2,mass/2,terms.reduce((s,[,w])=>s+w,0)],kind);
      const entity=kind==='原子量'?'一個原子':kind==='式量'?'一個離子化合物的化學式單位':'一個分子';
      ask('weight','略去單位，以碳 12 原子質量的 1/12 為基準，描述 '+name+'（'+entity+'）相對質量的最專用名稱為何？',kind,
        entity+'對應'+kind+'。',[['原子量','用於原子。'],['式量','按化學式單位計算，分子另有專用名稱。'],['分子量','用於分子。'],['莫耳質量','莫耳質量是每莫耳的質量，有單位。']],'相對質量的名稱','kind');

      for(const n of [0.25,0.5,1,2]) {
        const unit=kind==='原子量'?'原子':kind==='式量'?'化學式單位':'分子';
        number('mole',n+' mol '+name+' 含多少個'+unit+'？（取 Nₐ＝6 × 10²³ mol⁻¹）',n*6,n+' × 6 × 10²³ ＝ '+n*6+' × 10²³','粒子數＝莫耳數 × 亞佛加厥常數',' × 10²³ 個',[n,6/n,n*12],'forward');
      }
    }
    for(const q of window.CALIBRATION_EXTENSION_ENGINE.generatePool('mole',{mole:true})) {
      if(q.syllabus!=='必修')continue;
      pools.mole.push({...q,numeric:true,forcedOpts:q.options,showExplanation:true,correctReason:q.steps,
        explanation:{basis:q.basis,steps:q.steps,conclusion:q.conclusion},_templateId:q.template});
    }
    pools.mole.push(...window.CalibrationPractice.pool(6));
    return pools;
  }
  return {build,labels,calculation,createBuilder};
})();
