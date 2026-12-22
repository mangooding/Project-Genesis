(() => {
  'use strict';
  const count=12,ids=Array.from({length:count},(_,i)=>i);
  const aspects=['memory','ties','will'],criteriaKeys=['particles',...aspects,'continuous'];
  const goals=['light','self','quiet'],modes=['stay','move','copy','erase'];
  const stepValid=k=>Number.isInteger(k)&&k>=0&&k<=count;

  function validate(source){
    if(!Array.isArray(source?.records)||!Array.isArray(source.edges)||!goals.includes(source.goal)){
      throw new RangeError('Expected records, edges and a known goal');
    }
    const beats=new Set(),pairs=new Set();
    for(const item of source.records){
      if(!Array.isArray(item)||item.length!==2||!stepValid(item[0])||beats.has(item[0])||!Number.isFinite(item[1])){
        throw new RangeError('Expected unique beats 0 through 12 with finite readings');
      }
      beats.add(item[0]);
    }
    for(const edge of source.edges){
      if(!Array.isArray(edge)||edge.length!==3)throw new RangeError('Expected [node,node,sign]');
      const [a,b,sign]=edge;
      if(!ids.includes(a)||!ids.includes(b)||a===b||![-1,1].includes(sign)){
        throw new RangeError('Expected distinct nodes 0 through 11 and sign ±1');
      }
      const pair=Math.min(a,b)*count+Math.max(a,b);
      if(pairs.has(pair))throw new RangeError('Duplicate undirected edge');
      pairs.add(pair);
    }
  }

  function simulate({source,k=count,instant=false,policies={}}={}){
    validate(source);
    if(!stepValid(k)||typeof instant!=='boolean')throw new RangeError('Invalid replacement schedule');
    if(!policies||typeof policies!=='object'||Array.isArray(policies)||
       Object.entries(policies).some(([key,mode])=>!aspects.includes(key)||!modes.includes(mode))){
      throw new RangeError('Invalid transfer policy');
    }
    // Only original particles are listed. Fresh replacements keep A's slots occupied.
    const a={particles:ids.slice(k),memory:[],ties:[],will:null,continuous:!instant||k<count};
    const b={particles:ids.slice(0,k),memory:[],ties:[],will:null,continuous:false};
    function distribute(key,due,item){
      const mode=k<due?'stay':(policies[key]??'stay');
      function give(world){
        if(key==='will')world.will=item;
        else world[key].push(item.slice());
      }
      if(mode==='stay'||mode==='copy')give(a);
      if(mode==='move'||mode==='copy')give(b);
    }
    // A remembered zero is still a record. A link waits for both endpoints.
    source.records.forEach((record,i)=>distribute('memory',Math.ceil((i+1)*count/source.records.length),record));
    for(const edge of source.edges)distribute('ties',1+Math.max(edge[0],edge[1]),edge);
    distribute('will',count,source.goal);
    return {a,b};
  }

  function judge(sim,source,criteria){
    validate(source);
    if(!Array.isArray(criteria)||!criteria.length||new Set(criteria).size!==criteria.length||
       criteria.some(key=>!criteriaKeys.includes(key)))throw new RangeError('Expected distinct identity criteria');
    const missing=criteria.filter(key=>key==='memory'&&!source.records.length||key==='ties'&&!source.edges.length);
    function qualifies(world){
      if(!Array.isArray(world?.particles)||!Array.isArray(world.memory)||!Array.isArray(world.ties)||
         typeof world.continuous!=='boolean'||world.will!==null&&!goals.includes(world.will)){
        throw new RangeError('Expected an identity simulation');
      }
      if(missing.length)return false;
      return criteria.every(key=>{
        if(key==='particles')return world.particles.length===count&&ids.every(i=>world.particles.includes(i));
        if(key==='will')return world.will===source.goal;
        if(key==='continuous')return world.continuous;
        const original=key==='memory'?source.records:source.edges;
        // Transfers preserve the input order and the values of every retained item.
        return world[key].length===original.length&&original.every((row,i)=>row.every((x,j)=>world[key][i][j]===x));
      });
    }
    return {a:qualifies(sim?.a),b:qualifies(sim?.b),missing};
  }

  globalThis.IdentityModel={simulate,judge};
})();
