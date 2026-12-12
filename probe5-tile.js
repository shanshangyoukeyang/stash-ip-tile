function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:4},(err,resp,data)=>r(err?null:data))}catch(e){r(null)}})}
function fmt(n){n=Number(n)||0;const u=['B','KB','MB','GB'];let i=0;while(n>=1024&&i<3){n/=1024;i++}return n.toFixed(1)+' '+u[i]}
;(async()=>{
  const port=argVal('port')||'9090';let token=argVal('token')
  try{if(token)$persistentStore.write(token,'traffic-tile-token');else token=$persistentStore.read('traffic-tile-token')||''}catch(e){}
  const headers=token?{Authorization:'Bearer '+token}:{}
  const now=Math.floor(Date.now()/1000), dayStart=now-86400
  const qs=['?step=hour&start='+dayStart,'?step=hour&from='+dayStart,'?step=hour&since='+dayStart,'?step=hour&start='+dayStart+'&end='+now,'?step=hour&range=24h','?step=hour&window=24','?step=month','?step=day&range=month']
  const lines=[]
  for(const q of qs){
    const d=await req('http://127.0.0.1:'+port+'/traffic/history'+q,headers)
    try{const j=JSON.parse(d),pts=j.points||[];let proxy=0;pts.forEach(p=>{if(p.proxy)proxy+=(p.proxy.upload||0)+(p.proxy.download||0)})
      lines.push(q.split('&')[0]+(q.includes('start')?' start':'')+' 点'+pts.length+' 代理'+fmt(proxy))
    }catch(e){lines.push(q+' 失败')}
  }
  $done({title:'接口探针5',content:lines.join('\n'),icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针5',content:'异常:'+((e&&e.message)||e)}))
