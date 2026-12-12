// 必修第二章。化學式、計量係數及熱效應由主題資料提供。
window.CalibrationReactions = (() => {
  const labels={
    bond:'離子鍵、共價鍵與金屬鍵',structure:'物質構造與基本性質',
    naming:'化學式命名與書寫',atomCount:'化學式中的原子數',composition:'元素質量百分組成',
    balance:'化學反應式平衡',ratio:'反應係數與莫耳比',yieldMass:'質量與反應計量',
    reactionHeat:'吸熱與放熱反應'
  };
  const calculation=['atomCount','composition','balance','ratio','yieldMass','reactionHeat'];
  const weights={...window.CalibrationFoundationData.weights,Al:27,Fe:56,Cu:63.5};
  const digits='₀₁₂₃₄₅₆₇₈₉';
  const pretty=f=>f.replace(/\d/g,d=>digits[d]);
  const formulas='H2O H2O2 NH3 CO2 SO2 NaCl KCl MgCl2 CaCl2 NH4Cl MgO CaO Al2O3 Fe2O3 NaOH Mg(OH)2 Ca(OH)2 KNO3 Na2SO4 K2SO4 CuSO4 (NH4)2SO4 Na2CO3 CaCO3 NaHCO3'.split(' ');
  const groups=[
    ['離子晶體','離子鍵','陽、陰離子間的靜電吸引','固態時離子位置固定，熔融後離子能移動而導電',['氯化鈉','氯化鉀','氯化鎂','氟化鈣','氧化鎂']],
    ['金屬晶體','金屬鍵','金屬陽離子與離域電子間的吸引','固態有可移動的電子，能導電且通常具延展性',['銅','鋁','銀','金','鐵']],
    ['分子晶體','共價鍵','同一分子內的原子共用電子對','由獨立分子組成，熔化主要克服分子間作用力',['乾冰','冰（純水）','固態碘','固態氧','固態氮']],
    ['共價網狀固體','共價鍵','原子以共用電子對連成網狀結構','原子間共價鍵延伸成三維網狀結構，硬度高',['鑽石','石英']]
  ];
  function countAtoms(formula){
    const f=formula.replace(/[₀-₉]/g,d=>digits.indexOf(d));
    const counts={};
    function add(text,mult){
      for(const [,el,n] of text.matchAll(/([A-Z][a-z]?)(\d*)/g))
        counts[el]=(counts[el]||0)+mult*Number(n||1);
    }
    // 必修範圍只使用單層括號，外部下標乘上整組原子。
    const rest=f.replace(/\(([A-Za-z0-9]+)\)(\d*)/g,(_,inner,n)=>{add(inner,Number(n||1));return '';});
    add(rest,1);
    if(!Object.keys(counts).length || Object.keys(counts).some(el=>!weights[el]))throw Error('原子量資料不足 '+f);
    return counts;
  }
  const mass=counts=>Object.entries(counts).reduce((sum,[el,n])=>sum+n*weights[el],0);
  const approx=n=>String(+n.toFixed(4));
  function build(){
    const {pools,ask,match}=window.CalibrationFoundation.createBuilder('B2',labels);
    const data=window.CALIBRATION_EXTENSION_DATA;
    // 優先採用題型專屬的常見錯法，數值相同時再補鄰近值。
    function numeric(key,variant,question,answer,unit,basis,steps,errors,round=approx){
      const option=x=>round(x)+unit, wrong=new Map();
      for(const [x,reason] of errors.concat([1,-1,2,-2,3,4].map(d=>[answer+d,'代回數值後不符合題設。'+steps]))){
        if(x<=0||!Number.isFinite(x)||(unit==='%'&&x>100)||option(x)===option(answer)||wrong.has(option(x)))continue;
        wrong.set(option(x),reason);
        if(wrong.size===3)break;
      }
      ask(key,question,option(answer),steps,[...wrong],basis,variant);
      pools[key].at(-1).numeric=true;
    }
    for(const [kind,bond,why,property,names] of groups){
      for(const name of names){
        const focus=kind==='分子晶體'?'單一分子內的原子之間':'晶體內構成骨架的粒子之間';
        const reason=name+'屬於'+kind+'，'+why+'，形成'+bond+'。';
        ask('bond','在固態的'+name+'中，'+focus+'主要以哪一種鍵結相連？',bond,reason,[
          ['離子鍵','離子鍵源自陽、陰離子的靜電吸引。'+reason],
          ['金屬鍵','金屬鍵需要離域電子與金屬陽離子。'+reason],
          ['共價鍵','共價鍵涉及原子共用電子對。'+reason],
          ['氫鍵','氫鍵無法解釋此處的鍵結。'+reason]
        ],'區分晶體骨架、分子內與分子間作用力','bondType');
        const other=groups.filter(g=>g[0]!==kind);
        ask('structure',name+'在固態下屬於哪一類？',kind,name+'的特徵為「'+property+'」。',
          other.map(g=>[g[0],g[0]+'的典型特徵為「'+g[3]+'」。']),'依組成粒子和作用力分類','crystal');
        ask('structure','下列何者最符合固態'+name+'的結構與性質？',property,reason,
          other.map(g=>[g[3],'這描述的是'+g[0]+'，例如'+g[4][0]+'。']),'由結構推論性質','property');
        ask('bond','下列哪一種物質在固態下和'+name+'有相同的晶體類型與主要鍵結？',
          names[(names.indexOf(name)+1)%names.length],reason,
          other.map(g=>[calibrationShuffle(g[4])[0],'此物質為'+g[0]+'，'+g[2]+'。']),'比較晶體類型與鍵結','compareBond');
      }
    }
    const rows=formulas.map(f=>{
      const item=window.CHEM_FORMULA_DATA.find(r=>r.f===f);
      const name=f==='Fe2O3'?'氧化鐵（III）':f==='CuSO4'?'無水硫酸銅（II）':item.n;
      const counts=countAtoms(f), entries=Object.entries(counts);
      const detail=entries.map(([e,n])=>e+' × '+n).join('、');
      const total=Object.values(counts).reduce((a,b)=>a+b);
      const formula=pretty(f), M=mass(counts);
      const info=entries.map(([e])=>e+'＝'+weights[e]).join('、');
      const expr=entries.map(([e,n])=>weights[e]+' × '+n).join(' ＋ ')+' ＝ '+M;
      numeric('atomCount','total','依 '+formula+' 的化學式，各元素的原子個數合計為多少？',total,' 個','括號外下標乘上括號內每個下標，未標示的下標為 1。',detail+'，合計 '+total+' 個。',[
        [entries.length,'這只計入了元素種類。'],[Math.max(...Object.values(counts)),'只取了原子數最多的一種元素。']]);
      for(const [e,n] of entries){
        for(const k of [2,3,5]){
          numeric('atomCount','coefficient','在 '+k+formula+' 中，依係數與下標共計有多少個 '+e+' 原子？',k*n,' 個','前方係數乘上每份化學式中的原子數。',detail+'，所以 '+e+' 有 '+k+' × '+n+' ＝ '+k*n+' 個。',[
            [n,'漏乘前方係數。'],[k,'漏乘該元素在化學式中的個數。'],[total*k,'這是全部原子的總數。']]);
        }
        const pct=100*n*weights[e]/M;
        numeric('composition','percent',formula+' 中 '+e+' 的質量百分率約為多少？（原子量取 '+info+'，四捨五入至小數第一位）',pct,'%',
          '元素質量百分率＝該元素的質量貢獻 ÷ 式量 × 100%',
          '式量為 '+expr+'。'+e+' 占 '+weights[e]+' × '+n+' ÷ '+M+' × 100% ≈ '+pct.toFixed(1)+'%。',[
            [100*weights[e]/M,'只計一個原子，漏乘下標。'],[100*n/total,'這是原子個數百分率。'],[100-pct,'這是其餘元素的質量百分率。']
          ],x=>x.toFixed(1));
      }
      return [name,formula,name+'寫作 '+formula+'，每份化學式中有 '+detail+'。'];
    });
    match('naming',rows,0,1,x=>x+'的化學式為何？',r=>r[2],'write');
    match('naming',rows,1,0,x=>'化學式 '+x+' 對應哪一個名稱？',r=>r[2],'name');
    pools.composition.push(...window.CalibrationPractice.pool(1));
    const gcd=(x,y)=>y?gcd(y,x%y):x;
    const simple=(x,y)=>{const g=gcd(x,y);return (x/g)+'∶'+(y/g);};
    for(const {terms,equation} of data.stoichiometry){
      const split=equation.split('→')[0].split('＋').length;
      const parts=terms.map(([f,c])=>({f,c,atoms:countAtoms(f)}));
      const skeleton=parts.map(({f},i)=>(i===0?'':i===split?' → ':' ＋ ')+'□'+f).join('');
      const inventory=side=>{
        const out={};
        for(const {atoms,c} of side) for(const [e,n] of Object.entries(atoms))out[e]=(out[e]||0)+c*n;
        return out;
      };
      const left=inventory(parts.slice(0,split)),right=inventory(parts.slice(split));
      if(Object.keys({...left,...right}).some(e=>left[e]!==right[e]))throw Error('反應式未平衡 '+equation);
      const check='兩側各有 '+Object.entries(left).map(([e,n])=>e+' × '+n).join('、')+'，配平為 '+equation+'。';
      const sum=parts.reduce((s,p)=>s+p.c,0);
      for(const p of parts){
        numeric('balance','missing',skeleton+'。填入最簡正整數係數後，'+p.f+' 的係數是多少？',p.c,'','只調整係數，維持每一種元素的原子數守恆。',check,[
          [p.c*2,'整組係數加倍後不再是最簡整數比。'],[sum,'這是全式係數總和。']]);
      }
      numeric('balance','sum',skeleton+'。以最簡正整數配平後，所有係數的總和是多少？（含 1）',sum,'','各物種的係數均應計入。',check+parts.map(p=>p.c).join(' ＋ ')+' ＝ '+sum+'。',[
        [parts.length,'僅計算物種數會忽略係數大於 1 的物質。'],[sum*2,'全式加倍不符合最簡正整數的要求。']]);
      for(const a of parts.slice(0,split))for(const b of parts.slice(split)){
        const target=simple(a.c,b.c), choices=new Map();
        for(const [x,y] of [[b.c,a.c],[1,1],[a.c+1,b.c],[a.c,b.c+1],[2,3],[3,2],[4,1]]){
          const choice=simple(x,y);
          if(choice!==target)choices.set(choice,'此比例不等於 '+a.c+' ∶ '+b.c+'，須按消耗量在前、生成量在後排列。');
        }
        ask('ratio','依 '+equation+'，消耗的 '+a.f+' 與生成的 '+b.f+' 的莫耳數最簡比為何？',target,
          '係數依序為 '+a.c+' 和 '+b.c+'，約分後為 '+target+'。',[...choices],'反應的莫耳數比等於平衡反應式的係數比。','moleRatio');
        pools.ratio.at(-1).numeric=true;
        const ma=mass(a.atoms),mb=mass(b.atoms);
        const info='（莫耳質量取 '+a.f+' 為 '+ma+'、'+b.f+' 為 '+mb+'，單位 g/mol）';
        for(const k of [0.5,1,2]){
          const na=a.c*k,nb=b.c*k, ga=ma*na,gb=mb*nb;
          numeric('ratio','mol','依 '+equation+'，消耗 '+na+' mol '+a.f+' 時生成多少 mol '+b.f+'？',nb,' mol',
            '生成量＝消耗量 × 生成物係數 ÷ 反應物係數',na+' × '+b.c+' ÷ '+a.c+' ＝ '+nb+' mol。',[
              [na,'直接沿用消耗量，漏掉係數比。'],[na*a.c/b.c,'係數比顛倒。'],[na*b.c,'漏除反應物係數。']]);
          for(const reverse of [false,true]){
            const [source,dest,m1,m2,g1,g2]=reverse?[b,a,mb,ma,gb,ga]:[a,b,ma,mb,ga,gb];
            numeric('yieldMass',reverse?'reactant':'product','依 '+equation+'，'+(reverse?'生成 ':'消耗 ')+g1+' g '+source.f+'，對應'+(reverse?'消耗':'生成')+'多少克 '+dest.f+'？'+info,g2,' g',
              '先將質量換成莫耳數，按係數比換算，再乘目標物的莫耳質量。',
              g1+' ÷ '+m1+' ＝ '+approx(g1/m1)+' mol，'+approx(g1/m1)+' × '+dest.c+' ÷ '+source.c+' × '+m2+' ＝ '+g2+' g。',[
                [g1*dest.c/source.c,'係數比只適用於莫耳數，不能直接當作質量比。'],
                [g1/m1*m2,'漏乘反應係數比。'],[g2/m2,'這是莫耳數，還要換成克。']]);
          }
        }
      }
    }
    for(const {process,heat,rule} of data.thermoFacts){
      const release=heat==='放熱', sign=release?'負':'正';
      const name=process.includes('溶於水')?process+'形成稀溶液':process;
      const choices=[['放熱，ΔH＜0','放熱時系統向外傳熱，焓降低。'],['吸熱，ΔH＞0','吸熱時系統從外界吸熱，焓升高。'],
        ['吸熱，ΔH＜0','定壓吸熱時焓變為正。'],['放熱，ΔH＞0','定壓放熱時焓變為負。']];
      ask('reactionHeat','定壓下，以發生變化的物質為系統，「'+name+'」的熱效應為何？',
        choices[release?0:1][0],rule+'因此為'+heat+'，焓變為'+sign+'值。',choices,'只考慮體積功，定壓下系統吸收的熱量等於焓變。','heatSign');
    }
    for(const [f,action,heat] of [['CH₄','完全燃燒生成二氧化碳和液態水',890],['H₂','完全燃燒生成液態水',286],['CaCO₃','完全分解為氧化鈣與二氧化碳',178],['C（石墨）','完全燃燒生成二氧化碳',394]]){
      const verb=f==='CaCO₃'?'吸收':'放出';
      for(const n of [0.25,0.5,1.5,2,3]){
        const premise='在相同條件下，每 1 mol '+f+' '+action+'約'+verb+' '+heat+' kJ。';
        numeric('reactionHeat','heatAmount',premise+n+' mol '+f+' 完成相同反應約'+verb+'多少熱量？',n*heat,' kJ',
          '反應熱量大小與參與反應的莫耳數成正比。',n+' × '+heat+' ＝ '+n*heat+' kJ。',[
            [heat/n,'應乘上反應量。'],[heat,'這是每莫耳反應的熱量。'],[n*heat*2,'題目已按每莫耳給值，不必加倍。']]);
        numeric('reactionHeat','heatMoles',premise+'若共'+verb+' '+n*heat+' kJ，反應了多少 mol '+f+'？',n,' mol',
          '莫耳數＝總熱量大小 ÷ 每莫耳反應的熱量大小',n*heat+' ÷ '+heat+' ＝ '+n+' mol。',[
            [1/n,'總熱量應放在分子。'],[n*2,'反應量多算一倍。'],[n/2,'反應量少算一半。']]);
      }
    }
    return pools;
  }
  return {labels,calculation,build,countAtoms};
})();
