function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:3},(err,resp,data)=>r({s:resp?(resp.status||resp.statusCode||0):0,d:err?null:data}))}catch(e){r({s:0,d:null})}})}
;(async()=>{
  const port=argVal('port')||'9090';let token=argVal('token')
  try{if(token)$persistentStore.write(token,'traffic-tile-token');else token=$persistentStore.read('traffic-tile-token')||''}catch(e){}
  const headers=token?{Authorization:'Bearer '+token}:{}
  const paths=['/traffic/statistics','/stash/traffic/statistics','/traffic/summary','/stash/traffic/summary','/traffic/usage','/stash/traffic/usage','/statistics/traffic','/stash/statistics/traffic','/dashboard/statistics','/stash/dashboard/statistics','/traffic/report','/stash/report','/traffic/ranking','/stash/traffic/ranking']
  const hits=[]
  for(const p of paths){const{s,d}=await req('http://127.0.0.1:'+port+p,headers);if(s===200&&d){let info='';try{const j=JSON.parse(d);info=Array.isArray(j)?'数组'+j.length:Object.keys(j).slice(0,6).join(',')}catch(e){info=String(d).slice(0,40)}hits.push(p+' '+info)}}
  $done({title:'接口探针6',content:hits.length?hits.join('\n'):'全未命中',icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针6',content:'异常:'+((e&&e.message)||e)}))
