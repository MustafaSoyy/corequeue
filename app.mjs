import {parse,simulate,policies} from './engine.mjs'
import {$,save} from './ui.mjs'
const samples=[
 'P1,0,8\nP2,1,4\nP3,2,2\nP4,3,5\nP5,5,3',
 'Long,0,18\nA,1,2\nB,1,1\nC,2,2',
 'X,2,3\nY,8,2\nZ,14,4',
 'A,0,9\nB,0,3\nC,0,5\nD,0,2'
]
const palette=['#90adff','#9cf7dc','#f8b77f','#deabff','#ff95aa','#aee588','#9ce0ff','#ffe380']
let text=samples[0],mode=3,t=0,timer,all,run,input
const color=id=>id?palette[input.findIndex(j=>j.id===id)%palette.length]:'#8993a6'
const chip=id=>'<span class="chip" style="background:'+color(id)+'">'+(id||'Idle')+'</span>'
const format=n=>Number(n.toFixed(2))
function pause(){clearInterval(timer);timer=null;$('play').textContent='▶ Play'}
function seek(time){
  t=Math.max(0,Math.min(time,run.time))
  $('scrub').value=t
  $('cursor').style.left='calc('+(100*t/run.time)+'% - 1px)'
  $('tick').textContent='t = '+t+' / '+run.time
  const frame=run.frames[t]
  $('snapshot').innerHTML=frame?'<small>RUNNING</small>'+chip(frame.id)+'<small>READY</small>'+(frame.ready.map(chip).join('')||'Empty'):'All jobs finished'
  $('prev').disabled=t===0
  $('next').disabled=t===run.time
  const view=$('track'),x=$('cursor').offsetLeft
  if(x<view.scrollLeft||x>view.scrollLeft+view.clientWidth-5)view.scrollLeft=x-view.clientWidth/3
  if(t===run.time)pause()
}
const tune=document.createElement('button')
tune.type='button'
tune.className='primary'
$('insight').after(tune)
function compare(){
  const key=$('rank').value,values=all.map(r=>r[key]),min=Math.min(...values),max=Math.max(...values,1)
  // Rank complete simulations, before rounding any displayed numbers.
  let best=1, score=Infinity
  for(let q=1;q<=20;q++){
    const value=simulate(input,'RR',q)[key]
    if(value<score){score=value;best=q}
  }
  tune.textContent='Apply best RR quantum · '+best+' ('+format(score)+')'
  tune.title='Tests 1–20 on this workload. Ties favor the smallest quantum.'
  tune.onclick=()=>{$('q').value=best;mode=3;refresh()}
  $('compare').innerHTML=all.map((r,i)=>'<button data-mode="'+i+'">'+r.policy+'<i><span style="width:'+100*r[key]/max+'%;background:'+(r[key]===min?'var(--accent)':'')+'"></span></i><b>'+format(r[key])+'</b></button>').join('')
  $('insight').textContent='Lowest '+$('rank').selectedOptions[0].text.toLowerCase()+' · '+all.filter(r=>r[key]===min).map(r=>r.policy).join(', ')
}
function refresh(){
  pause()
  input=parse(text)
  const q=Math.min(20,Math.max(1,Math.round(+$('q').value||2)))
  $('q').value=q
  all=policies.map(p=>simulate(input,p,q))
  run=all[mode]
  $('policies').innerHTML=policies.map((p,i)=>'<button data-mode="'+i+'" aria-pressed="'+(mode===i)+'">'+(i===3?'Round Robin':p)+'</button>').join('')
  $('metrics').innerHTML=[['Mean wait',run.wait],['Response',run.response],['Turnaround',run.turnaround],['CPU use',run.usage],['Switches',run.switches]].map(([name,v])=>'<div><small>'+name+'</small><strong>'+format(v)+(name==='CPU use'?'%':'')+'</strong></div>').join('')
  $('length').textContent=run.time+' ticks · '+input.length+' processes'
  $('timeline').style.width='max(100%, '+(run.time*34)+'px)'
  $('timeline').innerHTML=run.segments.map(seg=>{
    const desc=(seg.id||'Idle')+' · '+seg.start+'–'+seg.end
    return '<button data-start="'+seg.start+'" title="'+desc+'" aria-label="'+desc+'" style="width:'+100*(seg.end-seg.start)/run.time+'%;background:'+color(seg.id)+'">'+(seg.id||'Idle')+'</button><small style="left:'+100*seg.start/run.time+'%">'+seg.start+'</small>'
  }).join('')+'<i id="cursor"></i>'
  $('jobs').innerHTML=run.results.map(r=>'<tr><td>'+chip(r.id)+'</td>'+Object.values(r).slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  $('scrub').max=run.time
  compare()
  seek(0)
}
for(const id of ['policies','compare'])$(id).onclick=e=>{
  const b=e.target.closest('button')
  if(b){mode=+b.dataset.mode;refresh()}
}
$('timeline').onclick=e=>{if(e.target.dataset.start){pause();seek(+e.target.dataset.start)}}
$('rank').onchange=compare
$('q').onchange=refresh
$('preset').onchange=e=>{text=samples[e.target.selectedIndex];refresh()}
$('play').onclick=()=>{
  if(timer)return pause()
  if(t===run.time)seek(0)
  timer=setInterval(()=>seek(t+1),+$('speed').value)
  $('play').textContent='Pause'
}
$('speed').onchange=()=>{if(timer){pause();$('play').click()}}
$('scrub').oninput=e=>{pause();seek(+e.target.value)}
$('prev').onclick=()=>{pause();seek(t-1)}
$('next').onclick=()=>{pause();seek(t+1)}
$('reset').onclick=()=>{pause();seek(0)}
$('edit').onclick=()=>{pause();$('data').value=text;$('error').textContent='';$('editor').showModal()}
$('close').onclick=()=>$('editor').close()
$('apply').onclick=()=>{
  try{parse($('data').value)}catch(e){$('error').textContent=e.message;return}
  text=$('data').value;$('preset').selectedIndex=4;$('editor').close();refresh()
}
$('export').onclick=()=>{
  const rows=all.flatMap(r=>r.results.map(p=>[r.policy,r.policy==='RR'?$('q').value:'',...Object.values(p)].join(',')))
  save('schedules.csv','text/csv','policy,quantum,'+Object.keys(run.results[0]).join(',')+'\n'+rows.join('\n'))
}
refresh()
