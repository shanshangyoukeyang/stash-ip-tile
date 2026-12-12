// 探针 Tile：试探 Stash 流量统计接口，哪个有数据就显示哪个
function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function req(url,headers){return new Promise(r=>{try{$httpClient.get({url,headers,timeout:3},(err,resp,data)=>r({status:resp?(resp.status||resp.statusCode||0):0,data:err?null:data}))}catch(e){r({status:0,data:null})}})}
;(async()=>{
  const port=argVal('port')||'9090', token=argVal('token')
  const headers=token?{Authorization:'Bearer '+token}:{}
  const paths=['/stash/traffic','/stash/traffic/stats','/stash/statistics','/stash/stats','/traffic/stats','/traffic/history','/stash/traffic/history','/dashboard/traffic','/stash/dashboard','/stash/usage','/usage','/stash/traffic/today','/traffic/today']
  const hits=[]
  for(const p of paths){
    const {status,data}=await req('http://127.0.0.1:'+port+p,headers)
    if(status===200&&data){
      let info=''
      try{const j=JSON.parse(data);info=Array.isArray(j)?('数组'+j.length):Object.keys(j).slice(0,6).join(',')}catch(e){info=String(data).slice(0,40)}
      hits.push(p+' OK '+info)
    }
  }
  // 连接字段探针：看 chains 字段长什么样，为采样估算做准备
  const c=await req('http://127.0.0.1:'+port+'/connections',headers)
  let connInfo='connections 无数据'
  try{const j=JSON.parse(c.data);const arr=j.connections||[];connInfo='连接'+arr.length+'条';if(arr[0])connInfo+=' 字段:'+Object.keys(arr[0]).slice(0,8).join(',')}catch(e){}
  const lines=hits.length?hits:['流量接口全未命中']
  lines.push(connInfo)
  $done({title:'接口探针',content:lines.join('\n'),icon:'antenna.radiowaves.left.and.right',backgroundColor:'#663399'})
})().catch(e=>$done({title:'接口探针',content:'异常:'+((e&&e.message)||e)}))
