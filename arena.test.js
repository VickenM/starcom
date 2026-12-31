const test=require("node:test");
const assert=require("node:assert/strict");
const Arena=require("./arena.js");
function run(game,frames,...codes){
  const keys=new Set(codes);
  for(let n=0;n<frames;n++)game.step(1/120,keys);
}
test("coasting retains velocity through a turn",()=>{
  const game=new Arena(2),s=game.ships[0];
  run(game,60,"KeyW");
  const {x,vx,vy}=s;
  run(game,120,"KeyD");
  assert.equal(s.vx,vx);assert.equal(s.vy,vy);
  assert.ok(Math.abs(s.x-x-vx)<1e-6);
});
test("zoom follows separation",()=>{
  const game=new Arena(2);
  game.ships[0].x=1200;game.ships[0].y=game.ships[1].y;
  run(game,120);
  assert.ok(game.cam.z>2.4);
  game.ships[0].x=300;game.ships[1].x=1700;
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

