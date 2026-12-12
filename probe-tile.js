// 探针 v2：看 /traffic/history 的 points 结构
function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:4},(err,resp,data)=>r(err?null:data))}catch(e){r(null)}})}
;(async()=>{
  const port=argVal('port')||'9090', token=argVal('token')
  const headers=token?{Authorization:'Bearer '+token}:{}
  const data=await req('http://127.0.0.1:'+port+'/traffic/history',headers)
  const lines=[]
  try{
    const j=JSON.parse(data)
    lines.push('enabled='+j.enabled+' step='+j.step)
    const pts=j.points||[]
    lines.push('points='+pts.length)
    if(pts.length){
      lines.push('首:'+JSON.stringify(pts[0]).slice(0,120))
      lines.push('尾:'+JSON.stringify(pts[pts.length-1]).slice(0,120))
    }
  }catch(e){lines.push('解析失败:'+String(data).slice(0,80))}
  $done({title:'接口探针2',content:lines.join('\n'),icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针2',content:'异常:'+((e&&e.message)||e)}))
