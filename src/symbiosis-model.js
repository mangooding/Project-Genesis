(function(){
  'use strict';
  const limit=60,duration=4,capacity=8,ringCapacity=16,need=4;
  const defaults=Object.freeze({a:70,b:70,cut:limit,eclipse:0,ring:true});
  const colors=['gold','blue'],empty=()=>({gold:0,blue:0});
  const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  // Integer percentages of whole light units give a resolution of one cent.
  const round=n=>Math.round(n*100)/100;

  function pair(snapshot=EvolutionModel.simulate()[30]){
    const sorted=snapshot.units.slice().sort((x,y)=>x.trait-y.trait||x.id-y.id);
    if(sorted.length<2)return [];
    return [sorted[0],sorted[sorted.length-1]].map(({id,root,trait})=>({id,root,trait}));
  }
  function frame(t,units,ring,dark,connected){
    return {t,units,ring,dark,connected,alive:units.filter(u=>u.alive).length,
      income:empty(),spent:empty(),waste:empty(),deposit:empty(),withdraw:empty()};
  }
  function release(f){
    for(const c of colors){
      f.waste[c]=round(f.waste[c]+f.ring[c]);
      f.ring[c]=0;
    }
  }
  function simulate(initial=pair(),options={}){
    const {a,b,cut,eclipse,ring}={...defaults,...options};
    if(!valid(a,100)||!valid(b,100)||!valid(cut,limit)||!valid(eclipse,limit)||typeof ring!=='boolean'){
      throw new RangeError('Invalid exchange, cutoff, eclipse or ring setting');
    }
    if(!Array.isArray(initial)||![0,2].includes(initial.length)||
       initial.some(u=>!valid(u.trait,8)||!Number.isSafeInteger(u.id)||u.id<1)||
       new Set(initial.map(u=>u.id)).size!==initial.length){
      throw new RangeError('Expected two distinct spirits or an empty pair');
    }
    const members=initial.map(({id,root,trait})=>({
      id,root,trait,alive:true,gold:capacity,blue:capacity,sent:0
    }));
    const history=[frame(0,members,empty(),false,members.length===2)];
    for(let t=1;t<=limit;t++){
      const last=history[t-1],units=last.units.map(u=>({...u,sent:0}));
      const dark=eclipse>0&&t>=eclipse&&t<eclipse+duration;
      const f=frame(t,units,{...last.ring},dark,last.alive===2&&t<=cut);
      if(!f.connected)release(f);
      // Transfers are simultaneous. A sends gold and B sends blue. Neither
      // can re-export a receipt or draw its own reserves to meet a promise.
      if(!dark){
        units.forEach((u,i)=>{
          if(!u.alive)return;
          const light={gold:9-u.trait,blue:1+u.trait};
          for(const c of colors){
            f.income[c]+=light[c];u[c]=round(u[c]+light[c]);
          }
          if(f.connected)u.sent=Math.max(0,light[colors[i]]-need)*(i?b:a)/100;
        });
        units.forEach((u,i)=>{
          const c=colors[i],other=units[1-i];
          u[c]=round(u[c]-u.sent);other[c]=round(other[c]+u.sent);
        });
      }
      // The common reserve can rescue a pair only as a whole. Pay all
      // deficits together or leave both members to their private stores.
      if(f.connected&&ring){
        const missing=units.map(u=>({gold:round(Math.max(0,need-u.gold)),blue:round(Math.max(0,need-u.blue))}));
        const total=c=>round(missing[0][c]+missing[1][c]);
        if(colors.every(c=>total(c)<=f.ring[c]))for(const c of colors){
          f.withdraw[c]=total(c);f.ring[c]=round(f.ring[c]-total(c));
          units.forEach((u,i)=>{u[c]=round(u[c]+missing[i][c])});
        }
      }
      for(const u of units){
        if(!u.alive)continue;
        u.alive=colors.every(c=>u[c]>=need);
        if(!u.alive)f.alive--;
        for(const c of colors){
          if(u.alive){u[c]=round(u[c]-need);f.spent[c]+=need}
          else{f.waste[c]=round(f.waste[c]+u[c]);u[c]=0}
        }
      }
      if(f.alive<2){f.connected=false;release(f)}
      for(const c of colors){
        const excess=round(units.reduce((sum,u)=>sum+Math.max(0,u[c]-capacity),0));
        if(f.connected&&ring&&units.every(u=>u.sent>0&&u[c]>=capacity)){
          f.deposit[c]=round(Math.min(excess,ringCapacity-f.ring[c]));
          f.ring[c]=round(f.ring[c]+f.deposit[c]);
        }
        for(const u of units)u[c]=Math.min(capacity,u[c]);
        f.waste[c]=round(f.waste[c]+excess-f.deposit[c]);
      }
      history.push(f);
    }
    return history;
  }
  globalThis.SymbiosisModel={limit,duration,capacity,ringCapacity,need,defaults,pair,simulate};
})();
