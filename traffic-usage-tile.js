// Stash Tile · 流量用量 + 节点地址（文字版）
// 流量走本机外部控制接口 127.0.0.1:9090，需在 Stash 设置-外部访问开启外部控制
// argument: port=9090&token=你的API密钥（只填本地，不要提交到 GitHub）

function fmt(n) {
  n = Number(n) || 0
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++ }
  return (i === 0 ? n.toFixed(0) : (n >= 100 ? n.toFixed(0) : n.toFixed(1))) + ' ' + u[i]
}
function flag(cc) {
  if (!cc || cc.length !== 2) return ''
  return cc.toUpperCase().split('').map(c => String.fromCodePoint(127397 + c.charCodeAt(0))).join('') + ' '
}
function argVal(k) {
  try {
    const a = typeof $argument !== 'undefined' ? String($argument || '') : ''
    for (const kv of a.split('&')) { const [key, v] = kv.split('='); if (key === k) return decodeURIComponent(v || '') }
  } catch (e) {}
  return ''
}
function getJSON(url, headers) {
  return new Promise(resolve => {
    try {
      $httpClient.get({ url, headers: headers || {}, timeout: 4 }, (err, resp, data) => {
        if (err || !data) return resolve(null)
        try { resolve(typeof data === 'string' ? JSON.parse(data) : data) } catch (e) { resolve(null) }
      })
    } catch (e) { resolve(null) }
  })
}
async function traffic() {
  const port = argVal('port') || '9090'
  const token = argVal('token')
  const headers = token ? { Authorization: 'Bearer ' + token } : {}
  let t = await getJSON('http://127.0.0.1:' + port + '/traffic', headers)
  if (t && t.data) t = t.data
  let up = t ? Number(t.upTotal ?? t.uploadTotal ?? t.total_up ?? 0) : 0
  let down = t ? Number(t.downTotal ?? t.downloadTotal ?? t.total_down ?? 0) : 0
  if (!up && !down) {
    let c = await getJSON('http://127.0.0.1:' + port + '/connections', headers)
    if (c && c.data) c = c.data
    if (c) { up = Number(c.uploadTotal ?? c.upTotal ?? 0); down = Number(c.downloadTotal ?? c.downTotal ?? 0) }
  }
  return (up || down) ? { up, down } : null
}
async function region() {
  const j = await getJSON('https://ipwho.is/')
  if (j && j.success !== false) {
    return {
      place: flag(j.country_code) + [j.country, j.city].filter(Boolean).join(' · '),
      isp: [j.connection && (j.connection.isp || j.connection.org), j.connection && j.connection.asn ? 'AS' + j.connection.asn : ''].filter(Boolean).join(' ')
    }
  }
  return null
}
;(async () => {
  const [t, r] = await Promise.all([traffic(), region()])
  const lines = []
  if (t) {
    lines.push(fmt(t.up + t.down))
    lines.push('↓ ' + fmt(t.down) + '   ↑ ' + fmt(t.up))
  } else {
    lines.push('流量读不到')
    lines.push('请开外部访问并填 token')
  }
  if (r) { lines.push(r.place); if (r.isp) lines.push(r.isp) }
  $done({ title: '流量用量', content: lines.join('\n'), icon: 'chart.bar.fill', backgroundColor: '#0C9DFA' })
})().catch(e => $done({ title: '流量用量', content: '脚本异常: ' + ((e && e.message) || e) }))
