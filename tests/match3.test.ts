import assert from 'node:assert/strict'
import test from 'node:test'
import { seededRandom } from '../src/daily.ts'
import { createMatch3, findMatches, legalSwaps, playSwap, resolveSwap, shuffle, starsFor, type Cell, type Material } from '../src/minigames/match3.ts'
import { materials } from '../src/minigames/materials.ts'
import type { Companion } from '../src/minigames/companion.ts'

const day = '2026-12-09'
function boardGame(companion: Companion | null = null) {
  const game = createMatch3(0, day, companion)
  game.board = Array.from({length:64}, (_, i): Cell => ({
    material: ((i % 8 + 2 * Math.floor(i / 8)) % 6) as Material, special:null, terrain:'plain',
  }))
  return game
}
const at = (x: number, y: number) => y * 8 + x
function lineSwap(n: number) {
  const game = boardGame()
  for (let x = 1; x <= n; x++) game.board[at(x,3)].material = 5
  game.board[at(n + 1,3)].material = 3
  game.board[at(3,3)].material = 1
  game.board[at(3,2)].material = 5
  return game
}

test('每日同盘与固定十二关都有解，初始无自消，非法移动不扣步', () => {
  const today = createMatch3(0,day)
  assert.deepEqual(today.board,createMatch3(0,day).board)
  assert.notDeepEqual(today.board,createMatch3(0,'2026-12-10').board)
  for (let stage = 0; stage <= 12; stage++) {
    const game = createMatch3(stage, day)
    const board = structuredClone(game.board)
    assert.equal(game.moves,20); assert.equal(board.length,64)
    if (stage) assert.deepEqual(board,createMatch3(stage,'2027-01-01').board)
    assert.equal(findMatches(board).length,0); assert.ok(legalSwaps(board).length)
    const invalid = playSwap(game,7,8)
    assert.equal(invalid.valid,false); assert.deepEqual(game.board,board); assert.equal(game.moves,20)
  }
})

test('直线四连留重锤、五连留天火，交叉留惊雷，消后补齐且输入保持完整', () => {
  for (const [length, expected] of [[4,'row'],[5,'fire']] as const) {
    const game = lineSwap(length), before = structuredClone(game)
    const result = resolveSwap(game,at(3,2),at(3,3))
    assert.equal(result.valid,true)
    assert.ok(result.frames[0].after.some(c => c.special === expected))
    assert.ok(result.frames[0].falls.some(distance => distance > 0))
    assert.equal(result.game.moves,19); assert.equal(result.game.board.length,64)
    assert.equal(findMatches(result.game.board).length,0)
    assert.deepEqual(result,resolveSwap(game,at(3,2),at(3,3))); assert.deepEqual(game,before)
    if (length === 4) {
      game.board = game.board.map((_,i)=>game.board[at(Math.floor(i/8),i%8)])
      assert.ok(playSwap(game,at(2,3),at(3,3)).frames[0].after.some(c => c.special === 'column'))
    }
  }
  const g = boardGame()
  for (const [x,y] of [[2,3],[4,3],[3,4],[3,5],[3,2]]) g.board[at(x,y)].material=5
  assert.ok(playSwap(g,at(3,2),at(3,3)).frames[0].after.some(c=>c.special==='cross'))
})

test('天火选材并引爆命中的特殊块；重锤惊雷合击能贯穿三行三列', () => {
  const g = boardGame()
  g.board[0].special='fire'; g.board[at(3,3)].material=g.board[1].material
  g.board[at(3,3)].special='row'
  const wave=playSwap(g,0,1).frames[0]
  for(let x=0;x<8;x++) assert.ok(wave.cleared.includes(at(x,3)))
  wave.board.forEach((c,i)=>{if(c.material===wave.board[0].material) assert.ok(wave.cleared.includes(i))})
  const other=boardGame(), a=at(3,2), b=at(3,3)
  other.board[a].special='row';other.board[b].special='cross'
  const frame=playSwap(other,a,b).frames[0]
  assert.equal(frame.cleared.length,39)
  for (const i of [at(7,2),at(0,4),at(2,7),at(4,0)]) assert.ok(frame.cleared.includes(i))
})

