function fixedPeriods(end){
 const date=new Date(end+10800000)
 const elapsed=date.getUTCHours()*12+Math.floor(date.getUTCMinutes()/5)+1
 const recent=Array.from({length:Math.max(elapsed,72)},(_,i)=>sample(end-i*step))
 return [recent.slice(0,elapsed),recent.slice(0,72)]
}
function Movement({data:d}){
 const [selected,choose]=React.useState(-1)
 const indices=sites.map((_,i)=>i).filter(i=>selected===-1||i===selected)
 const points=key=>indices.map(i=>series(sites[i],d[key+i],i))
 const totals=key=>d.times.map((_,j)=>sum(indices.map(i=>d[key+i][j])))
 const walk=totals('walk'),car=totals('car')
 const interval={1:'5 dk',12:'1 sa',48:'4 sa'}[d.stride]
 const totalCard=(name,values,c)=>[name,values,'',c,'Saatlik ortalama '+fmt(sum(values)/d.hours,1),fmt(sum(values))]
 const peakCard=(name,values,c)=>[name,values,'',c,stamp(d.times[values.indexOf(Math.max(...values))])+' · '+interval,fmt(Math.max(...values))]
 const ranking=key=>indices.map(i=>[sites[i],sum(d[key+i]),i]).sort((a,b)=>b[1]-a[1])
 const detail=(key,i)=>d.rows.map(r=>r[key+i])
 const stats5=a=>fmt(Math.max(...a))+' / '+fmt(avg(a))
 const recent=React.useMemo(()=>fixedPeriods(d.end),[d.end])
 return h(React.Fragment,null,
 h('div',{className:'row controls'},h('label',null,'Sayım noktası  ',h('select',{'aria-label':'Kamera seçimi',value:selected,onChange:e=>choose(+e.target.value)},['Tümü',...sites].map((s,i)=>h('option',{key:s,value:i-1},s)))),
 h('button',{onClick:()=>document.getElementById('cameras').showModal()},icon(names[6]),'Geliştirici ekip · Kameralar')),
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

