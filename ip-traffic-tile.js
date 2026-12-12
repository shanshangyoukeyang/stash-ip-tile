// Stash Tile · 出口地区 / 流量 / 速度
// 适用：Stash iOS / tvOS / macOS 5.0+（用到 $httpAPI、$utils、顶层 await 的 Promise 写法）
// 地区查询走代理（当前策略组），流量/速度走本地控制 API（不经过代理、无需密钥）

const CACHE_KEY = 'ip-tile-region-v3'
const REGION_TTL = 600 // 地区信息缓存 10 分钟，速度每次刷新都取

function fmtBytes(n) {
  n = Number(n)
  if (!isFinite(n) || n <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++ }
  const s = i === 0 ? n.toFixed(0) : (n >= 100 ? n.toFixed(0) : n.toFixed(1))
  return s + ' ' + units[i]
}
function fmtSpeed(n) { return fmtBytes(n) + '/s' }
function flagEmoji(cc) {
  if (!cc || cc.length !== 2) return ''
  return cc.toUpperCase().split('').map(c => String.fromCodePoint(127397 + c.charCodeAt(0))).join('')
}

function httpGet(url, timeout) {
  return new Promise(resolve => {
    try {
      $httpClient.get({ url, timeout: timeout || 4 }, (err, resp, data) => {
        resolve(!err && data ? data : null)
      })
    } catch (e) { resolve(null) }
  })
}

// $httpAPI 同时支持 Promise 与 callback，这里统一成 Promise
let apiError = ''
function normalizeApi(v) {
  if (typeof v === 'string') { try { v = JSON.parse(v) } catch (e) { return null } }
  if (v && typeof v === 'object' && v.data && typeof v.data === 'object') v = v.data
  return v && typeof v === 'object' ? v : null
}
function apiGet(path) {
  return new Promise(resolve => {
    let settled = false
    const done = v => { if (!settled) { settled = true; resolve(normalizeApi(v)) } }
    const fail = e => { apiError = String((e && e.message) || e || 'no response'); done(null) }
    try {
      if (typeof $httpAPI === 'undefined') {
        // Tile context may not inject $httpAPI: fall back to local external-control API.
        // Optional argument: port=9090&token=YOUR_KEY (fill locally, never commit token)
        let port = '9090', token = ''
        try {
          const a = typeof $argument !== 'undefined' ? String($argument || '') : ''
          a.split('&').forEach(kv => { const [k, v] = kv.split('='); if (k === 'port') port = v; if (k === 'token') token = decodeURIComponent(v || '') })
        } catch (e) {}
        const headers = token ? { Authorization: 'Bearer ' + token } : {}
        $httpClient.get({ url: 'http://127.0.0.1:' + port + path, headers, timeout: 3 }, (err, resp, data) => {
          if (err || !data) fail('open external access 9090'); else done(data)
        })
        setTimeout(() => { if (!settled) fail('open external access 9090') }, 3500)
        return
      }
      const r = $httpAPI('GET', path, (err, result) => err ? fail(err) : done(result))
      if (r && typeof r.then === 'function') r.then(done).catch(fail)
      setTimeout(() => { if (!settled) fail('timeout') }, 3000)
    } catch (e) { fail(e) }
  })
}

