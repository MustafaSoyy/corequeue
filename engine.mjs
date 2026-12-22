export const policies=['FCFS','SJF','SRTF','RR']
export function parse(text){
  const rows=text.trim().split(/\r?\n/)
  if(rows.length>16)throw Error('Maximum 16 processes.')
  const seen=new Set()
  return rows.map((row,i)=>{
    const cells=row.split(',').map(v=>v.trim())
    const [id,a,b]=cells
    if(cells.length!==3||!/^[A-Za-z][A-Za-z0-9_-]{0,9}$/.test(id)||seen.has(id))
      throw Error('Row '+(i+1)+' needs a unique name starting with a letter and two numbers.')
    if(!/^\d{1,3}$/.test(a)||!/^\d{1,3}$/.test(b)||+a>200||+b>100||+b===0)
      throw Error('Row '+(i+1)+' needs arrival 0–200 and burst 1–100.')
    seen.add(id)
    return {id,arrival:+a,burst:+b}
  })
}

export function simulate(input,policy,quantum=2){
  if(!policies.includes(policy)||!Number.isInteger(quantum)||quantum<1||quantum>20||!Array.isArray(input)||!input.length)
    throw Error('Invalid simulation parameters')
  if(input.length>16 || Array.from(input).some(p=>
    !Number.isInteger(p?.arrival)||p.arrival<0||p.arrival>200||
    !Number.isInteger(p.burst)||p.burst<1||p.burst>100
  ))throw Error('Invalid arrival or burst duration')
  if(input.some(p=>typeof p.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,9}$/.test(p.id))||new Set(input.map(p=>p.id)).size!==input.length)
    throw Error('Process names must be valid and unique')
  const jobs=input.map((p,index)=>({...p,index,left:p.burst}))
  const pending=jobs.slice().sort((a,b)=>a.arrival-b.arrival)
  const ready=[],frames=[],segments=[]
  let running=null,slice=0,time=0,switches=0,done=0
  const shortest=(a,b)=>a.left-b.left||a.arrival-b.arrival||a.index-b.index
  while(done<jobs.length){
    // A boundary arrival joins ahead of a time-expired process.
    while(pending.length&&pending[0].arrival===time)ready.push(pending.shift())
    if(running&&((policy==='RR'&&slice===quantum)||policy==='SRTF')){
      ready.push(running)
      running=null
    }
    if(policy==='SJF'||policy==='SRTF')ready.sort(shortest)
    if(!running){
      running=ready.shift()||null
      slice=0
      if(running)running.start??=time
    }
    const id=running?.id??null,previous=segments.at(-1)
    if(previous?.id!==id){
      if(previous?.id&&id)switches++
      segments.push({id,start:time,end:time+1})
    }else previous.end++
    frames.push({id,ready:ready.map(p=>p.id),left:jobs.map(p=>p.left)})
    time++
    if(running){
      slice++
      if(--running.left===0){
        running.finish=time
        running=null
        done++
      }
    }
  }
  const results=jobs.map(({id,arrival,burst,start,finish})=>({
    id,arrival,burst,start,finish,wait:finish-arrival-burst,response:start-arrival,turnaround:finish-arrival
  }))
  const mean=key=>results.reduce((s,p)=>s+p[key],0)/results.length
  return {policy,frames,segments,results,time,switches,wait:mean('wait'),response:mean('response'),
    turnaround:mean('turnaround'),usage:100*jobs.reduce((s,p)=>s+p.burst,0)/time}
}
