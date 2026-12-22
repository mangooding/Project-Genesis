(() => {
  'use strict';
  const width=144,height=80,size=width*height;
  const defaults=Object.freeze({threshold:3,recovery:11,connected:true});

  function seed(kind='pair'){
    const cells=new Uint8Array(size);
    function disk(cx,cy,r,age){
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
        if(x*x+y*y<=r*r)cells[(cy+y)*width+cx+x]=age;
      }
    }
    if(kind==='pair'){
      // A finite straight front with a refractory strip behind it.
      for(let y=32;y<41;y++)cells.fill(y<35?1:2,y*width+36,y*width+108);
    }else if(kind==='dot'){
      disk(width/2,height/2,4,1);
    }else if(kind==='scatter'){
      // The same five pulses and five cooling spots for every comparison.
      let state=171;
      const center=n=>{
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        return 7+Math.floor(state/4294967296*(n-14));
      };
      for(let i=0;i<10;i++)disk(center(width),center(height),7,i<5?1:2);
    }else if(kind!=='empty'){
      throw new RangeError('Unknown excitation seed');
    }
    return cells;
  }

  // Cache only the geometry. Each site has up to 20 contacts within sqrt(5)
  // lattice units. Sites at the edge have fewer contacts, without wraparound.
  let contacts;
  function neighborhood(){
    if(contacts)return contacts;
    const starts=new Uint32Array(size+1),indices=new Uint16Array(size*20);
    let cursor=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        if(!(dx||dy)||dx*dx+dy*dy>5)continue;
        if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
        indices[cursor++]=(y+dy)*width+x+dx;
      }
      starts[y*width+x+1]=cursor;
    }
    contacts={starts,indices};
    return contacts;
  }
  function neighbors(cells,x,y){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=width||y<0||y>=height){
      throw new RangeError('Expected a grid location');
    }
    const {starts,indices}=neighborhood(),i=y*width+x;
    let count=0;
    for(let k=starts[i];k<starts[i+1];k++)if(cells[indices[k]]===1)count++;
    return count;
  }

  function step(cells,{threshold=defaults.threshold,recovery=defaults.recovery,connected=true}={}){
    if(!Number.isInteger(threshold)||threshold<1||threshold>20||
       !Number.isInteger(recovery)||recovery<2||recovery>255){
      throw new RangeError('Invalid excitation rule');
    }
    const next=new Uint8Array(size),counts=new Uint8Array(size);
    const {starts,indices}=neighborhood();
    for(let i=0;i<size;i++){
      const age=cells[i];
      if(age>0&&age<recovery)next[i]=age+1;
      if(connected&&age===1){
        for(let k=starts[i];k<starts[i+1];k++)counts[indices[k]]++;
      }
    }
    // A cooling site must spend at least one beat at rest before it can fire.
    for(let i=0;i<size;i++)if(cells[i]===0&&counts[i]>=threshold)next[i]=1;
    return next;
  }

  function stats(cells,{recovery=defaults.recovery}={}){
    let active=0,cooling=0;
    const cores=[],half=(recovery+1)/2;
    // Follow the phases clockwise around each elementary square. The raw
    // differences telescope to zero, so only full turns from unwrapping
    // count. Keep the raw sign for ties exactly half a turn apart.
    const turn=(a,b)=>a-b>half?1:b-a>half?-1:0;
    for(let i=0;i<size;i++){
      if(cells[i]===1)active++;
      else if(cells[i]>1)cooling++;
      if(i>=size-width||i%width===width-1)continue;
      const a=Math.min(cells[i],recovery),b=Math.min(cells[i+1],recovery);
      const c=Math.min(cells[i+width+1],recovery),d=Math.min(cells[i+width],recovery);
      const sign=turn(a,b)+turn(b,c)+turn(c,d)+turn(d,a);
      if(sign)cores.push({x:i%width+.5,y:Math.floor(i/width)+.5,sign});
    }
    return {active,cooling,cores};
  }
  globalThis.EmergenceModel={width,height,defaults,seed,step,stats,neighbors};
})();
