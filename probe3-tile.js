// 探针3：试 /traffic/history 参数，找今日全量
function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:4},(err,resp,data)=>r(err?null:data))}catch(e){r(null)}})}
function fmt(n){n=Number(n)||0;const u=['B','KB','MB','GB'];let i=0;while(n>=1024&&i<3){n/=1024;i++}return n.toFixed(1)+' '+u[i]}
;(async()=>{
  const port=argVal('port')||'9090', token=argVal('token')
  const headers=token?{Authorization:'Bearer '+token}:{}
  const qs=['','?step=hour&range=today','?range=today','?step=day','?days=1','?hours=24','?limit=24','?count=24']
  const lines=[]
  for(const q of qs){
    const data=await req('http://127.0.0.1:'+port+'/traffic/history'+q,headers)
    try{
      const j=JSON.parse(data), pts=j.points||[]
      let proxy=0; pts.forEach(p=>{if(p.proxy)proxy+=(p.proxy.upload||0)+(p.proxy.download||0)})
      const first=pts.length?new Date(pts[0].start*1000).getHours()+'点':'-'
      lines.push((q||'无参')+' 点'+pts.length+' 起'+first+' 代理'+fmt(proxy))
    }catch(e){lines.push((q||'无参')+' 失败')}
  }
  $done({title:'接口探针3',content:lines.join('\n'),icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针3',content:'异常:'+((e&&e.message)||e)}))
