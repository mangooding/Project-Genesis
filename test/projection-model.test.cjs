'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/projection-model.js');
const {solid,rotate,slice,shadow,cutPoints} = ProjectionModel;
const counts = shape => [shape.vertices.length,shape.edges.length,shape.faces.length];
const distance = (a,b) => Math.hypot(...a.map((x,i) => x-b[i]));
const near = (x,y) => assert.ok(Math.abs(x-y) < 1e-10, x+' vs '+y);

test('the regular 4D solids have the expected vertices, edges and polygon faces', () => {
  for (const [kind,expected,len] of [
    ['cube',[16,32,24],2],['cross',[8,24,32],Math.sqrt(8)],['cell24',[24,96,96],Math.SQRT2]
  ]) {
    const shape = solid(kind), {vertices,edges,faces} = shape;
    assert.deepEqual(counts(shape),expected);
    assert.equal(new Set(vertices.map(p => p.join())).size,vertices.length);
    for (const [a,b] of edges) near(distance(vertices[a],vertices[b]),len);
    for (const face of faces) {
      assert.equal(face.length,kind === 'cube' ? 4 : 3);
      face.forEach((a,i) => near(distance(vertices[a],vertices[face[(i+1)%face.length]]),len));
    }
  }
});

test('ordered plane rotations preserve 4D distance and reveal formerly identical shadows', () => {
  const a = Object.freeze([1,1,1,1]), b = [1,1,1,-1];
  assert.deepEqual(shadow([a,b]),[[1,1,1],[1,1,1]]);
  const turned = shadow([a,b].map(p => rotate(p,{xw:90})));
  assert.deepEqual(turned,[[-1,1,1],[1,1,1]]);
  assert.deepEqual(rotate([1,2,3,4],{xw:90,yw:90,zw:90,xy:90}),[1,-4,-2,3]);
  const angles = {xw:-33,yw:62,zw:11,xy:143};
  near(distance(rotate(a,angles),rotate(b,angles)),2);
});

test('a tesseract section includes whole coplanar edges without duplicating vertices', () => {
  const {vertices,edges} = solid('cube');
  for (const w of [0,1,-1]) {
    const cut = slice(vertices,edges,w);
    assert.deepEqual(counts(cut),[8,12,6]);
    assert.ok(cut.faces.every(face => face.length === 4));
    assert.deepEqual(cut.vertices,cutPoints(vertices,edges,w));
  }
  assert.deepEqual(counts(slice(vertices,edges,1.1)),[0,0,0]);
  const tangent = vertices.map(p => rotate(p,{xw:45}));
  assert.deepEqual(counts(slice(tangent,edges,Math.SQRT2)),[4,4,1]);
  const edge = tangent.map(p => rotate(p,{yw:Math.asin(1/Math.sqrt(3))*180/Math.PI}));
  assert.deepEqual(counts(slice(edge,edges,Math.sqrt(3))),[2,1,0]);
});

test('axis-aligned slices distinguish the octahedron, cuboctahedron and a single point', () => {
  const a = solid('cross'), b = solid('cell24');
  assert.deepEqual(counts(slice(a.vertices,a.edges,0)),[6,12,8]);
  assert.deepEqual(counts(slice(a.vertices,a.edges,2)),[1,0,0]);
  assert.deepEqual(counts(slice(b.vertices,b.edges,0)),[12,24,14]);
  assert.deepEqual(counts(slice(b.vertices,b.edges,1)),[6,12,8]);
});

test('oblique central sections are closed and every edge borders exactly two faces', () => {
  for (const kind of ['cube','cross','cell24']) {
    const shape = solid(kind);
    const turned = shape.vertices.map(p => rotate(p,{xw:37,yw:-29,zw:11}));
    const {vertices,edges,faces} = slice(turned,shape.edges,0);
    assert.equal(vertices.length-edges.length+faces.length,2);
    for (const [a,b] of edges) {
      assert.equal(faces.filter(face => face.includes(a) && face.includes(b)).length,2);
    }
  }
});
