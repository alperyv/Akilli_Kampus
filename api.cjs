const http = require('node:http')
const fs = require('node:fs')
const raw = ['sicaklik','nem','basinc','ruzgar_hizi','ruzgar_yonu','yagis_siddeti','isik','min_ruzgar_hizi','maks_ruzgar_hizi','min_ruzgar_yonu','maks_ruzgar_yonu']
const memo = new Map()
async function query(hours) {
  const token = process.env.TANSU_INFLUX_TOKEN
  const org = process.env.TANSU_INFLUX_ORG
  if (!token || !org) throw Error('InfluxDB okuma yetkisi bekleniyor')
  const interval = {1:'1m',6:'3m',24:'10m',168:'1h',720:'4h'}[hours]
  const flux = `from(bucket:"Lightning_Mcqueen")
    |> range(start:-${hours}h)
    |> filter(fn:(r)=>r._measurement=="gebze_sensor_verileri" and contains(value:r._field,set:${JSON.stringify(raw)}))
    |> aggregateWindow(every:${interval},fn:last,createEmpty:false,timeSrc:"_time")
    |> keep(columns:["_time","_field","_value"])`
  const response = await fetch('http://10.1.52.69:8086/api/v2/query?org='+encodeURIComponent(org),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Token '+token,'Content-Type':'application/vnd.flux',Accept:'application/csv'},body:flux
  })
  if(!response.ok) throw Error('InfluxDB · '+response.status)
  const data={}
  let header=[]
  for(const line of (await response.text()).split(/\r?\n/)){
    if(!line||line.startsWith('#')) continue
    const cells=line.split(',')
    if(cells.includes('_time')){header=cells;continue}
    const field=cells[header.indexOf('_field')]
    const time=Date.parse(cells[header.indexOf('_time')])
    const value=cells[header.indexOf('_value')]
    if(raw.includes(field)&&Number.isFinite(time)&&value&&Number.isFinite(+value)){
      (data[field]??=[]).push([time,+value])
    }
  }
  for(const values of Object.values(data))values.sort((a,b)=>a[0]-b[0])
  if(!Object.keys(data).length)throw Error('Bu aralıkta ölçüm bulunamadı')
  return data
}
function start(){
 const server=http.createServer(async(req,res)=>{
   res.setHeader('Cache-Control','no-store')
   if(req.headers.host!=='127.0.0.1:'+server.address().port||req.method!=='GET'){res.writeHead(403).end();return}
   const url=new URL(req.url,'http://127.0.0.1')
   if(url.pathname==='/api/weather'){
     res.setHeader('Content-Type','application/json')
     const hours=Number(url.searchParams.get('hours'))
     if(![1,6,24,168,720].includes(hours)){res.writeHead(400).end('{}');return}
     try{
       if(!memo.has(hours)||Date.now()-memo.get(hours).at>55000) memo.set(hours,{at:Date.now(),result:query(hours)})
       res.end(JSON.stringify(await memo.get(hours).result))
     }catch(err){memo.delete(hours);res.writeHead(503).end(JSON.stringify({error:err.message}))}
     return
   }
   const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
   if(!['index.html','Station.js','Movement.js','Weather.js','panels.css','Panels.js','react.js','react-dom.js'].includes(file)){res.writeHead(404).end();return}
   res.setHeader('Content-Type',(file.endsWith('css')?'text/css':file.endsWith('js')?'text/javascript':'text/html')+'; charset=utf-8')
   res.end(fs.readFileSync(__dirname+'/'+file))
 })
 return new Promise((resolve,reject)=>{
   server.on('error',reject)
   server.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/'}))
 })
}
module.exports={start}
