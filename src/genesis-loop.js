(function(){
 'use strict';
 // Clockwise angles in screen coordinates. A site carries a physical outgoing
 // direction and a separate coupling. Neither field identifies a generation.
 const {x,y,pack}=GenesisRelay;
 const dx=[1,0,-1,0],dy=[0,1,0,-1],reach=6;
 const modes=['normal','mute','deafen','bend','dark','drain'];
 const angle=(a,b)=>(b-a+5)%4-1;
 const next=(p,d)=>({x:p.x+dx[d],y:p.y+dy[d]});
 function seed(edges){
  // Trace the actual boundary pulses, rejecting junctions and multiple loops.
  const adj=new Map();
  function connect(a,b){
   if(!adj.has(a))adj.set(a,[]);
   adj.get(a).push(b)
  }
  for(const e of edges){
   const i=e>>1,a=pack(x(i)+(e%2===0?1:0),y(i)+e%2);
   const b=a+(e%2?1:1024);
   connect(a,b);connect(b,a)
  }
  if(adj.size<4||Array.from(adj.values()).some(v=>v.length!==2))return [];
  const start=Math.min(...adj.keys()),path=[];
  let p=start,last;
  do{
   const pair=adj.get(p);
   if(!pair)return [];
   const q=last===undefined?p+1:pair.find(v=>v!==last);
   if(!pair.includes(q))return [];
   const dir=[1,1024,-1,-1024].indexOf(q-p);
   path.push({x:x(p),y:y(p),dir});
   last=p;p=q
  }while(p!==start&&path.length<edges.length);
  if(path.length!==edges.length||p!==start)return [];
  // This initial transduction is an experimental assumption, applied once.
  for(let i=0;i<path.length;i++)path[i].port=angle(path.at(i-1).dir,path[i].dir);
  const k=Math.max(0,path.findIndex(s=>s.port===0));
  return path.slice(k).concat(path.slice(0,k)).map((v,id)=>({...v,id}))
 }
 function geometry(a,b){
  return a.length===b.length&&a.every((v,i)=>v.dir===b[i].dir&&
   v.x-a[0].x===b[i].x-b[0].x&&v.y-a[0].y===b[i].y-b[0].y)
 }
 // A travelling front has no access to the source. It turns relative to its
 // incoming heading, consumes one raw grain and one unit of captured energy.
 function deposit(front,packet,id){
  const dir=(front.dir+packet.turn+4)%4;
  // Coincident / one-tick / two-tick echoes bind different couplings.
  // A lone steering pulse still makes a wire, but it has no active port.
  const port=[0,-1,1][packet.echo]??null;
  const part={x:front.x,y:front.y,dir,id,port};
  return {part,front:{...next(part,dir),dir}}
 }
 function run(initial,{mode='normal',stock=96,period=2,at=2,generations=8,record=true}={}){
  const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
  if(!modes.includes(mode)||!valid(stock,0,4096)||!valid(period,0,8)||
   !valid(at,0,511)||!valid(generations,1,512))throw new RangeError('Invalid loop settings');
  if(!initial.length||new Set(initial.map(v=>v.id)).size!==initial.length||
   initial.some(v=>!valid(v.dir,0,3)||!valid(v.id,0,Number.MAX_SAFE_INTEGER)||
    !Number.isInteger(v.x)||!Number.isInteger(v.y)||![0,1,-1,null].includes(v.port)))
   throw new RangeError('Invalid circuit');
  let ring=initial.map(s=>({...s})),clock=0,charge=0,energy=0,spent=0,lost=0,completed=0;
  const base=Math.max(...ring.map(s=>s.id))+1;
  const pool=Array.from({length:stock},(_,i)=>base+i),cargo=[],frames=[],rows=[];
  let reason='limit';
  for(let g=0;g<generations;g++){
   const old=ring,train=[],active=g>=at;
   const light=mode==='dark'&&active?0:period;
   const row={g,start:frames.length,n:old.length,matter:0,power:0,made:0,discard:0,renewals:0};
   let wave=1,turned=false,front=null;
   function save(phase,index){
    if(!record)return;
    frames.push({g,phase,index,clock,ring,front,packets:phase==='read'?train.slice():train,
     free:pool.length,held:cargo.length,lost,charge,energy,spent,wave})
   }
   function finish(status){
    reason=status;rows.push({...row,end:frames.length-1,free:pool.length,lost,status})
   }
   // One contact impulse. Only live relay ports can refresh it. A corner
   // samples the passing streams for eight ticks, a straight for one tick.
   save('read',-1);
   for(const [i,s] of old.entries()){
    const back=old.at(i-1),p=next(back,back.dir);
    if(p.x!==s.x||p.y!==s.y){finish('open');break}
    let turn=angle(back.dir,s.dir),echo=null;
    if(s.port===0){wave=reach;row.renewals++;echo=0}
    if(!wave){finish('wave');break}
    wave--;
    for(let t=0;t<(turn?8:1);t++){
     clock++;
     if(s.port===-1&&clock%2===0&&pool.length){cargo.push(pool.pop());row.matter++;echo=1}
     if(s.port===1&&light&&clock%light===0){charge++;energy++;row.power++;echo=2}
    }
    // Only an interaction produces an echo. An idle collector leaves
    // nothing to transmit, even when the old port itself was intact.
    if(g===at){
     if((mode==='mute'&&echo===0)||(mode==='deafen'&&echo===1))echo=null;
     if(mode==='bend'&&turn===1&&!turned){turned=true;turn=0}
    }
    train.push(i?{turn,echo}:{turn,echo,heading:back.dir});save('read',i)
   }
   if(reason!=='limit')break;
   // Unbind every old site. No old grain can enter this build. Recovered
   // grains lose their type and return to the common pool for later laps.
   if(mode==='drain'&&active){lost+=old.length;row.discard=old.length}
   else for(const s of old)pool.push(s.id);
   ring=[];clock++;save('flight',-1);
   const heading=train[0].heading;
   front={x:0,y:0,dir:heading};
   const seen=new Set();
   for(const [i,packet] of train.entries()){
    const pos=front.x+','+front.y;
    if(seen.has(pos)){finish('open');break}
    if(!cargo.length||!charge){finish(!cargo.length?'matter':'energy');break}
    seen.add(pos);
    const step=deposit(front,packet,cargo.pop());
    charge--;spent++;clock++;
    if(record)ring=ring.concat(step.part);else ring.push(step.part);
    front=step.front;
    row.made++;save('build',i)
   }
   if(reason!=='limit')break;
   if(front.x||front.y||front.dir!==heading){finish('open');break}
   // Only physical contact starts the next wave. No observer score or
   // ancestral sequence is consulted. Unused charge dissipates as heat.
   pool.push(...cargo);cargo.length=0;spent+=charge;charge=0;
   completed++;save('closed',ring.length-1);
   row.same=geometry(old,ring);row.ports=row.same&&old.every((v,i)=>v.port===ring[i].port);
   finish('closed');reason='limit'
  }
  return {completed,reason,rows,frames}
 }
 globalThis.GenesisLoop={seed,run,deposit,reach}
})();