test('冻铁先破冰、相邻锈格解锁、铁砧位置恒定，无解后重排继续', () => {
  const game = boardGame()
  game.board[0].special='fire'; game.board[1].material=5
  game.board[61].material=5; game.board[61].terrain='ice'
  game.board[62].terrain='rust'; game.board[62].material=1
  game.board[63].material=5
  game.board[15].terrain='anvil'
  assert.equal(playSwap(game,61,62).valid,false)
  const frame=playSwap(game,0,1).frames[0]
  assert.deepEqual(frame.after[61],{terrain:'plain',special:null,material:5})
  assert.equal(frame.after[62].terrain,'plain')
  assert.deepEqual(frame.after[15],frame.board[15])
  const crowded=createMatch3(12,day), random=seededRandom('shuf-test/0')
  let shuffled=false
  while(crowded.moves) {
    const choices=legalSwaps(crowded.board)
    const move=choices[Math.floor(random()*choices.length)]
    const step=playSwap(crowded,...move)
    if(step.shuffled) { shuffled=true; assert.ok(legalSwaps(crowded.board).length); break }
  }
  assert.ok(shuffled)
})

test('六大剑格被动采用历史档位，基础盘可不带剑入局', () => {
  const comp = (trait: Companion['trait'], tier: Companion['tier'] = 2): Companion => ({id:'qinghe',trait,tier})
  assert.equal(createMatch3(0,day,comp('中正',1)).moves,23)
  assert.equal(createMatch3(0,day,comp('厚脊')).board.filter(c=>c.special==='row').length,2)
  const hidden=boardGame(comp('藏锋')); hidden.moves=4; hidden.board[0].special='fire'
  playSwap(hidden,0,1)
  assert.ok(hidden.board.filter(c=>c.special==='fire').length >= 2)
  const ordinary=createMatch3(0,'2026-01-02')
  const regular=resolveSwap(ordinary,18,19)
  const chain=resolveSwap({...ordinary,companion:comp('连绵')},18,19)
  assert.equal(regular.frames.length,2)
  assert.ok(chain.game.heat>regular.game.heat)
  const duo=resolveSwap({...ordinary,companion:comp('合璧')},18,19)
  assert.equal(duo.game.board.filter(c=>c.special==='cross').length,1)
  assert.equal(regular.game.board.filter(c=>c.special==='cross').length,0)
  // A double skyfire redraws every square, providing identical draws for the comparison.
  const furnace = boardGame()
  furnace.board[0].special = furnace.board[1].special = 'fire'
  const rares = (c: Companion | null) => resolveSwap({...furnace,companion:c},0,1).frames[0].after.filter(cell=>cell.material===4 || cell.material===5).length
  assert.ok(rares(comp('极境')) > rares(null))
  assert.equal(starsFor({heat:ordinary.goals[2],goals:ordinary.goals}),3)
})

test('旧六种材料 ID 和棋盘数据可继续使用，开局和补块可产出全部十二种', () => {
  assert.deepEqual(materials.map(m=>m.id),[0,1,2,3,4,5,6,7,8,9,10,11])
  assert.deepEqual(materials.slice(0,6).map(m=>m.icon),['coal','iron','steel','copper','crystal','gold'])
  assert.ok(materials.every(m=>m.name && m.icon))
  const initial = new Set<Material>(), refilled = new Set<Material>()
  for (let i=0;i<10;i++) {
    const g=createMatch3(0,'2026-12-'+String(i+1).padStart(2,'0'))
    g.board.forEach(c=>initial.add(c.material))
    g.board[0].special=g.board[1].special='fire'
    resolveSwap(g,0,1).frames[0].after.forEach(c=>refilled.add(c.material))
  }
  assert.equal(initial.size,12); assert.equal(refilled.size,12)
  const old=boardGame()
  old.moves=7; old.heat=420
  old.board[0].special='fire'; old.board[63].special='column'
  const restored = JSON.parse(JSON.stringify(old)) as typeof old
  assert.deepEqual(restored,old)
  playSwap(restored,0,1)
  assert.equal(restored.moves,6); assert.ok(restored.heat>420)
  assert.ok(restored.board.some(c=>c.special==='column' && c.material===old.board[63].material))
  assert.ok(restored.board.some(c=>c.material>5))
})

