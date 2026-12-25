const fs=require('fs')
const vm=require('vm')
const ctx={location:{hash:''},document:{getElementById:()=>null},ReactDOM:{createRoot:()=>({render:()=>{}})}}
ctx.self=ctx
vm.createContext(ctx)
const html=fs.readFileSync(__dirname+'/index.html','utf8').replace('<link rel="stylesheet" href="panels.css">',()=>'<style>'+fs.readFileSync(__dirname+'/panels.css','utf8')+'</style>').replace(/<script src="([\w-]+.js)"><\/script>/g,(_,file)=>'<script>'+fs.readFileSync(__dirname+'/'+file,'utf8')+'</script>')
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))if(!match[1].includes("rendererPackageName"))vm.runInContext(match[1],ctx)
const assert=require('node:assert/strict')
const run=s=>vm.runInContext(s,ctx)
const R=ctx.React
R.useState=x=>[typeof x==='function'?x():x,()=>{}]
R.useEffect=R.useLayoutEffect=()=>{}
R.useMemo=f=>f()
R.useCallback=f=>f
R.useRef=x=>({current:x})
let scope,plots
R.useContext=()=>scope
function render(el){
 if(Array.isArray(el))return el.map(render).join(' ')
 if(!el||typeof el!=='object')return el??''
 if(typeof el.type==='function')return render(el.type(el.props))
 if(el.type===runProvider)scope=el.props.value
 if(el.props.className==='plot')plots++
 for(const key of ['d','points','cx','cy','x','y'])if(el.props[key]!=null)assert.doesNotMatch(String(el.props[key]),/NaN|Infinity|undefined/)
 return render(el.props.children)
}
const runProvider=run('Timeline.Provider')
const tabs=run('tabs')
assert.equal(run('events.length'),32)
const end=Math.floor(Date.now()/300000)*300000
ctx.endTime=end
for(const [clock,count] of [['00:00',1],['14:55',180],['23:55',288]]){
 const [today,six]=run("fixedPeriods(Date.parse('2026-12-25T"+clock+":00+03:00'))")
 assert.equal(today.length,count)
 assert.equal(six.length,72)
}
const [today,six]=run('fixedPeriods(endTime)')
for(const [hours,,stride] of run('periods')){
 const data=run('simulation('+hours+',endTime)')
 assert.equal(data.times.length,12*hours/stride)
 assert.equal(data.times.at(-1),end)
 for(let i=0;i<4;i++){
  for(const key of ['walk'+i,'car'+i]){
   const total=data[key].reduce((a,v)=>a+v,0)
   assert.equal(total,data.rows.reduce((a,v)=>a+v[key],0))
   if(hours===6)assert.equal(total,six.reduce((a,v)=>a+v[key],0))
   if(hours===24)assert.equal(data.rows.slice(-today.length).reduce((a,v)=>a+v[key],0),today.reduce((a,v)=>a+v[key],0))
  }
 }
 for(const row of data.rows)assert.ok(row.pm1<=row.pm25&&row.pm25<=row.pm10&&row.pm10<=row.tsp)

 for(let i=0;i<tabs.length;i++){
  ctx.location.hash='#'+encodeURI(tabs[i]+'|'+hours)
  const app=run('App()')
  plots=0
  const text=render(app)
  assert.ok(text.includes('Simülasyon')&&text.includes(run('titles['+i+']'))&&plots>0,'Missing page '+i)
  assert.doesNotMatch(text,/NaN|Infinity|undefined/)
 }
 console.log(hours+' sa · 7 pano doğrulandı')
}
fs.writeFileSync(__dirname+'/../Tansu.html',html)

