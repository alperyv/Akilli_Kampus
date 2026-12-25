function fixedPeriods(end){
 const date=new Date(end+10800000)
 const elapsed=date.getUTCHours()*12+Math.floor(date.getUTCMinutes()/5)+1
 const recent=Array.from({length:Math.max(elapsed,72)},(_,i)=>sample(end-i*step))
 return [recent.slice(0,elapsed),recent.slice(0,72)]
}
const CAMERA_ACCESS_CODE='Ute.live1?'
function CameraDialog({dialogRef}){
 const [code,setCode]=React.useState('')
 const [unlocked,setUnlocked]=React.useState(false)
 const [error,setError]=React.useState('')
 function close(){
  setError('')
  if(!unlocked)setCode('')
  dialogRef.current?.close()
 }
 function submit(e){
  e.preventDefault()
  if(code===CAMERA_ACCESS_CODE){
   setUnlocked(true)
   setError('')
  }else{
   setError('Giriş kodu hatalı.')
  }
 }
 function lock(){
  setUnlocked(false)
  setCode('')
  setError('')
 }
 return h('dialog',{id:'cameras',ref:dialogRef,onCancel:close},
  !unlocked
   ?h('form',{className:'camForm',onSubmit:submit},
    h('h2',null,'Kameralar · Canlı Görüntü'),
    h('label',{className:'camField'},'Giriş kodu',
     h('input',{type:'password',autoComplete:'off',placeholder:'Giriş kodunu yazın',value:code,onChange:e=>{setCode(e.target.value);if(error)setError('')}})),
    h('p',{className:'camWarn'},'Sadece geliştirici ekip erişebilir.'),
    error&&h('div',{className:'camError'},error),
    h('div',{className:'camActions'},
     h('button',{type:'button',onClick:close},'Kapat'),
     h('button',{type:'submit',className:'primary'},'Giriş yap')))
   :h('div',{className:'camLive'},
    h('h2',null,'Kameralar · Canlı Görüntü'),
    h('div',{className:'badge live'},'Erişim onaylandı · Geliştirici ekip'),
    h('p',null,'Canlı kamera akışı bu prototipte henüz bir yayın sunucusuna bağlanmadı. Akış adresi tanımlandığında görüntü burada açılacaktır.'),
    h('div',{className:'camActions'},
     h('button',{type:'button',onClick:lock},'Kilitle'),
     h('button',{type:'button',className:'primary',onClick:close},'Kapat'))))
}
function Movement({data:d}){
 const [selected,choose]=React.useState(-1)
 const camDialog=React.useRef(null)
 const indices=sites.map((_,i)=>i).filter(i=>selected===-1||i===selected)
 const points=key=>indices.map(i=>series(sites[i],d[key+i],i))
 const totals=key=>d.times.map((_,j)=>sum(indices.map(i=>d[key+i][j])))
 const walk=totals('walk'),car=totals('car')
 const interval={1:'5 dk',12:'1 sa',48:'4 sa'}[d.stride]
 const totalCard=(name,values,c)=>[name,values,'',c,'Saatlik ortalama '+fmt(sum(values)/d.hours,1),fmt(sum(values))]
 const peakCard=(name,values,c)=>{const valid=values.filter(Number.isFinite);const mx=valid.length?Math.max(...valid):NaN;const idx=Number.isFinite(mx)?values.indexOf(mx):-1;return [name,values,'',c,idx>=0?stamp(d.times[idx])+' · '+interval:'Ölçüm bekleniyor',fmt(mx)]}
 const ranking=key=>indices.map(i=>[sites[i],sum(d[key+i]),i]).sort((a,b)=>b[1]-a[1])
 const detail=(key,i)=>d.rows.map(r=>r[key+i])
 const stats5=a=>{const v=a.filter(Number.isFinite);return v.length?fmt(Math.max(...v))+' / '+fmt(avg(v)):'—'}
 const recent=React.useMemo(()=>{
  if(!d.live)return fixedPeriods(d.end)
  const dayStart=new Date(d.end+10800000);dayStart.setUTCHours(0,0,0,0)
  const midnight=dayStart.getTime()-10800000
  const sixAgo=d.end-6*3600000
  const today=d.rows.filter((_,i)=>d.times[i]>=midnight)
  const six=d.rows.filter((_,i)=>d.times[i]>=sixAgo)
  return [today,six]
 },[d])
 return h(React.Fragment,null,
 h('div',{className:'row controls'},h('label',null,'Sayım noktası  ',h('select',{'aria-label':'Kamera seçimi',value:selected,onChange:e=>choose(+e.target.value)},['Tümü',...sites].map((s,i)=>h('option',{key:s,value:i-1},s)))),
 h('button',{onClick:()=>camDialog.current?.showModal()},icon(names[6]),'Canlı görüntü · Geliştirici ekip')),
 h(CameraDialog,{dialogRef:camDialog}),
 h(Metrics,{rows:[totalCard('Toplam yaya',walk,0),totalCard('Toplam araç',car,1),peakCard('En yoğun aralık · Yaya',walk,2),peakCard('En yoğun aralık · Araç',car,3)]}),
 chart('Geçiş sayıları',interval+' başına',[series('Yaya',walk),series('Araç',car,1)],{bars:true,integer:true}),
 Split(chart('Yaya geçişleri',interval,points('walk'),{zero:true,integer:true}),chart('Araç geçişleri',interval,points('car'),{zero:true,integer:true})),
 Split(Box('Toplam yaya geçişi',h(Bars,{rows:ranking('walk')})),Box('Toplam araç geçişi',h(Bars,{rows:ranking('car')}))),
 chart('Son kaydın yaşı','ms',points('age')),
 matrix('Seçili aralık · Sayım özeti',['Nokta','Kayıt yaşı','Yaya','Araç','Yaya maks. / ort. (5 dk)','Araç maks. / ort. (5 dk)'],
 indices.map(i=>[sites[i],last(d['age'+i])+' ms',sum(d['walk'+i]),sum(d['car'+i]),stats5(detail('walk',i)),stats5(detail('car',i))])),
 matrix('Sabit dönemler · İstanbul saati',['Dönem','Yaya','Araç','Yaya / saat','Araç / saat'],recent.map((rows,i)=>{
  const values=['walk','car'].map(key=>sum(rows.map(r=>sum(indices.map(j=>r[key+j])))))
  return [i?'Son 6 saat':'Bugün 00.00’dan beri',...values,...values.map(v=>fmt(12*v/rows.length,1))]
 })))
}

