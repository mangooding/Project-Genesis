(function(){
  'use strict';
  const limit=48,capacity=32;
  const defaults=Object.freeze({seed:42,mutation:24,selection:true,reverse:false,flip:24});
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;

  function founders(snapshot=LifeModel.simulate()[30]){
    return snapshot.units.map(({id,sign,energy})=>({
      id,parent:0,root:id,trait:energy>=24?4-sign:4,delta:0
    }));
  }

  // Address each draw by its own generation, slot and purpose. Turning
  // mutation off must not shift the draws used for parent selection.
  function draw(seed,t,slot,channel){
    let n=seed+Math.imul((t*capacity+slot)*3+channel,0x9e3779b9);
    n=Math.imul(n^(n>>>16),0x85ebca6b);
    n=Math.imul(n^(n>>>13),0xc2b2ae35);
    return ((n^(n>>>16))>>>0)/4294967296;
  }

  function frame(t,units,target){
    const counts=Array(9).fill(0),roots=new Set();
    let sum=0,mutations=0;
    for(const u of units){
      counts[u.trait]++;roots.add(u.root);sum+=u.trait;
      if(u.delta)mutations++;
    }
    return {t,units,target,mean:units.length?sum/units.length:null,mutations,counts,roots:roots.size};
  }

  function simulate(initial=founders(),options={}){
    const {seed,mutation,selection,reverse,flip}={...defaults,...options};
    if(!integer(seed,0,4294967295)||!integer(mutation,0,100)||!integer(flip,1,limit+1)||
       typeof selection!=='boolean'||typeof reverse!=='boolean'){
      throw new RangeError('Invalid evolution settings');
    }
    const ids=new Set();
    let id=0;
    const start=initial.map(u=>{
      if(!integer(u.id,1,Number.MAX_SAFE_INTEGER-limit*capacity)||ids.has(u.id)||!integer(u.trait,0,8)){
        throw new RangeError('Expected distinct founders with valid traits');
      }
      ids.add(u.id);id=Math.max(id,u.id);
      return {id:u.id,parent:0,root:u.id,trait:u.trait,delta:0};
    });
    const firstLight=reverse?8:0,history=[frame(0,start,firstLight)];
    for(let t=1;t<=limit;t++){
      const parents=history[t-1].units,units=[];
      // The new light governs the draw that produces generation flip.
      const target=t<flip?firstLight:8-firstLight;
      let total=0;
      const cumulative=parents.map(p=>{
        total+=selection?2**(8-Math.abs(p.trait-target)):1;
        return total;
      });
      for(let j=0;parents.length&&j<capacity;j++){
        const ticket=draw(seed,t,j,0)*total;
        const p=parents[cumulative.findIndex(end=>ticket<end)];
        let trait=p.trait;
        if(draw(seed,t,j,1)*100<mutation){
          // A step beyond either end leaves the inherited trait unchanged.
          trait=Math.max(0,Math.min(8,trait+(draw(seed,t,j,2)<.5?-1:1)));
        }
        units.push({id:++id,parent:p.id,root:p.root,trait,delta:trait-p.trait});
      }
      history.push(frame(t,units,target));
    }
    return history;
  }
  globalThis.EvolutionModel={limit,capacity,defaults,founders,simulate};
})();
