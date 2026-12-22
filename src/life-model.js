(function(){
  'use strict';
  const width=160,height=90,limit=180,capacity=26;
  const defaults=Object.freeze({supply:48,repair:true,cut:limit,hit:0});
  const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;

  // Keep clear of the playback controls. Search from the nearest ring
  // outward, so descendants usually form small groups around their parent.
  function place(x,y,others,phase,distances){
    for(const radius of distances)for(let k=0;k<24;k++){
      const angle=phase+k*Math.PI/12;
      const px=x+radius*Math.cos(angle),py=y+radius*Math.sin(angle);
      if(px<10||px>width-10||py<19||py>height-19)continue;
      if(others.every(u=>(px-u.x)**2+(py-u.y)**2>=17**2))return {x:px,y:py};
    }
  }

  function newborn(id,point,sign,parent){
    return {id,parent:parent?.id??0,gen:(parent?.gen??0)+1,...point,sign,age:0,energy:14,shell:100};
  }

  function founders(snapshot){
    if(snapshot===undefined){
      // Reference pair from the default wave at beat 54 of dimension 14.
      snapshot={width:144,height:80,active:980,cores:[{x:36.5,y:39.5,sign:1},{x:106.5,y:39.5,sign:-1}]};
    }
    const units=[];
    if(!(snapshot?.active>0)||!Array.isArray(snapshot.cores)||
       !(snapshot.width>0&&snapshot.height>0))return units;
    for(const {x,y,sign} of snapshot.cores){
      if(!(x>=0&&x<snapshot.width&&y>=0&&y<snapshot.height)||(sign!==1&&sign!==-1))continue;
      const cx=Math.max(10,Math.min(width-10,width*(x+.5)/snapshot.width));
      const cy=Math.max(19,Math.min(height-19,height*(y+.5)/snapshot.height));
      const pos=place(cx,cy,units,0,[0,19,26,38,52,68]);
      if(pos)units.push(newborn(units.length+1,pos,sign));
      if(units.length===8)break;
    }
    return units;
  }

  function frame(t,units){
    return {t,units,born:0,lost:0,energy:units.reduce((sum,u)=>sum+u.energy,0),
      income:0,upkeep:0,healing:0,division:0,waste:0};
  }

  function simulate(initial=founders(),options={}){
    const {supply,repair,cut,hit}={...defaults,...options};
    if(!whole(supply,96)||typeof repair!=='boolean'||!whole(cut,limit)||!whole(hit,limit)){
      throw new RangeError('Invalid light, repair or intervention setting');
    }
    const history=[frame(0,initial.map(u=>({...u})))];
    let id=Math.max(0,...initial.map(u=>u.id));
    for(let t=1;t<=limit;t++){
      const prev=history[t-1].units,n=prev.length;
      const f=frame(t,[]),alive=f.units;
      f.income=t<=cut?Math.min(supply,6*n):0;
      for(let i=0;i<n;i++){
        const u={...prev[i]};
        // Share whole light units; rotate the first receiver of leftovers.
        u.energy+=Math.floor(f.income/n)+((i+t)%n<f.income%n?1:0);
        u.age++;
        u.shell-=2+(hit===t?68:0);
        const cost=Math.min(u.energy,3+Math.floor(u.age/40));
        u.energy-=cost;f.upkeep+=cost;
        if(repair&&u.shell>0){
          const heal=Math.min(u.energy,4,(100-u.shell)/2);
          u.shell+=2*heal;u.energy-=heal;f.healing+=heal;
        }
        if(u.energy<=0||u.shell<=0){f.waste+=u.energy;f.lost++}
        else alive.push(u);
      }
      // Only survivors from the previous beat can divide. A child inherits
      // 14 stored units; the additional four are spent, not transferred.
      const survivors=alive.length;
      for(let i=0;i<survivors;i++){
        const u=alive[i];
        if(u.energy>=36&&u.shell>=80&&alive.length<capacity){
          // A deterministic growth direction breaks radial symmetry.
          const phase=u.id*4.1+u.age*1.2*u.sign;
          const pos=place(u.x,u.y,alive,phase,[19,23,28,35,44]);
          if(pos){
            alive.push(newborn(++id,pos,u.sign,u));
            u.energy-=18;f.born++;f.division+=4;
          }
        }
        if(u.energy>36){f.waste+=u.energy-36;u.energy=36}
      }
      f.energy=alive.reduce((sum,u)=>sum+u.energy,0);
      history.push(f);
    }
    return history;
  }
  globalThis.LifeModel={width,height,limit,defaults,founders,simulate};
})();
