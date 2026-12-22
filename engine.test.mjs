import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,simulate,policies} from './engine.mjs'
const jobs=parse('A,0,5\nB,1,2\nC,2,1')
const trace=(p,q)=>simulate(jobs,p,q).frames.map(f=>f.id).join('')
test('FCFS order',()=>assert.equal(trace('FCFS'),'AAAAABBC'))
test('SJF never interrupts',()=>assert.equal(trace('SJF'),'AAAAACBB'))
test('SRTF ties favor earlier arrival',()=>assert.equal(trace('SRTF'),'ABBCAAAA'))
test('boundary arrivals precede expired jobs',()=>assert.equal(trace('RR',2),'AABBCAAA'))
test('idle time',()=>assert.equal(simulate(parse('A,3,1'),'SJF').usage,25))
test('reject malformed inputs',()=>{
  for(const r of ['','A,0,0','A,0,1\nA,1,2','<,0,1','A,1.5,2'])assert.throws(()=>parse(r))
  assert.throws(()=>simulate(jobs,'RR',0))
})
test('work and waiting time conservation over 200 schedules',()=>{
  for(let i=0;i<50;i++)for(const p of policies){
    const workload=Array.from({length:8},(_,k)=>({id:'P'+k,arrival:(i*k)%19,burst:1+(i+k*7)%13}))
    const s=simulate(workload,p,1+i%7)
    for(const job of s.results){
      assert.equal(s.frames.filter(f=>f.id===job.id).length,job.burst)
      assert.equal(s.frames.filter(f=>f.ready.includes(job.id)).length,job.wait)
      assert.ok(job.response>=0&&job.response<=job.wait)
    }
  }
})

test('reject unreachable arrivals and invalid bursts', () => {
  for (const [arrival,burst] of [[-1,1],[0,0],[0.5,1],[0,Infinity]])
    assert.throws(() => simulate([{id:'A',arrival,burst}], 'FCFS'))
})

test('direct API rejects duplicate, invalid and sparse process IDs', () => {
  const job = {id:'A', arrival:0, burst:1}
  for (const input of [[job,{...job}], [{...job,id:'<'}], [{...job,id:42}], Array(1), null, {}])
    assert.throws(() => simulate(input, 'FCFS'))
})
