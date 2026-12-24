const levels=['EASY','NORMAL','HARD'], maxHP=[2000,9999,9999], allyHP=[2000,1000,1000]
const rules={crit:.03,stunBreakCrit:.80,critMultiplier:2,bonus:1.5,reflect:1.2,hardBonus:1.2,hardReflect:1,hardHeal:200,hardMaxFrames:12,empty:1000,cast:2350,cardMotion:1300,hitShake:840,attackShake:600,history:100}
const names={f:'불',e:'전기',w:'물',d:'무',r:'반사',x:'대기',u:'?'}
const partyNames=['용사','라이트','카오스','볼트','닉시']
const pick=a=>a[Math.floor(Math.random()*a.length)]
const copy=x=>JSON.parse(JSON.stringify(x))

// A saved battle retains the maximum HP with which it started.
const hpMaximum=(g,k)=>g.hpMax?.[k]??(k?[1000,5000,9999][g.level]:1000)
