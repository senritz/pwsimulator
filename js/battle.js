function shuffle(a){
 for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
// Weighted legal sequences are equivalent to rolling the weighted die
// for each spell, then rejecting patterns that violate the difficulty rules.
function weightedElements(level,count,neutralAllowed){
 const weights={w:3,f:3,e:2,d:1}
 const pool=neutralAllowed?['w','f','e','d']:['w','f','e']
 const choices=[]
 let total=0
 function visit(seq,weight){
  if(seq.length===count){
   const ordinary=new Set(seq.filter(e=>e!=='d')),neutral=seq.includes('d')
   if(level<2&&ordinary.size<2||neutral&&ordinary.size>2)return
   total+=weight;choices.push({seq,upto:total});return
  }
  for(const e of pool){
   if(e==='d'&&(seq.includes('d')||level===1&&seq.length!==0&&seq.length!==count-1))continue
   if(level<2&&seq.length>=level+1&&seq.slice(-(level+1)).every(x=>x===e))continue
   visit([...seq,e],weight*weights[e])
  }
 }
 visit([],1)
 const roll=Math.random()*total
 return choices.find(c=>roll<c.upto)?.seq||choices.at(-1).seq
}
function nextTurn(g){
 const previous=g.enemy||[]
 g.turn++
 let combos=['fe','fw','ew'].filter(x=>g.last!==x||g.pair!==x)
 g.last=g.pair
 g.pair=pick(combos)
 const count=4+g.level
 // NORMAL's previous all-great turn forces at least one small spell.
 const normalSmall=g.level===1&&previous.some(a=>power(a)>0)&&!previous.some(a=>power(a)===1)
 const neutralAllowed=g.level>0&&!(g.level===2&&previous.some(a=>a.toLowerCase().includes('d')))
 const elements=weightedElements(g.level,count,neutralAllowed)
 // Waits and neutral magic cannot share the same turn.
 const block=g.level===2&&!elements.includes('d')?pick(['','','','x','xx']):''
 const bigLimit=Math.min(count-(g.level===2?2:normalSmall?1:0),g.level===2?rules.hardMaxFrames-count-block.length:count)
 const big=2+Math.floor(Math.random()*(bigLimit-1))
 const bigSlots=new Set(shuffle(elements.map((_,i)=>i)).slice(0,big))
 const spells=elements.map((e,i)=>bigSlots.has(i)?'c'+e+e.toUpperCase():e)
 if(block)spells.splice(Math.floor(Math.random()*(spells.length+1)),0,block)
 g.enemy=spells.join('').match(/c.|./g)
 delete g.hardSixStreak
 delete g.hardFiveRemaining
 g.play=null
 return g
}
function newGame(level){
 let hpMax=[allyHP[level],maxHP[level]],sides=hpMax.map((hp,i)=>({hp,max:i?level+4:5,m:i?level+4:5,combo:0}))
 return nextTurn({level,turn:0,sides,hpMax,time:0,peak:0,hit:0})
}
const power=a=>a.length===2||a==='x'||a==='r'?0:a.toUpperCase()===a?2:1
const beats=(a,b)=>({f:'e',e:'w',w:'f'})[a]===b
function resolveTurn(g,plan){
 let sides=copy(g.sides),frames=[],broken=[false,false]
 for(let i=0;i<plan.length;i++){
  let raw=[plan[i],g.enemy[i]], stun=sides.map(s=>!s.m)
  let act=raw.map((a,k)=>stun[k]?'x':broken[k]?a.toLowerCase():a)
  let p=act.map(power),e=act.map(a=>a.toLowerCase())
  let reflect=act[0]==='r'&&p[1]>0
  let win=reflect||p[0]>p[1]?0:p[1]>p[0]?1:p[0]&&beats(e[0],e[1])?0:p[1]&&beats(e[1],e[0])?1:-1
  let hit=null
  broken=raw.map((a,k)=>a.length===2&&(stun[k]||win===1-k))
  if(win>=0){
   let lose=1-win,att=sides[win],def=sides[lose],rank=p[reflect?1:win]
   // Hidden bonus: a boss chant stopped specifically by stun becomes a small
   // spell next frame. Only an opposing, element-favoured great spell qualifies.
   const stunBreak=win===0&&i>0&&frames[i-1].stun[1]&&g.enemy[i-1].length===2&&power(raw[1])===2&&p[1]===1&&p[0]===2&&beats(e[0],e[1])
   let crit=!win&&!reflect&&(stun[1]||Math.random()<(stunBreak?rules.stunBreakCrit:rules.crit))
   let base=rank*(100+Math.floor(Math.random()*60))
   let tag=reflect?(g.level===2?'':'반사 보너스'):stun[lose]?'스턴 보너스':p[lose]&&beats(e[win],e[lose])?'상성 유리':''
   let mult=reflect?(g.level===2?rules.hardReflect:rules.reflect):tag?(g.level===2?rules.hardBonus:rules.bonus):1
   att.combo++
   // Base and ordinary bonuses are rounded first, then the critical multiplier is applied once.
   const preCrit=Math.round(base*(9+att.combo)*mult/10+1e-8)
   const critMultiplier=crit?rules.critMultiplier:1
   const dmg=preCrit*critMultiplier
   def.hp=Math.max(0,def.hp-dmg)
   def.combo=0
   def.m=Math.max(0,def.m-rank)
   hit={win,crit,base,tag,mult,dmg,preCrit,critMultiplier,combo:att.combo}
  }
  // The attack that empties the boss's stun markers awards recovery,
  // including +0 at full HP. Never award a second recovery on the stunned frame.
  const healTriggered=g.level===2&&win===0&&!stun[1]&&sides[1].m===0&&sides.every(s=>s.hp>0)
  let heal=0
  if(healTriggered){
   heal=Math.max(0,Math.min(rules.hardHeal,hpMaximum(g,0)-sides[0].hp))
   sides[0].hp+=heal
  }
  sides.forEach((s,k)=>{if(stun[k])s.m=s.max})
  frames.push({sides:copy(sides),hit,act,stun,broken,heal,healTriggered,cast:p.some(Boolean)})
  if(sides.some(s=>!s.hp))break
 }
 return {plan,frames}
}
