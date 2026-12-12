function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:4},(err,resp,data)=>r({s:resp?(resp.status||resp.statusCode||0):0,d:err?null:data}))}catch(e){r({s:0,d:null})}})}
;(async()=>{
  const port=argVal('port')||'9090';let token=argVal('token')
  try{if(token)$persistentStore.write(token,'traffic-tile-token');else token=$persistentStore.read('traffic-tile-token')||''}catch(e){}
  const headers=token?{Authorization:'Bearer '+token}:{}
  const lines=['token长度'+token.length]
  for(const q of ['?step=day','?step=hour','']){
    const{s,d}=await req('http://127.0.0.1:'+port+'/traffic/history'+q,headers)
    try{const j=JSON.parse(d);lines.push((q||'无参')+' 状态'+s+' enabled='+j.enabled+' 点'+(j.points||[]).length+' '+(j.points&&j.points[0]?JSON.stringify(j.points[0]).slice(0,90):''))}
    catch(e){lines.push((q||'无参')+' 状态'+s+' '+String(d).slice(0,60))}
  }
  $done({title:'接口探针4',content:lines.join('\n'),icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针4',content:'异常:'+((e&&e.message)||e)}))
