'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/memory-model.js');
require('../src/imaginary-model.js');
const {simulate,modulate}=MemoryModel;
const light=Object.freeze({side:'A',t:16,kind:'pulse',id:1});
const marks=[{side:'A',t:8,value:1},{side:'B',t:8,value:-1}];
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-11);

test('source memory acts once at emission, even when crossing to the other world and back',()=>{
 const field=simulate({marks}),events=modulate([light],field);
 const {a,b}=ImaginaryModel.simulate({events});
 const gain=1+.96**8;
 near(a[16].re,gain);near(b[20].im,.8*gain);near(a[24].re,-.64*gain);
 assert.equal(light.amplitude,undefined);
 const original=ImaginaryModel.simulate({events:[light]});
 near(original.b[20].im,.8);
 const reverse=ImaginaryModel.simulate({events,mode:'reverse'});
 near(reverse.b[12].im,.8*gain);
});

test('a fully suppressed source changes a contradictory closed loop to a free one',()=>{
 const field=simulate({marks,retention:1});
 const source={...light,side:'B'};
 const args={mode:'loop',phase:0,gain:1};
 const before=ImaginaryModel.simulate({...args,events:[source]});
 const after=ImaginaryModel.simulate({...args,events:modulate([source],field)});
 assert.equal(before.b[16].status,'inconsistent');
 assert.equal(after.b[16].status,'free');
 assert.equal(after.a[20].status,'free');
});

test('a negative memory coefficient flips a complex observation before the first hop',()=>{
 const field=simulate({marks,retention:1,coupling:2});
 const events=modulate([{...light,kind:'look',side:'B'}],field);
 const {a,b}=ImaginaryModel.simulate({events});
 near(b[16].im,-1);near(a[20].re,.8);
});
