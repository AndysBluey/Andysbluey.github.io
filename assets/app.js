const ukd=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'–';
fetch('data.json?'+Date.now()).then(r=>r.json()).then(d=>{
  const c=d.cards,co=d.costs,k=d.comparison;
  const g=v=>'£'+Math.round(v).toLocaleString('en-GB');
  const card=x=>'<div class="card"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';
  document.getElementById('upd').textContent='Last updated: '+d.updated_uk;
  const cards=[
    [c.odometer_mi.toLocaleString('en-GB')+' mi','Odometer ('+ukd(c.odometer_date)+')'],
    [c.miles_logged.toLocaleString('en-GB')+' mi','Logged since '+ukd(c.tracking_since)],
    [c.max_range_mi!=null?c.max_range_mi+' mi':'–','Max range at 100% (Tessie)'],
    [c.capacity_kwh+' kWh','Battery capacity'],
    [c.eff_30d_wh_mi+' Wh/mi','Efficiency, last 30 days'],
    [c.home_p_per_mi+'p/mi','Home charging cost, last 30 days'],
    [co?g(co.total_gbp):'–','Total spent charging'],
    [c.software,'Software version']
  ];
  document.getElementById('cards').innerHTML=cards.map(card).join('');
  Chart.defaults.color='#8a98b3';Chart.defaults.borderColor='rgba(138,152,179,.12)';Chart.defaults.font.family='Inter,system-ui,sans-serif';Object.assign(Chart.defaults.plugins.tooltip,{backgroundColor:'#16213a',borderColor:'#22304d',borderWidth:1,titleColor:'#e5ecf6',bodyColor:'#c8d3e6'});Chart.defaults.maintainAspectRatio=false;Chart.defaults.responsive=true;
  new Chart(wk,{data:{labels:d.weekly.map(w=>w.week.slice(5)),datasets:[{type:'bar',label:'Miles',data:d.weekly.map(w=>w.miles),backgroundColor:'#4ea1ff',yAxisID:'y'},{type:'line',label:'Wh/mi',data:d.weekly.map(w=>w.wh_per_mi),borderColor:'#94a3b8',yAxisID:'y1'}]},options:{scales:{y1:{position:'right',grid:{display:false}}}}});
  const m=d.monthly_charging,ml=m.map(x=>x.month);
  new Chart(chk,{type:'bar',data:{labels:ml,datasets:[{label:'Home kWh',data:m.map(x=>x.home_kwh),backgroundColor:'#2dd4bf'},{label:'Supercharger kWh',data:m.map(x=>x.sc_kwh),backgroundColor:'#e6edf3'}]},options:{scales:{x:{stacked:true},y:{stacked:true}}}});
  new Chart(chg,{type:'bar',data:{labels:ml,datasets:[{label:'Home £',data:m.map(x=>x.home_gbp),backgroundColor:'#2dd4bf'},{label:'Supercharger £',data:m.map(x=>x.sc_gbp),backgroundColor:'#e6edf3'}]},options:{scales:{x:{stacked:true},y:{stacked:true,ticks:{callback:v=>'£'+v}}}}});
  if(co){
    document.getElementById('cc').innerHTML=[[g(co.total_gbp),'Total spent charging'],[g(co.home_gbp),'Home charging total'],[g(co.sc_gbp),'Public (Supercharger) total']].map(card).join('');document.getElementById('cc2').innerHTML=[[co.home_p_per_kwh+'p','Home, per kWh'],[co.sc_p_per_kwh+'p','Supercharger, per kWh'],[co.home_p_per_mi_all+'p / '+co.blended_p_per_mi_all+'p','Per mile since May (home / all)'],[co.home_p_per_mi_30d+'p / '+co.blended_p_per_mi_30d+'p','Per mile, last 30 days (home / all)']].map(card).join('');
    new Chart(cum,{type:'line',data:{labels:ml,datasets:[{label:'Cumulative charging £',data:co.cumulative,borderColor:'#2dd4bf',fill:false}]},options:{scales:{y:{ticks:{callback:v=>'£'+v}}}}});
  }
  if(k){
    document.getElementById('kh').textContent='Saved about '+g(k.saved_all_gbp)+' since May (estimate)';
    document.getElementById('kc').innerHTML=[[g(k.old_all_gbp)+' vs '+g(k.bluey_all_gbp),'Kuga fuel vs BLUEY charging, since May'],[g(k.old_30d_gbp)+' vs '+g(k.bluey_30d_gbp),'Last 30 days (saved '+g(k.saved_30d_gbp)+')'],[k.old_p_per_mi+'p vs '+co.blended_p_per_mi_all+'p','Cost per mile, Kuga vs BLUEY']].map(card).join('');
    new Chart(kch,{type:'bar',data:{labels:k.monthly.map(x=>x.month),datasets:[{label:'BLUEY charging £',data:k.monthly.map(x=>x.bluey_gbp),backgroundColor:'#4ea1ff'},{label:'Kuga petrol £ (est.)',data:k.monthly.map(x=>x.old_gbp),backgroundColor:'#94a3b8'}]},options:{scales:{y:{ticks:{callback:v=>'£'+v}}}}});
    document.getElementById('kn').innerHTML='Estimate: '+k.car+' at '+k.mpg+' mpg (real-world), petrol at '+k.price_p_per_litre+'p/litre ('+k.price_source+', '+new Date(k.price_date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+', <a href="'+k.price_url+'">source</a>), covering the same miles BLUEY drove. BLUEY figure is actual charging cost.';
  }
  const s=d.supercharger_sites||[];
  if(s.length && window.L){
    const mp=L.map('scmap');
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'}).addTo(mp);
    s.forEach(x=>L.circleMarker([x.lat,x.lon],{radius:6+Math.min(x.visits,5),color:'#ffffff',weight:2,fillColor:'#e31937',fillOpacity:.9}).addTo(mp).bindPopup('<b>'+x.name+'</b><br>'+x.visits+' visit'+(x.visits>1?'s':'')+', '+x.kwh+' kWh'));
    mp.fitBounds(s.map(x=>[x.lat,x.lon]),{padding:[20,20]});
  }
  {const wb=d.wattly_battery,bl=d.battery.map(b=>b.date),tl=d.battery[d.battery.length-1];
  if(wb)document.getElementById('bk').innerHTML=[[tl.capacity_kwh+' kWh','Tessie capacity'],[wb.latest.capacity_kwh.toFixed(1)+' kWh','Wattly estimate: '+Math.round(wb.latest.health_percent)+'% of an '+wb.latest.baseline_capacity_kwh.toFixed(1)+' kWh observed peak'+(wb.latest.provisional?' (provisional)':'')]].map(card).join('');
  else document.getElementById('bk').innerHTML=card([tl.capacity_kwh+' kWh','Tessie capacity']);
  const labs=[...new Set([...bl,...(wb?wb.history.map(x=>x.date):[])])].sort();const at=(arr,k)=>labs.map(x=>{const f=arr.find(b=>b.date===x);return f?f[k]:null});
  const ds=[{label:'Tessie capacity kWh',data:at(d.battery,'capacity_kwh'),borderColor:'#4ea1ff',yAxisID:'y',spanGaps:true},{label:'Max range (mi)',data:at(d.battery,'max_range_mi'),borderColor:'#93c5fd',yAxisID:'y1',spanGaps:true}];
  if(wb)ds.splice(1,0,{label:'Wattly estimate kWh',data:at(wb.history,'capacity_kwh'),borderColor:'#2dd4bf',backgroundColor:'#2dd4bf',pointRadius:5,yAxisID:'y',spanGaps:true});
  new Chart(bat,{type:'line',data:{labels:labs.map(x=>x.slice(5)),datasets:ds},options:{scales:{y1:{position:'right',grid:{display:false}}}}});}
  const t=d.tyres[d.tyres.length-1];
  ty.innerHTML=t?'<p class="muted">Reading from '+ukd(t.date)+'</p><div class="tyre"><div>FL '+t.fl+'</div><div>FR '+t.fr+'</div><div>RL '+t.rl+'</div><div>RR '+t.rr+'</div></div>'+(d.tyres.length>1?'<table><tr><th>Date</th><th>FL</th><th>FR</th><th>RL</th><th>RR</th></tr>'+d.tyres.slice().reverse().map(x=>'<tr><td>'+ukd(x.date)+'</td><td>'+x.fl+'</td><td>'+x.fr+'</td><td>'+x.rl+'</td><td>'+x.rr+'</td></tr>').join('')+'</table>':''):'No reading yet';

  {const n=v=>v.toLocaleString('en-GB');
  const te=d.temp_eff||[];
  if(te.length)new Chart(tmp,{type:'bar',data:{labels:te.map(x=>x.band),datasets:[{label:'Wh/mi',data:te.map(x=>x.wh_mi),backgroundColor:'#4ea1ff'}]},options:{plugins:{tooltip:{callbacks:{afterLabel:c=>n(te[c.dataIndex].miles)+' mi over '+te[c.dataIndex].drives+' drives'}}},scales:{y:{suggestedMin:200}}}});
  const mm=d.monthly_miles||[];
  if(mm.length)new Chart(mmi,{type:'bar',data:{labels:mm.map(x=>x.month),datasets:[{label:'Miles driven',data:mm.map(x=>x.miles),backgroundColor:'#4ea1ff'}]}});
  const cs=d.charge_stats;
  if(cs)document.getElementById('cst').innerHTML=[[n(cs.total_kwh)+' kWh','Total energy added'],[cs.home_sessions+' / '+cs.sc_sessions,'Charging sessions (home / Supercharger)'],[cs.sc_avg_kwh+' kWh · '+cs.sc_avg_min+' min','Average Supercharger session'],['£'+cs.sc_avg_gbp.toFixed(2),'Average Supercharger session cost']].map(card).join('');
  if(k)document.getElementById('ks').innerHTML=[[g(k.saved_all_gbp),'Saved vs Kuga petrol since May'],[n(k.litres_avoided)+' L','Petrol not burned (24 mpg, 4.546 L/gal)'],['≈'+n(k.co2_kg_avoided)+' kg','Tailpipe CO₂ avoided (estimate, 2.31 kg/L)']].map(card).join('');
  const sw=d.software_history||[];
  document.getElementById('swt').innerHTML=sw.slice().reverse().map(x=>'<li><b>'+x.version+'</b><span>'+(x.installed?ukd(x.installed):'date not recorded')+(x.note?' · '+x.note:'')+'</span></li>').join('');}

  {const o=d.overnight;if(o){const nd=new Date(o.night+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});const mn=s=>{const[h,m]=s.split(':').map(Number);return h*60+m},at=(t,w)=>{if(!t)return'';let x=Math.abs(mn(t)-mn(w));x=Math.min(x,1440-x);return x>15?' (last reading '+t+')':''};
  document.getElementById('ovn').innerHTML=[[o.pct_2358+'%','Battery at 23:58, night of '+nd+at(o.time_2358,'23:58')],[o.pct_0500+'%','Battery at 05:00, morning after'+at(o.time_0500,'05:00')],[(o.gain>=0?'+':'')+o.gain+' pts','Overnight gain (average +'+o.avg_gain_30+' pts over '+o.nights+' recorded nights)']].map(card).join('');}}
  {const L=d.last_charge;if(L){const dd=ukd(L.date);
  document.getElementById('lc').innerHTML=[[dd,'Last charge · '+L.type],[(L.start_pct!=null&&L.end_pct!=null?L.start_pct+'% → '+L.end_pct+'%':'–'),'Battery, start → end'],[(L.kwh!=null?L.kwh.toFixed(2)+' kWh':'–'),'Energy added'],[(L.cost_gbp!=null?'£'+L.cost_gbp.toFixed(2):'–'),'Cost of last charge'+(L.p_per_kwh!=null?' ('+L.p_per_kwh+'p/kWh)':'')]].map(card).join('');}}
});