test('每个原始匹配独立分档，交点只计一次，特殊块波及不升档', () => {
  const double=resolveSwap(createMatch3(0,'2026-01-12'),12,20).frames[0]
  assert.deepEqual(double.groups.map(hit=>hit.cells.length),[3,3])
  assert.equal(double.tier,3); assert.equal(double.cleared.length,6)
  const crossed=resolveSwap(createMatch3(0,'2026-02-15'),54,62).frames[0]
  assert.deepEqual([crossed.tier,crossed.groups[0].cells.length,crossed.groups[0].direction,crossed.groups[0].special],
    [5,5,'cross','cross'])
  assert.equal(crossed.cleared.length,5)
  const four=resolveSwap(createMatch3(0,'2026-01-09'),46,47).frames[0]
  assert.equal(four.tier,4)
  assert.ok(four.groups[0].cells.includes(four.groups[0].center))
  const chained=resolveSwap(createMatch3(0,'2026-05-02'),50,58)
  assert.deepEqual(chained.frames.map(f=>f.tier),[5,3])
  assert.equal(chained.frames[0].groups[0].special,'fire')
  const hammer=lineSwap(3)
  hammer.board[at(1,3)].special='column'
  const strike=resolveSwap(hammer,at(3,2),at(3,3)).frames[0]
  assert.ok(strike.cleared.length>5); assert.equal(strike.tier,3)
  for (const {id} of materials) {
    const g=boardGame()
    g.board[0].special='fire';g.board[1].material=id;g.board[60].material=id
    const fire=resolveSwap(g,0,1).frames[0]
    assert.ok(fire.board.every((c,i)=>c.material!==id || fire.cleared.includes(i)))
    // Only the original runs, if any, contribute to a skyfire release's sound.
    if (id>5) { assert.equal(fire.tier,null); assert.equal(fire.groups.length,0) }
  }
})

test('免费洗牌保留步数、炉温和特殊块；用尽尝试仍可得到无自消的合法盘', () => {
  const before=createMatch3(0,'2026-01-04')
  const result=resolveSwap(before,47,55), beforeShuffle=result.frames.at(-1)!.after
  assert.equal(result.shuffled,true); assert.equal(legalSwaps(beforeShuffle).length,0)
  assert.equal(result.game.moves,19);assert.equal(result.game.heat,30)
  assert.equal(findMatches(result.game.board).length,0);assert.ok(legalSwaps(result.game.board).length)
  for (let stage=0;stage<=12;stage++) {
    const game=createMatch3(stage,day)
    for(const [i,c] of game.board.entries()) {
      c.material=(((i%8)+2*Math.floor(i/8))%materials.length) as Material
      if(c.terrain==='plain' && (Math.floor(i/8)+(i%8))%2===0) {
        c.special=(['row','column','cross'] as const)[i%3]
      }
    }
    assert.equal(findMatches(game.board).length,0);assert.equal(legalSwaps(game.board).length,0)
    const original=structuredClone(game.board)
    shuffle(game.board,()=>.999999) // Identity on every Fisher-Yates pass exercises the deterministic fallback.
    assert.ok(legalSwaps(game.board).length);assert.equal(findMatches(game.board).length,0)
    original.forEach((c,i)=>{
      if(c.special || c.terrain!=='plain') assert.deepEqual(game.board[i],c)
    })
  }
})
