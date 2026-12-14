// Stash Tile · 今日流量用量 + 代理/直连 + 节点地址
// 数据：本机外部控制接口 /traffic/history?step=day（Stash 5.1 流量统计）
// argument: port=9090&token=你的API密钥（只填本地，不要提交到 GitHub）
function fmt(n){n=Number(n)||0;const u=['B','KB','MB','GB','TB'];let i=0;while(n>=1024&&i<u.length-1){n/=1024;i++}return (i===0?n.toFixed(0):(n>=100?n.toFixed(0):n.toFixed(1)))+' '+u[i]}
function flag(cc){if(!cc||cc.length!==2)return '';return cc.toUpperCase().split('').map(c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('')+' '}
function argVal(k){try{const a=typeof $argument!=='undefined'?String($argument||''):'';for(const kv of a.split('&')){const[key,v]=kv.split('=');if(key===k)return decodeURIComponent(v||'')}}catch(e){}return ''}
function getJSON(url,headers,timeout){return new Promise(r=>{let done=false;const fin=v=>{if(!done){done=true;r(v)}};try{$httpClient.get({url,headers:headers||{},timeout:timeout||3},(err,resp,data)=>{if(err||!data)return fin(null);try{fin(typeof data==='string'?JSON.parse(data):data)}catch(e){fin(null)}})}catch(e){fin(null)}setTimeout(()=>fin(null),((timeout||3)+1)*1000)})}
async function today(){
  const port=argVal('port')||'9090'
  let token=argVal('token')
  try{
    if(token){$persistentStore.write(token,'traffic-tile-token')}
    else{token=$persistentStore.read('traffic-tile-token')||''}
  }catch(e){}
  const headers=token?{Authorization:'Bearer '+token}:{}
  const j=await getJSON('http://127.0.0.1:'+port+'/traffic/history?step=hour',headers,3)
  if(!j||!j.points||!j.points.length)return null
  let pu=0,pd=0,du=0,dd=0
  // 接口只给最近10小时：把每小时数据存下来累积，按本地零点算今天
  let store={}
  try{store=JSON.parse($persistentStore.read('traffic-hours')||'{}')}catch(e){}
  j.points.forEach(p=>{if(p.start)store[p.start]=p})
  const cutoff=Math.floor(Date.now()/1000)-2*86400
  Object.keys(store).forEach(k=>{if(Number(k)<cutoff)delete store[k]})
  try{$persistentStore.write(JSON.stringify(store),'traffic-hours')}catch(e){}
  const todayStart=new Date();todayStart.setHours(0,0,0,0)
  const startSec=Math.floor(todayStart.getTime()/1000)
  Object.values(store).forEach(p=>{
    if(p.start<startSec)return
    if(p.proxy){pu+=p.proxy.upload||0;pd+=p.proxy.download||0}
    if(p.direct){du+=p.direct.upload||0;dd+=p.direct.download||0}
  })
  return {pu,pd,du,dd}
}
function zh(s){const m={'東京':'东京','大阪':'大阪','香港':'香港','臺灣':'台湾','台灣':'台湾','新加坡':'新加坡','韓國':'韩国','首爾':'首尔','美國':'美国','洛杉磯':'洛杉矶','聖荷西':'圣何塞','舊金山':'旧金山','英國':'英国','倫敦':'伦敦','德國':'德国','法蘭克福':'法兰克福','荷蘭':'荷兰','阿姆斯特丹':'阿姆斯特丹','澳大利亞':'澳大利亚','悉尼':'悉尼'};return m[s]||s}
async function region(){
  // 节点地址缓存30分钟：查不到/超时就用上次结果，绝不拖垮整张卡
  let cached=null
  try{cached=JSON.parse($persistentStore.read('traffic-region-cache')||'null')}catch(e){}
  if(cached&&cached.place&&Date.now()-(cached.at||0)<30*60*1000)return cached
  const j=await getJSON('https://ipwho.is/?lang=zh-CN',{},2)
  if(j&&j.success!==false){
    const r={place:flag(j.country_code)+[zh(j.country),zh(j.city)].filter(Boolean).join(' · '),at:Date.now()}
    try{$persistentStore.write(JSON.stringify(r),'traffic-region-cache')}catch(e){}
    return r
  }
  return cached&&cached.place?cached:null
}
;(async()=>{
  const[t,r]=await Promise.all([today(),region()])
  const lines=[]
  if(t){
    lines.push(fmt(t.pu+t.pd+t.du+t.dd))
    lines.push('代理 '+fmt(t.pu+t.pd)+' · 直连 '+fmt(t.du+t.dd))
  }else{lines.push('流量读不到');lines.push('请开外部访问并填 token')}
  if(r){lines.push(r.place)}
  $done({title:'流量用量 · 今天',content:lines.join('\n'),icon:'chart.bar.fill',backgroundColor:'#0C9DFA'})
})().catch(e=>$done({title:'流量用量 · 今天',content:'脚本异常: '+((e&&e.message)||e)}))
