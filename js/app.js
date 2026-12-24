const $=id=>document.getElementById(id),root=$('app'),key='pw.sim.v1'
let db={game:null,speed:1,stats:levels.map(()=>[0,0]),records:[],peak:0,hit:0}
try{db=JSON.parse(localStorage.getItem(key))||db}catch{$('warning').hidden=false}
if(!['ko','ja'].includes(db.lang))db.lang=detectedLanguage()
setUILanguage(db.lang)
const put=(el,markup)=>{el.innerHTML=localize(markup)}
const speeds=[1,1.5,2]
if(!speeds.includes(db.speed))db.speed=1
const speedGlyph=()=>'>'.repeat(speeds.indexOf(db.speed)+1)
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{$('warning').hidden=false}}
let g=db.game,level=g?.level??1,actions=[],unit=0,playing=false,started=0
const btn=(text,fn,cls='',off=false)=>'<button class="'+cls+'" onclick="'+fn+'" '+(off?'disabled':'')+'>'+text+'</button>'
const row=html=>'<div class="row">'+html+'</div>'
const line=(a,b)=>'<header><span>'+a+'</span><span>'+b+'</span></header>'
const bossName=(l=g.level)=>levels[l]+' BOSS'
const sideName=k=>k?bossName():'용사 파티'
const clock=t=>[Math.floor(t/60000),Math.floor(t/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
let descriptionLevel=null
const affinityDiagram=`<svg class="affinity" viewBox="0 0 300 270" role="img" aria-label="불은 전기에, 전기는 물에, 물은 불에 유리합니다. 무속성은 상성이 없습니다.">
 <defs>
  <marker id="arrow-fire" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#f47b65"/></marker>
  <marker id="arrow-electric" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#eac46d"/></marker>
  <marker id="arrow-water" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#6eb4e5"/></marker>
 </defs>
 <g fill="none" stroke-width="1.8" stroke-linecap="round">
  <path d="M173 79 L225 175" stroke="#f47b65" marker-end="url(#arrow-fire)"/>
  <path d="M201 215 H99" stroke="#eac46d" marker-end="url(#arrow-electric)"/>
  <path d="M75 175 L127 79" stroke="#6eb4e5" marker-end="url(#arrow-water)"/>
 </g>
 <g text-anchor="middle" font-size="19" font-weight="700">
  <circle cx="150" cy="42" r="35" fill="#422b30" stroke="#f47b65" stroke-width="1.4"/>
  <text x="150" y="49" fill="#f47b65">불</text>
  <circle cx="245" cy="215" r="35" fill="#413925" stroke="#eac46d" stroke-width="1.4"/>
  <text x="245" y="222" fill="#eac46d">전기</text>
  <circle cx="55" cy="215" r="35" fill="#233a51" stroke="#6eb4e5" stroke-width="1.4"/>
  <text x="55" y="222" fill="#6eb4e5">물</text>
  <text x="150" y="142" font-size="17" fill="#c79aff">무속성</text>
  <text x="150" y="161" font-size="11" font-weight="500" fill="#a2b0bc">상성 없음</text>
 </g>
 </svg>`
function difficultyDescription(i){
 const emphasis=t=>'<strong class="gold">'+t+'</strong>'
 const elem=(e,t,bold=false)=>'<span class="element '+e+(bold?' emphasized':'')+'">'+t+'</span>'
 if(language==='ja'){
  const common=elem('w','水')+'、'+elem('f','火')+'、'+elem('e','電気')
  const attributes=i?common+'と'+elem('d','無属性',true)+'の'+emphasis('4属性')+'を使用します。':common+'の'+emphasis('3属性')+'を使用します。'
  const bonus=i===2?'相性・スタンボーナスは'+emphasis('1.2倍')+'です。反射ボーナスはありません。':'相性・スタンボーナスは'+emphasis('1.5倍')+'、反射ボーナスは'+emphasis('1.2倍')+'です。'
  const details=['敵のHP <strong class="hp-highlight">'+maxHP[i]+'</strong>','スタンゲージ '+emphasis(i+4),'敵は'+emphasis((i+4)+'回')+'行動します。（AP '+(i+4)+'）',attributes,bonus,['比較的わかりやすいパターンを使用します。','運に左右されるパターンを使用します。','少々理不尽なパターンを使用することもあります。'][i]]
  if(i===2){details.push(elem('d','無属性魔法')+'に見せかけて'+elem('x','待機',true)+'することがあります。');details.push('ボスをスタンさせると勇者パーティーのHPが<strong class="good">'+rules.hardHeal+'</strong>回復します。')}
  details.push(emphasis('カオス')+'は'+common+'のうち、毎ターンランダムに選ばれた'+emphasis('2属性')+'だけを使用できます。')
  return '<h2>'+levels[i]+' 難易度</h2><ul>'+details.map(t=>'<li>'+t+'</li>').join('')+'</ul>'
 }
 let attributes=elem('w','물')+', '+elem('f','불')+', '+elem('e','전기')
 attributes+=i?'와 '+elem('d','무속성',true)+'을 포함해 '+emphasis('4개 속성')+'을 사용합니다.':'의 '+emphasis('3개 속성')+'을 사용합니다.'
 let bonus=i===2?'상성 및 스턴 보너스 '+emphasis('1.2배')+'가 적용되며, 반사 보너스는 없습니다.':'상성 및 스턴 보너스 '+emphasis('1.5배')+', 반사 보너스 '+emphasis('1.2배')+'가 적용됩니다.'
 let details=[
  '적의 HP <strong class="hp-highlight">'+maxHP[i]+'</strong>',
  '스턴 게이지 '+emphasis(i+4),
  '적이 '+emphasis((i+4)+'번')+' 행동합니다. (AP '+(i+4)+')',
  attributes,bonus,
  ['비교적 알기 쉬운 패턴을 사용합니다.','약간 운에 맡겨야 하는 패턴을 씁니다.','조금은 불합리한 패턴을 쓸 수도 있습니다.'][i]
 ]
 if(i===2){
  details.push(elem('d','무속성 마법')+'을 가장하여 '+elem('x','대기',true)+'하기도 합니다.')
  details.push('보스를 스턴에 빠뜨리면 용사 파티의 HP를 <strong class="good">'+rules.hardHeal+'</strong> 회복합니다.')
 }
 details.push(emphasis('카오스')+'는 '+elem('w','물')+', '+elem('f','불')+', '+elem('e','전기')+' 중 매 턴 랜덤하게 '+emphasis('2가지 속성')+'만을 사용할 수 있습니다.')
 return '<h2>'+levels[i]+' 난이도</h2><ul>'+details.map(t=>'<li>'+t+'</li>').join('')+'</ul>'
}
let descriptionFit=null
function applyDescriptionFit(panel,fit){
 for(const [k,v] of Object.entries(fit))panel.style.setProperty('--desc-'+k,v)
}
function fitHomeDescriptions(panel){
 const stage=panel.parentElement
 const height=stage.clientHeight,width=stage.clientWidth
 if(height<=0||width<=0)return
 if(descriptionFit?.height===height&&descriptionFit?.width===width){
  applyDescriptionFit(panel,descriptionFit.fit);return
 }
 const hidden=panel.hidden
 panel.hidden=false
 panel.innerHTML=difficultyDescription(2)
 let fit
 for(let step=0;step<=24;step++){
  const font=Math.max(8,14-step*.25)
  const leading=Math.max(1.15,1.4-step*.01)
  const gap=Math.max(1,5-step*.25)
  const pad=Math.max(4,12-step*.4)
  fit={font:font+'px',leading:String(leading),gap:gap+'px',pad:pad+'px',title:Math.max(12,font+4)+'px',heading:Math.max(3,9-step*.25)+'px'}
  applyDescriptionFit(panel,fit)
  if(panel.offsetHeight<=height&&panel.scrollHeight<=panel.clientHeight+1)break
 }
 descriptionFit={height,width,fit}
 panel.hidden=hidden
}
function showDifficulty(){
 let overlay=$('difficulty-description')
 if(!overlay)return
 fitHomeDescriptions(overlay)
 overlay.hidden=descriptionLevel===null
 if(!overlay.hidden){overlay.innerHTML=difficultyDescription(descriptionLevel);overlay.scrollTop=0}
 root.querySelectorAll('.difficulty-buttons button').forEach((b,i)=>{
  b.classList.toggle('on',i===level)
  b.setAttribute('aria-expanded',String(i===descriptionLevel))
 })
}
function selectDifficulty(i){
 level=i
 descriptionLevel=descriptionLevel===i?null:i
 showDifficulty()
}
document.addEventListener('click',e=>{
 if(descriptionLevel!==null&&$('difficulty-description')&&!e.target.closest('button')){
  descriptionLevel=null
  showDifficulty()
 }
})
function changeLanguage(value){
 db.lang=value==='ja'?'ja':'ko';setUILanguage(db.lang);descriptionFit=null;save();home()
}
function home(){
 clearRecoveryEffect()
 root.className='home-screen'
 descriptionLevel=null
 put(root,'<div class="home"><div class="home-heading"><select class="language-select" aria-label="Language" onchange="changeLanguage(this.value)"><option value="ko" '+(language==='ko'?'selected':'')+'>한국어</option><option value="ja" '+(language==='ja'?'selected':'')+'>日本語</option></select><h1>PW Simulator</h1>'+btn('게임 설명','guide(0)','guide-link')+'</div><div class="home-stage">'+affinityDiagram+'<section class="difficulty-description" id="difficulty-description" hidden></section></div>'+
 (g?btn('이어하기 · '+levels[g.level]+' '+g.turn+'턴','enter()','primary'):'')+
 '<div class="row difficulty-buttons">'+levels.map((l,i)=>btn(l,'selectDifficulty('+i+')',level===i?'on':'')).join('')+'</div>'+
 btn('새 게임','begin()',g?'':'primary')+btn('플레이 기록','records()','plain')+'</div>')
 showDifficulty()
}
const guideTitles=['행동 배치','마법과 상성','HP와 스턴','대미지와 보너스']
const guideList=items=>'<ul class="guide-list">'+items.map(t=>'<li>'+t+'</li>').join('')+'</ul>'
const guideElement=(e,t=names[e])=>'<b class="guide-element '+e+'">'+t+'</b>'
const guideTable=(head,rows)=>'<table class="guide-table"><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function guideContent(i){
 if(i===0)return guideList([
  '매 턴 적의 행동이 프레임 단위로 제시됩니다. 전투 개시 전에는 속성만 공개되며, 무속성과 대기는 모두 <b>?</b>로 표시됩니다.',
  'AP는 매 턴 적의 공격 행동 횟수를 의미합니다. 대기는 포함되지 않습니다.',
  '용사 파티의 행동을 첫 번째 프레임부터 순서대로 배치합니다.',
  '각 캐릭터는 한 턴에 한 번만 행동할 수 있습니다. 다만 대기 행동은 횟수 제한 없이 가능합니다.'
 ])+guideTable(['캐릭터','사용 가능한 행동'],[
  ['용사',guideElement('r')+', 대기'],
  ['라이트',['w','f','e'].map(e=>guideElement(e)).join(', ')],
  ['카오스','매 턴 무작위 2개 속성'],
  ['볼트',guideElement('e')],
  ['닉시',guideElement('w')]
 ])+guideList(['모든 프레임을 채우면 전투를 시작할 수 있습니다.'])
 if(i===1){
  const card=label=>'<div class="guide-card f"><b>불</b><small>'+label+'</small></div>'
  return '<div class="guide-spell-examples"><div><div>'+card('마법')+'</div><small>소마법 · 1프레임</small></div><div><div>'+card('영창')+card('마법')+'</div><small>대마법 · 2프레임</small></div></div><div class="guide-affinity">'+affinityDiagram+'</div>'+guideList([
   '대마법과 소마법이 충돌하면 속성에 관계없이 대마법이 승리합니다.',
   '같은 수준의 마법이 충돌하면 속성 상성에 따라 승패가 결정됩니다.',
   '같은 속성이거나 한쪽이 무속성이면, 같은 수준의 마법끼리 상쇄됩니다.',
   '반사는 속성이나 마법의 수준과 관계없이 상대의 마법을 되돌려 줍니다. 영창은 반사할 수 없습니다.',
   '무속성 마법은 보스만 사용할 수 있습니다.'
  ])
 }
 if(i===2)return '<div class="guide-hp-example"><header><b>용사 파티</b><b class="good">724 <small>/ 1000</small></b></header><div class="track"><i style="background:var(--mint);transform:scaleX(.724)"></i></div><div class="dots">'+Array.from({length:5},(_,k)=>'<i class="'+(k<3?'lit':'')+'"></i>').join('')+'</div></div>'+guideList([
  '공격을 받으면 HP와 스턴 마커가 감소합니다.',
  '소마법에 피격되면 마커 1개, 대마법에 피격되면 마커 2개가 감소합니다.',
  '모든 마커가 소진되면 다음 프레임에 스턴 상태가 됩니다.',
  '스턴 상태에서는 어떤 행동도 발동하지 않으며, 해당 프레임이 끝나면 모든 마커가 회복됩니다.',
  '스턴 상태에서 받은 공격은 회복 후의 마커에 영향을 주지 않습니다.',
  '영창 중 피격되거나 스턴 상태라면 영창이 무효화되고, 이어지는 마법은 소마법으로 발동합니다.',
  '어느 한쪽의 HP가 0이 되면 전투가 종료됩니다.'
 ])
 return guideTable(['공격','기본 대미지'],[['소마법','100~159'],['대마법','200~318']])+guideList([
  '용사 파티의 마법은 3% 확률로 치명타가 발생합니다. 스턴 상태의 보스를 공격하면 반드시 치명타가 발생합니다. 적의 공격과 반사에는 치명타가 발생하지 않습니다.',
  '치명타는 모든 보너스를 적용한 최종 대미지를 2배로 만듭니다. 증가량은 추가 대미지에 합산됩니다.',
  '피해를 받지 않고 연속으로 공격에 성공하면, 2연속 공격부터 대미지 배율이 0.1씩 증가합니다.',
  '대기하거나 마법이 상쇄되어도 연속 공격 횟수는 유지됩니다. 피해를 받으면 초기화됩니다.',
  '상성상 유리하거나 스턴 상태의 상대를 공격하면 추가 보너스가 적용됩니다.',
  '반사는 적 마법의 기본 대미지에 용사 파티의 연속 공격 보너스와 반사 보너스를 적용합니다.'
 ])+'<div class="guide-damage-example"><small>라이트의 공격</small><div class="damage f"><b>286</b> <span>+400</span></div><div class="damage-details"><b class="damage-label f">불 대마법</b><div class="damage-bonuses"><small>공격 보너스 ×1.6</small><small>상성 유리 ×1.5</small></div></div></div><p>기본 대미지는 공격의 속성색으로 표시되며, 무속성은 흰색입니다. 분홍색 숫자는 보너스로 증가한 대미지입니다. 치명타가 발생하면 추가 대미지와 치명타 ×2가 붉은색으로 표시됩니다. 반사의 기본 대미지는 되돌려 준 마법의 속성색으로 표시됩니다.</p>'
}
function guide(page=0){
 descriptionLevel=null
 page=Math.max(0,Math.min(guideTitles.length-1,page))
 root.className='guide-screen'
 put(root,'<header class="guide-header"><h2>게임 설명</h2>'+btn('닫기','home()','plain')+'</header><h2 class="guide-title">'+(page+1)+' / '+guideTitles.length+'　'+guideTitles[page]+'</h2><article class="guide-content">'+guideContent(page)+'</article><nav class="guide-navigation">'+btn('‹','guide('+(page-1)+')','',page===0)+'<span>'+(page+1)+' / '+guideTitles.length+'</span>'+btn('›','guide('+(page+1)+')','',page===guideTitles.length-1)+'</nav>')
}

function begin(difficulty=level){
 if(g){
  if($('restart-confirm'))return
  root.insertAdjacentHTML('beforeend',localize('<div class="confirm-shade" id="restart-confirm"><section class="confirm-panel" role="dialog" aria-modal="true" aria-label="새 게임 확인"><strong>진행 중인 전투를 지우고 새 게임을 시작할까요?</strong>'+row(btn('확인','startNew('+difficulty+')','primary')+btn('취소','closeRestart()'))+'</section></div>'))
  return
 }
 startNew(difficulty)
}
function closeRestart(){$('restart-confirm')?.remove()}
function startNew(difficulty){
 clearRecoveryEffect()
 closeRestart()
 level=difficulty;g=db.game=newGame(level);save();enter()
}
function records(recent=false){
 root.className='records-screen'
 const wins=db.stats.reduce((n,s)=>n+s[0],0),total=db.stats.flat().reduce((a,b)=>a+b,0)
 const rate=(w,n)=>n?(100*w/n).toFixed(1)+'%':'—'
 const content=recent?db.records.map(r=>'<details class="stats"><summary>'+
 line('<strong class="'+(r.win?'good">승리':'bad">패배')+'</strong>　'+levels[r.level],'<small>'+new Date(r.date).toLocaleString(locale())+'</small>')+line(r.turn+'턴 · '+clock(r.time),'⌄')+'</summary>'+
 [['용사 파티 최종 HP',r.hp],[bossName(r.level)+' 최종 HP',r.enemy],['최고 연속 공격',r.peak],['최대 단일 대미지',r.hit]].map(a=>'<p>'+a[0]+'　'+a[1]+'</p>').join('')+'</details>').join('')||'아직 완료한 전투가 없습니다.':
 '<div class="stats">'+row(['전체','승리','패배'].map((x,i)=>'<div>'+x+'<b>'+[total,wins,total-wins][i]+'</b></div>').join(''))+'</div><div class="stats">'+line('전체 승률',rate(wins,total))+'</div>'+
 db.stats.map(([w,l],i)=>'<div class="stats">'+line(levels[i],w+'승 '+l+'패　'+rate(w,w+l))+'<div class="track" style="margin-top:12px;background:'+(w+l?'#794349':'#36424e')+'"><i style="background:var(--mint);width:'+(100*w/(w+l||1))+'%"></i></div></div>').join('')+
 '<div class="stats">'+line('최고 연속 공격',db.peak+'연속')+'<br>'+line('최대 단일 대미지',db.hit)+'</div>'
 put(root,line('<h2>플레이 기록</h2>',btn('닫기','home()','plain'))+row(btn('전적','records()',recent?'':'on')+btn('최근 플레이','records(true)',recent?'on':''))+'<div class="scroll">'+content+'</div>')
}
function enter(){
 root.className='game'
 actions=[];unit=0;started=performance.now()
 put(root,'<header class="top">'+btn('메뉴','leave()')+'<div class="battle-difficulty"><b>'+levels[g.level]+'</b>'+btn('?','toggleBattleDifficulty()','battle-help-button')+'</div><b class="turn-number">'+g.turn+'턴</b>'+btn('&gt;'.repeat(speeds.indexOf(db.speed)+1),'speed(this)')+'</header>'+
 '<div class="side" id="s1"></div><div class="rail" id="enemy"></div><div class="mid" id="mid"></div><div class="rail" id="ally"></div><div class="side" id="s0"></div><div class="controls" id="controls"></div><div class="battle-help" id="battle-help" hidden onclick="if(event.target===this)toggleBattleDifficulty()"><section class="difficulty-description battle-help-panel" role="dialog" aria-label="난이도 설명">'+difficultyDescription(g.level)+btn('닫기','toggleBattleDifficulty()')+'</section></div>')
 root.style.setProperty('--n',g.enemy.length)
 root.style.setProperty('--card-fs',g.enemy.length>=12?'10px':g.enemy.length>=10?'11px':'12px')
 root.style.setProperty('--actor-fs',g.enemy.length>=13?'6.8px':g.enemy.length>=12?'7.5px':g.enemy.length>=10?'8.5px':'9px')
 statusBars(g.sides)
 if(g.play)replay();else choose()
}
function toggleBattleDifficulty(){
 const overlay=$('battle-help')
 if(!overlay||playing)return
 overlay.hidden=!overlay.hidden
 root.querySelector('.battle-help-button').setAttribute('aria-expanded',String(!overlay.hidden))
 if(!overlay.hidden){
  const panel=overlay.querySelector('.battle-help-panel')
  if(descriptionFit)applyDescriptionFit(panel,descriptionFit.fit)
  panel.scrollTop=0
 }
}
function leave(){if(!g)return home();if(!playing){g.time+=performance.now()-started;save();home()}}
function speed(b){
 let previous=db.speed
 if(recoveryEffect)advanceRecovery(performance.now(),previous)
 db.speed=speeds[(speeds.indexOf(previous)+1)%speeds.length]
 b.textContent=speedGlyph()
 for(let a of root.getAnimations?.({subtree:true})||[]){
  const rate=a.playbackRate*db.speed/previous
  if(a.updatePlaybackRate)a.updatePlaybackRate(rate);else a.playbackRate=rate
 }
 save()
}
function statusBars(sides){
 sides.forEach((s,i)=>{
 let max=hpMaximum(g,i)
 put($('s'+i),line('<strong class="side-name">'+sideName(i)+'</strong>'+(i?'<span class="ap">AP '+g.enemy.filter(a=>power(a)>0).length+'</span>':''),'<b class="hp"><span>'+s.hp+'</span> <small>/ '+max+'</small></b>')+
 '<div class="track">'+('<i style="transform:scaleX('+s.hp/max+')"></i>').repeat(2)+'</div>'+
 line('<div class="dots">'+Array.from({length:s.max},(_,k)=>'<i class="'+(k<s.m?'lit':'')+'"></i>').join('')+(!s.m?'　<span class="stun-status">스턴</span>':'')+'</div>','<small class="combo"><b>'+s.combo+'</b>연속 공격</small>'))
 })
 attachRecoveryMarker(sides[0].hp)
}
function rails(plan,index=-1,frame,resolved=true){
 const actors=index<0?actorsNow():g.play.actors
 ;[plan,g.enemy].forEach((list,k)=>{
 const rail=$(k?'enemy':'ally')
 // Maintain the same card nodes so each active card can transition smoothly.
 if(rail.children.length!==g.enemy.length){
  rail.innerHTML=g.enemy.map(()=>'<div class="card"></div>').join('')
  void rail.offsetWidth
 }
 rail.classList.toggle('replaying',index>=0)
 g.enemy.forEach((_,i)=>{
 let a=list[i],el=a?.slice(-1).toLowerCase(),label=!a?'':a.length===2?'영창':power(a)?'마법':''
 if(index<0&&k){if('dx'.includes(el))el='u';label=''}
 let stunned=index<0?i===0&&!g.sides[k].m:(i<=index&&g.play.frames[i].stun[k])||(resolved&&i===index+1&&!frame.sides[k].m)
 let invalid=index>=0&&(i<index||resolved&&i===index)&&a?.length===2&&g.play.frames[i]?.broken?.[k]
 let actor=k?null:actors?.[i]
 let card=rail.children[i]
 card.style.setProperty('--card-motion',(rules.cardMotion/db.speed)+'ms')
 card.className='card '+(el||'')+(i===index?' live':'')+(index>=0&&Math.abs(i-index)===1?' near':'')+(i<index?' past':!k&&i===plan.length?' next':'')+(stunned?' stun':'')+(invalid?' invalid':'')
 let content='<span class="card-label">'+(a?names[el]:i+1)+'</span>'+(label?'<small class="card-label">'+label+'</small>':'')+(invalid?'<small class="invalid-label">무효</small>':'')+(actor!=null?'<span class="actor">'+partyNames[actor]+'</span>':'')
 const translated=localize(content)
 if(card.innerHTML!==translated)card.innerHTML=translated
 card.title=actor==null?'':localize(partyNames[actor])
 })
 })
}
const planNow=()=>actions.flatMap(a=>a.cards)
const actorsNow=()=>actions.flatMap(a=>a.cards.map(()=>Math.max(0,a.id)))
function renderActionControls(){
 let plan=planNow(),left=g.enemy.length-plan.length,used=i=>actions.some(a=>a.id===i),sets=['r','few',g.pair,'e','w']
 let group=sets.map((set,i)=>btn(partyNames[i]+'<span>'+(i&&used(i)?'선택<br>완료':!i&&used(0)?'대기':set.split('').map(e=>'<em class='+e+'>'+names[e]+'</em>').join(' '))+'</span>','unit='+i+';choose()',unit===i?'on':'',!!i&&used(i)||!left)).join('')
 let magic=(e,big)=>btn(names[e]+(unit?(big?(language==='ja'?' 大':' 대'):(language==='ja'?' 小':' 소')):''),"add('"+e+"',"+big+")",'magic '+e,!left||big&&left<2||e==='r'&&used(0))
 let spells=unit?[false,true].map(b=>row([...sets[unit]].map(e=>magic(e,b)).join(''))).join(''):row(magic('r',false)+magic('x',false))
 put($('controls'),row(group)+spells+'<div class="row lower">'+btn('마지막 행동 취소','undo(false)','plain',!plan.length)+btn('전체 초기화','undo(true)','plain',!plan.length)+'</div>')
}
function restoreActionControls(){
 const saved=g.play
 if(saved.choices)actions=copy(saved.choices)
 else{
  actions=[]
  for(let i=0;i<saved.plan.length;i++){
   const a=saved.plan[i],id=a==='x'?-1:(saved.actors?.[i]??0)
   const cards=a.length===2?[a,saved.plan[++i]]:[a]
   actions.push({id,cards})
  }
 }
 unit=saved.unit??0
 renderActionControls()
 const controls=$('controls')
 controls.classList.add('is-replay')
 controls.querySelectorAll('button').forEach(b=>{b.disabled=true})
}
function choose(){
 if(playing)return
 let plan=planNow(),left=g.enemy.length-plan.length
 rails(plan)
 renderActionControls()
 put($('mid'),left?'<strong>'+(plan.length+1)+'번째 프레임</strong><small>남은 칸 '+left+' / '+g.enemy.length+'</small>':'<strong>전투를 시작하시겠습니까?</strong>'+row(btn('시작','commit()','primary')+btn('취소','undo(false)')))
}

function add(e,big){
 if(playing)return
 actions.push({id:e==='x'?-1:unit,cards:big?['c'+e,e.toUpperCase()]:[e]})
 unit=0;choose()
}
function undo(all){if(playing)return;unit=actions.at(-1)?.id||0;if(unit<0)unit=0;actions.splice(all?0:-1);choose()}
function commit(){
 if(playing||planNow().length!==g.enemy.length)return
 g.time+=performance.now()-started
 g.play=resolveTurn(g,planNow());g.play.actors=actorsNow();g.play.choices=copy(actions);g.play.unit=unit;save();replay()
}
// Each visible item has its own radial recoil. Individual CSS translate
// composes with the card movement, damage entry, HP fills and critical pulse.
function criticalShock(damage){
 const center=damage.getBoundingClientRect(),cx=center.left+center.width/2,cy=center.top+center.height/2
 const selector='.top>button,.top .battle-difficulty>b,.top .battle-help-button,.top .turn-number,.side-name,.ap,.hp,.track,.dots i,.stun-status,.combo,.rail .card,.attack-source,.damage b,.damage span,.damage-label,.damage-bonuses small,.controls button'
 const targets=[...root.querySelectorAll(selector)].map((el,i)=>({el,i,rect:el.getBoundingClientRect()}))
 for(const {el,i,rect} of targets){
  if(!rect.height&&!el.matches('.damage span'))continue
  let dx=rect.left+rect.width/2-cx,dy=rect.top+rect.height/2-cy
  const distance=Math.hypot(dx,dy)
  if(distance<2){dx=(i%2?1:-1)*8;dy=-5}
  const length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length
  const strength=12+5*(1-Math.min(1,distance/450))+(i%5-2)*.8
  const sway=(i%2?1:-1)*(2+i%3)
  const frames=[[0,0,0],[.09,-.30,-.3],[.22,1,1],[.41,-.48,-.8],[.59,.30,.45],[.77,-.14,-.25],[.90,.06,.1],[1,0,0]]
  el.animate(frames.map(([offset,radial,tangent])=>({offset,translate:`${(ux*strength*radial-uy*sway*tangent).toFixed(2)}px ${(uy*strength*radial+ux*sway*tangent).toFixed(2)}px`})),{duration:rules.hitShake/db.speed,easing:'linear'})
 }
}
function showFrame(f,i){
 let h=f.hit,mid=$('mid')
 rails(g.play.plan,i,f)
 // Keep stunned markers empty until this frame's playback has finished.
 statusBars(f.sides.map((s,k)=>({...s,hp:s.hp-(k===0?(f.heal||0):0),m:f.stun[k]?0:s.m})))
 const note=f.stun.some(Boolean)?'스턴':''
 if(!h){
  mid.innerHTML=''
  return ()=>{}
 }
 let side=$('s'+(1-h.win)),hp=side.querySelector('.hp span'),s=f.sides[1-h.win]
 let before=(i?g.play.frames[i-1].sides:g.sides)[1-h.win].hp
 let extra=h.dmg-h.base
 let tags=[h.combo>1?'공격 보너스 ×'+((h.combo+9)/10).toFixed(1):'',h.tag?h.tag+' ×'+h.mult:''].filter(Boolean)
 let reflected=h.win===0&&f.act[0]==='r',attack=f.act[h.win],element=reflected?'r':attack.toLowerCase()
 let attackLabel=reflected?'반사':names[element]+' '+(power(attack)===2?'대마법':'소마법')
 let damageElement=reflected?f.act[1].toLowerCase():element
 let attacker=reflected?'용사의 반사 공격':(h.win===1?bossName():(partyNames[g.play.actors?.[i]]||'용사 파티'))+'의 공격'
 put(mid,'<small class="attack-source">'+attacker+(h.crit?'　<b class="crit-label '+damageElement+'">치명타!</b>':'')+(note?'　'+note:'')+'</small><div class="damage '+damageElement+(h.crit?' critical':'')+'"><b>0</b> <span></span></div><div class="damage-details"><b class="damage-label '+element+'">'+attackLabel+'</b><div class="damage-bonuses">'+tags.map(t=>'<small>'+t+'</small>').join('')+(h.critMultiplier===2?'<small class="critical-bonus">치명타 ×2</small>':'')+'</div></div>')
 let base=mid.querySelector('.damage b'),plus=mid.querySelector('.damage span'),criticalBonus=mid.querySelector('.critical-bonus')
 let kick=h.base>=200?12:8,attackKick=h.base>=200?8:5
 let shake=(target,strength,duration)=>target.animate([0,-1,1,-.75,.6,-.4,.2,0].map(v=>({transform:'translateX('+v*strength+'px)'})),{duration:duration/db.speed,easing:'ease-out'})
 if(!h.crit){
  shake(side,kick,rules.hitShake)
  shake($('s'+h.win),attackKick,rules.attackShake)
 }
 // Travel toward the side being hit. 800 ms at 1x, 400 ms at 2x.
 const offset=h.win===0?110:-110
 const damage=mid.querySelector('.damage')
 const digits=String(h.base).length+(extra?String(extra).length+1:0)
 if(digits>9)damage.style.setProperty('--number-limit',Math.max(14,Math.floor((mid.clientWidth-12)/(digits*.62)))+'px')
 if(h.crit)criticalShock(damage)
 damage.animate([
  {transform:'translateY('+offset+'px) scale(.76)',opacity:0},
  {transform:'translateY(0px) scale(1.05)',opacity:1,offset:.82},
  {transform:'translateY(0px) scale(1)',opacity:1}
 ],{duration:800/db.speed,easing:'cubic-bezier(.2,.7,.25,1)'})
 let bars=side.querySelectorAll('i'),max=hpMaximum(g,1-h.win)
 return t=>{
  const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**2
  base.textContent=Math.round(h.base*ease(t/1100))
  plus.textContent=extra&&t>440?'+'+Math.round(extra*ease((t-440)/1200)):''
  if(h.crit){
   // Keep the base number at its usual scale; emphasize only the added damage and final bonus.
   const p=Math.min(1,Math.max(0,(t-440)/800)),pulse=Math.sin(Math.PI*p)
   plus.style.transform='scale('+(1+.17*pulse)+')'
   if(criticalBonus)criticalBonus.style.transform='scale('+(1+.07*pulse)+')'
  }
  let v=Math.round(before+(s.hp-before)*ease(t/1440))
  hp.textContent=v
  bars[1].style.transform='scaleX('+v/max+')'
  bars[0].style.transform='scaleX('+((before+(s.hp-before)*ease((t-500)/1700))/max)+')'
 }
}
let recoveryEffect=null
let recoveryRAF=0
const recoveryDuration=speed=>speed===1?3000:speed===1.5?1500:1000
function clearRecoveryEffect(){
 if(recoveryRAF)cancelAnimationFrame(recoveryRAF)
 recoveryRAF=0
 recoveryEffect?.marker?.remove()
 recoveryEffect=null
}
function drawRecoveryHP(effect){
 if(!effect.fill)return
 const side=$('s0'),hp=side?.querySelector('.hp span')
 if(!hp)return
 const t=Math.min(1,effect.progress/.22),v=1-(1-t)**2
 const value=Math.round(effect.from+(effect.to-effect.from)*v)
 hp.textContent=value
 side.querySelectorAll('.track i').forEach(bar=>bar.style.transform='scaleX('+value/effect.max+')')
 if(t>=1)effect.fill=false
}
function attachRecoveryMarker(authoritativeHP){
 const effect=recoveryEffect
 if(!effect)return
 const hp=$('s0')?.querySelector('.hp')
 if(!hp)return
 if(effect.marker.parentElement!==hp)hp.appendChild(effect.marker)
 // A later hit owns the HP animation and must never be overwritten.
 if(authoritativeHP!==effect.to)effect.fill=false
 drawRecoveryHP(effect)
}
function advanceRecovery(now,speed=db.speed){
 const effect=recoveryEffect
 if(!effect)return
 effect.progress=Math.min(.66,effect.progress+Math.max(0,now-effect.last)/recoveryDuration(speed))
 effect.last=now
 const p=effect.progress,fadeIn=Math.min(1,p/.15),fadeOut=Math.max(0,(p-.49)/.17)
 effect.marker.style.opacity=String(fadeIn*(1-fadeOut))
 const x=-24*(1-fadeIn),y=-12*fadeOut
 effect.marker.style.transform='translate('+x+'px,calc(-50% + '+y+'px))'
 drawRecoveryHP(effect)
 if(p>=.66)clearRecoveryEffect()
}
function startRecovery(f){
 clearRecoveryEffect()
 const marker=document.createElement('span')
 marker.className='heal-number'
 marker.textContent='+'+(f.heal||0)
 marker.style.opacity='0'
 const finalHP=f.sides[0].hp,now=performance.now()
 recoveryEffect={marker,from:finalHP-(f.heal||0),to:finalHP,max:hpMaximum(g,0),progress:0,last:now,fill:true}
 attachRecoveryMarker(finalHP)
 function tick(time){
  if(!recoveryEffect)return
  advanceRecovery(time)
  if(recoveryEffect)recoveryRAF=requestAnimationFrame(tick)
 }
 recoveryRAF=requestAnimationFrame(tick)
}
// Card movement is its own phase: never display a new frame's hit or HP
// changes until the cards have finished moving into their new positions.
async function moveFrame(f,i){
 $('mid').innerHTML=''
 rails(g.play.plan,i,f,false)
 void root.offsetWidth // Commit the CSS transitions before collecting them.
 const animations=[...root.querySelectorAll('.rail .card,.rail .card *')]
  .flatMap(el=>el.getAnimations?.()||[])
 const finished=Promise.allSettled(animations.map(a=>a.finished))
 const clock=new Promise(done=>{
  let prev=performance.now(),elapsed=0
  function tick(now){
   elapsed+=Math.min(100,now-prev)*db.speed;prev=now
   if(elapsed>=rules.cardMotion+32)done();else requestAnimationFrame(tick)
  }
  tick(prev)
 })
 await Promise.all([finished,clock])
}
async function animateFrame(f,i){
 await moveFrame(f,i)
 let draw=showFrame(f,i),duration=f.hit?rules.cast:rules.empty
 const recovered=f.healTriggered===true||f.heal>0
 // Start recovery when the impact shake finishes, independently of the boss HP animation.
 // Legacy frames without a stun-trigger flag keep their saved recovery result.
 const healTime=f.healTriggered===true&&f.hit?Math.min(duration,rules.hitShake):duration
 let healingStarted=false
 return new Promise(done=>{
  let prev=performance.now(),elapsed=0
  function tick(now){
   elapsed+=Math.min(100,now-prev)*db.speed;prev=now
   draw(Math.min(elapsed,duration))
   if(recovered&&!healingStarted&&elapsed>=healTime){
    healingStarted=true
    startRecovery(f)
   }
   if(elapsed>=duration){statusBars(f.sides);done()}else requestAnimationFrame(tick)
  }
  tick(prev)
 })
}

async function replay(){
 playing=true
 $('battle-help').hidden=true
 root.querySelector('.battle-help-button').disabled=true
 root.querySelector('.top button').disabled=true
 restoreActionControls()
 const {frames}=g.play
 let beginTime=performance.now()
 for(let i=0;i<frames.length;i++){
 let f=frames[i]
 await animateFrame(f,i)
 }
 root.querySelectorAll('.card.live,.card.near').forEach(card=>card.classList.remove('live','near'))
 root.querySelectorAll('.rail.replaying').forEach(rail=>rail.classList.remove('replaying'))
 g.time+=performance.now()-beginTime
 g.sides=frames.at(-1).sides
 for(let f of frames){
 g.peak=Math.max(g.peak,f.sides[0].combo)
 if(f.hit?.win===0)g.hit=Math.max(g.hit,f.hit.dmg)
 }
 playing=false
 if(g.sides.every(s=>s.hp)){nextTurn(g);save();enter();return}
 let [hp,enemy]=g.sides.map(s=>s.hp),win=enemy===0
 db.stats[g.level][win?0:1]++
 db.peak=Math.max(db.peak,g.peak);db.hit=Math.max(db.hit,g.hit)
 db.records.unshift({date:Date.now(),hp,enemy,win,turn:g.turn,time:g.time,peak:g.peak,hit:g.hit,level:g.level})
 db.records.length=Math.min(db.records.length,rules.history)
 put($('mid'),'<h2 class="'+(win?'good">승리':'bad">패배')+'</h2><small>'+g.turn+'턴 · '+clock(g.time)+'</small>')
 $('controls').classList.remove('is-replay')
 put($('controls'),row(btn('메인 화면','home()')+btn('다시 도전','begin('+g.level+')','primary')))
 root.querySelector('.top button').disabled=false
 g=db.game=null;save()
}
let touchY=0
document.addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY??0},{passive:true})
document.addEventListener('touchmove',e=>{
 const scroll=e.target.closest('.guide-content,.records-screen .scroll')
 const next=e.touches[0]?.clientY??touchY,delta=next-touchY
 touchY=next
 if(!scroll||scroll.scrollHeight<=scroll.clientHeight||delta>0&&scroll.scrollTop<=0||delta<0&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-1){
  if(e.cancelable)e.preventDefault()
 }
},{passive:false})
window.addEventListener('resize',()=>{
 if($('difficulty-description')){descriptionFit=null;showDifficulty()}
})
home()
