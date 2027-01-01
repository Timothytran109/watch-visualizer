import test from 'node:test'
import assert from 'node:assert/strict'
import * as layout from '../src/watch/movementLayout.ts'
import { sizes } from '../src/config.ts'
import { dimensions } from '../src/watch/shared.ts'

const { balance, bridges, wheels, plateRadius } = layout
const axis = layout.mirrored(balance)
const bevel = .07
const gap = (x:number,y:number,r:number) => Math.hypot(x-axis.x,y-axis.y)-r-balance.rim
const tip = (wheel:{r:number}) => wheel.r+layout.toothHeight

/** Sample the arcs and the straight joins as one closed polygon. */
function polygon(arcs:layout.Arc[]) {
  const corners = arcs.flatMap(([x,y,r,a,b])=>Array.from({length:61},(_,i)=>{
    const angle = (a+(b-a)*i/60)*Math.PI/180
    return [x+r*Math.cos(angle),y+r*Math.sin(angle)]
  }))
  return corners.flatMap(([x,y],i)=>{
    const [u,v] = corners[(i+1)%corners.length]
    return Array.from({length:40},(_,j)=>[x+(u-x)*j/40,y+(v-y)*j/40])
  })
}
function inside(points:number[][],x:number,y:number) {
  let hit = false
  points.forEach(([ax,ay],i)=>{
    const [bx,by] = points[(i+1)%points.length]
    if(ay>y!==by>y && x<ax+(y-ay)*(bx-ax)/(by-ay)) hit = !hit
  })
  return hit
}
const nearest = (points:number[][],x:number,y:number) => Math.min(...points.map(p=>Math.hypot(p[0]-x,p[1]-y)))

test('both sides place one balance on the drawing axis',()=>{
  assert.deepEqual([balance.x,balance.y],[-6.827,-.558])
  assert.deepEqual(axis,{x:6.827,y:-.558})
  // The rear group turns 180 degrees about Y, so x changes sign and y stays.
  assert.deepEqual(layout.mirrored(axis),{x:balance.x,y:balance.y})
})
test('the balance turns one way in watch coordinates',()=>{
  for(let t=0;t<2;t+=.037) {
    const a = layout.balanceAngle(t), b = layout.rearBalanceAngle(t)
    const front = [Math.cos(a),Math.sin(a)]
    // The same mark rests at -X seen from behind, then turns in the rear frame.
    const rear = layout.mirrored({x:-Math.cos(b),y:-Math.sin(b)})
    assert.ok(Math.abs(front[0]-rear.x)<1e-9 && Math.abs(front[1]-rear.y)<1e-9)
  }
  assert.ok(layout.balanceAngle(.05)*layout.rearBalanceAngle(.05)<0)
})
test('wheels, screws, jewels and bridges clear the balance rim',()=>{
  for(const w of wheels) assert.ok(gap(w.x,w.y,tip(w))>.1)
  for(const b of bridges) {
    for(const [x,y] of b.screws) assert.ok(gap(x,y,layout.screwSeat)>.1)
    for(const [x,y] of b.jewels) if(b!==layout.balanceCock) assert.ok(gap(x,y,layout.jewelRadius)>.1)
  }
  // The cock crosses above the rim. Its foot and the other bridges share the rim's level.
  for(const arcs of [layout.upperBridge.outline,layout.lowerBridge.outline,layout.cockFoot]) {
    const points = polygon(arcs)
    assert.ok(nearest(points,axis.x,axis.y)-bevel-balance.rim>.1)
    assert.ok(!inside(points,axis.x,axis.y))
    for(const w of wheels) {
      assert.ok(nearest(points,w.x,w.y)-bevel-tip(w)>.1)
      assert.ok(!inside(points,w.x,w.y))
    }
  }
  assert.deepEqual(layout.balanceCock.jewels,[[axis.x,axis.y]])
})
test('neighboring wheels mesh without deep overlap',()=>{
  wheels.forEach((a,i)=>wheels.slice(i+1).forEach((b,j)=>{
    const overlap = tip(a)+tip(b)-Math.hypot(a.x-b.x,a.y-b.y)
    if(j===0) assert.ok(overlap>.02 && overlap<=layout.toothHeight,`overlap ${overlap}`)
    else assert.ok(overlap<0)
  }))
})
test('hardware sits on its bridge',()=>{
  for(const b of bridges) {
    const points = polygon(b.outline)
    for(const [seats,r] of [[b.screws,layout.screwSeat],[b.jewels,layout.jewelRadius]] as const)
      for(const [x,y] of seats) assert.ok(inside(points,x,y) && nearest(points,x,y)>r,`${x}, ${y}`)
  }
  const cock = polygon(layout.balanceCock.outline)
  for(const [x,y] of polygon(layout.cockFoot)) assert.ok(inside(cock,x,y))
})
test('the movement keeps its size inside every case',()=>{
  assert.equal(plateRadius*2,27.4)
  for(const w of wheels) assert.ok(Math.hypot(w.x,w.y)+tip(w)<plateRadius)
  assert.ok(Math.hypot(axis.x,axis.y)+balance.rim<plateRadius)
  for(const b of bridges) {
    for(const [x,y] of polygon(b.outline)) assert.ok(Math.hypot(x,y)+bevel<plateRadius)
    for(const [x,y] of b.screws) assert.ok(Math.hypot(x,y)+layout.screwSeat<plateRadius)
    for(const [x,y] of b.jewels) assert.ok(Math.hypot(x,y)+layout.jewelRadius<plateRadius)
  }
  for(const size of sizes) assert.ok(dimensions({size} as Parameters<typeof dimensions>[0]).dialR-.11>plateRadius+.17)
})