// 取流量/速度：优先 /traffic（Clash 兼容），兜底 /stash/speed；字段自动归一化
function pick(obj, keys) {
  for (const k of keys) if (obj && obj[k] != null) return Number(obj[k]) || 0
  return 0
}
async function getTraffic() {
  let t = await apiGet('/traffic')
  let norm = t && {
    up: pick(t, ['up', 'uploadSpeed', 'upload']),
    down: pick(t, ['down', 'downloadSpeed', 'download']),
    total_up: pick(t, ['upTotal', 'total_up', 'totalUp', 'uploadTotal']),
    total_down: pick(t, ['downTotal', 'total_down', 'totalDown', 'downloadTotal'])
  }
  // 若 /traffic 无有效数据，尝试 Stash 扩展端点
  if (!norm || (!norm.up && !norm.down && !norm.total_up && !norm.total_down)) {
    const s = await apiGet('/stash/speed')
    if (s) {
      norm = {
        up: pick(s, ['up', 'uploadSpeed', 'upload', 'speedUp']),
        down: pick(s, ['down', 'downloadSpeed', 'download', 'speedDown']),
        total_up: pick(s, ['upTotal', 'total_up', 'totalUp', 'uploadTotal', 'totalUpload']),
        total_down: pick(s, ['downTotal', 'total_down', 'totalDown', 'downloadTotal', 'totalDownload'])
      }
    }
  }
  if (!norm || (!norm.total_up && !norm.total_down)) {
    const c = await apiGet('/connections')
    if (c) {
      norm = norm || { up: 0, down: 0, total_up: 0, total_down: 0 }
      norm.total_up = norm.total_up || pick(c, ['uploadTotal', 'upTotal'])
      norm.total_down = norm.total_down || pick(c, ['downloadTotal', 'downTotal'])
    }
  }
  return norm
}

async function getRegion() {
  try {
    const raw = $persistentStore.read(CACHE_KEY)
    if (raw) {
      const c = JSON.parse(raw)
      if (Date.now() - c.t < REGION_TTL * 1000) return c.d
    }
  } catch (e) {}

  let d = null
  const data = await httpGet('https://ipwho.is/')
  if (data) {
    try {
      const j = JSON.parse(data)
      if (j.success !== false) {
        d = {
          flag: (j.flag && j.flag.emoji) ? j.flag.emoji + ' ' : flagEmoji(j.country_code),
          country: j.country || '',
          city: j.city || '',
          isp: (j.connection && (j.connection.isp || j.connection.org)) || '',
          asn: (j.connection && j.connection.asn) ? 'AS' + j.connection.asn : ''
        }
      }
    } catch (e) {}
  }

  if (!d) {
    const ipData = await httpGet('https://api.ipify.org')
    if (ipData) {
      const ip = ipData.trim()
      const cc = (typeof $utils !== 'undefined' && $utils.geoip) ? $utils.geoip(ip) : null
      d = { flag: flagEmoji(cc), country: cc || ip, city: '', isp: '', asn: '' }
    }
  }

  if (d) {
    try { $persistentStore.write(JSON.stringify({ t: Date.now(), d }), CACHE_KEY) } catch (e) {}
  }
  return d
}

async function main() {
  const [region, traffic] = await Promise.all([getRegion(), getTraffic()])

  // 地区行：国旗 + 国家/地区 + 城市；运营商有则附在行尾
  let regionLine = '🌐 地区获取失败'
  if (region) {
    const place = [region.country, region.city].filter(Boolean).join(' · ')
    const isp = [region.isp, region.asn].filter(Boolean).join(' ')
    regionLine = (region.flag || '') + place + (isp ? '\n' + isp : '')
  }

  // 速度行 + 累计流量行
  let speedLine = '↑ —   ↓ — 速度不可用'
  let totalLine = '已用 —' + (apiError ? ' (' + apiError + ')' : '')
  if (traffic) {
    const up = Number(traffic.up) || 0
    const down = Number(traffic.down) || 0
    const tu = Number(traffic.total_up) || 0
    const td = Number(traffic.total_down) || 0
    speedLine = '↓ ' + fmtBytes(td) + '  ↑ ' + fmtBytes(tu)
    totalLine = '已用 ' + fmtBytes(tu + td) + '  (↓' + fmtSpeed(down) + ' ↑' + fmtSpeed(up) + ')'
  }

  const lines = [regionLine, speedLine, totalLine].filter(Boolean)

  $done({
    title: '出口 · 流量',
    content: lines.join('\n'),
    icon: 'globe.asia.australia.fill',
    backgroundColor: '#0C9DFA'
  })
}

// 兜底：无论内部是否抛错，都必须在结束时调用 $done 释放资源
main().catch(e => {
  $done({ title: '出口 · 流量', content: '脚本异常: ' + (e && e.message ? e.message : e) })
})
