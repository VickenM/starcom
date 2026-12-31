const test=require("node:test");
const assert=require("node:assert/strict");
const Arena=require("./arena.js");
function run(game,frames,...codes){
  const keys=new Set(codes);
  for(let n=0;n<frames;n++)game.step(1/120,keys);
}
test("coasting outside the gravity well retains velocity through a turn",()=>{
  const game=new Arena(2),s=game.ships[0];
  s.x=340;
  run(game,60,"KeyW");
  const {x,vx,vy}=s;
  run(game,120,"KeyD");
  assert.equal(s.vx,vx);assert.equal(s.vy,vy);
  assert.ok(Math.abs(s.x-x-vx)<1e-6);
});
test("larger arena keeps the starting view and centers the planet",()=>{
  const game=new Arena(2);
  assert.deepEqual([game.w,game.h],[3000,1500]);
  assert.equal(game.w/game.cam.z,1250);
  game.resize(1.5);
  assert.deepEqual([game.w,game.h],[3000,2000]);
  assert.deepEqual([game.planet.x,game.planet.y],[1500,1000]);
});
test("zoom follows separation",()=>{
  const game=new Arena(2);
  game.ships[0].x=game.ships[1].x+112;
  run(game,120);
  assert.ok(game.w/game.cam.z<830);
  game.ships[0].x=300;game.ships[1].x=game.w-300;
  run(game,120);
  assert.ok(game.cam.z<1.01);
});
for(const [axis,v] of [["x","vx"],["y","vy"]])for(const sign of [-1,1]){
  test("wrap "+axis+" "+sign,()=>{
    const game=new Arena(2),s=game.ships[0];
    s[v]=405;
    s[v]*=sign;
    const size=axis==="x"?game.w:game.h;
    s[axis]=sign===1?size-300:300;
    run(game,89);
    assert.ok(Math.abs(s[axis]-(sign===1?0:size))<1);
    assert.ok(game.cam.z<1.001);
    assert.equal(s[v],sign*405);
  });
}
test("simultaneous hits draw the round",()=>{
  const game=new Arena(2);
  run(game,320,"Space","Enter");
  assert.deepEqual(game.ships.map(s=>s.hp),[0,0]);
  assert.deepEqual(game.score,[0,0]);
});
test("each player can win a five-round match",()=>{
  for(const i of [0,1]){
    const game=new Arena(2);
    run(game,3000,i?"Enter":"Space");
    assert.equal(game.score[i],5);
    assert.ok(game.finished);
  }
});

test("fast flyby accelerates and bends the flight path without damage",()=>{
  const game=new Arena(2),s=game.ships[0];
  s.vx=350;
  let peakSpeed=0;
  for(let frame=0;frame<240;frame++){
    run(game,1);
    peakSpeed=Math.max(peakSpeed,Math.hypot(s.vx,s.vy));
  }
  assert.ok(peakSpeed>470);
  assert.ok(Math.hypot(s.x-game.planet.x,s.y-game.planet.y)>game.planet.range);
  assert.ok(Math.atan2(-s.vy,s.vx)>75*Math.PI/180);
  assert.equal(s.hp,10);
});
test("both ships bounce, losing three health per impact",()=>{
  const game=new Arena(2);
  game.ships.forEach((s,i)=>{
    const sign=i?1:-1;
    s.x=game.planet.x+98*sign;s.y=game.planet.y;s.vx=-200*sign;
  });
  run(game,1);
  assert.ok(game.ships[0].vx<0 && game.ships[1].vx>0);
  assert.deepEqual(game.ships.map(s=>s.hp),[7,7]);
});
test("slow ship near the surface cannot thrust directly out of the well",()=>{
  const game=new Arena(2),s=game.ships[0];
  s.x=game.planet.x+104;s.y=game.planet.y;s.a=0;
  run(game,60,"KeyW");
  assert.ok(s.x<game.planet.x+110);
  assert.equal(s.hp,7);
  run(game,100,"KeyW");
  assert.ok(s.hp<7);
});
test("planet intercepts lasers",()=>{
  const game=new Arena(2);
  game.bullets.push({x:game.planet.x-100,y:game.planet.y,vx:790,vy:0,life:1,i:0});
  run(game,8);
  assert.equal(game.bullets.length,0);
});
