# 流量用量 Tile

Stash 首页 Tile，文字版显示今日流量、代理/直连拆分和当前节点地址（中文），样子接近 Stash 自带的流量用量卡片。

![效果图](screenshot.png)

显示内容：

- 今日流量总量
- 今日代理 / 直连拆分
- 节点所在国家、城市

## 直接取用

1. 在 Stash 设置 → 外部访问 → 开启「启用外部控制」，设置一个 API 密钥，记下控制端口（默认 9090）。
2. 点链接导入覆写：https://link.stash.ws/install-override/raw.githubusercontent.com/shanshangyoukeyang/stash-ip-tile/main/traffic-local.stoverride
3. 打开覆写编辑，把 `argument: 'port=9090&token='` 里 `token=` 后面填上你的 API 密钥；端口不是 9090 就一起改 `port`。
4. 回 Stash 首页，刷新 Tile 即可，每 15 秒自动更新。token 填一次后脚本会存入持久存储，覆写远程更新清掉 argument 也不会丢，不用重复填。

> API 密钥只填在你自己设备本地，不要提交到 GitHub，也不要分享给别人。填了密钥的覆写文件也不要导出分享，等于把密钥给人。

## 安全提醒

- 外部控制（9090）开在局域网，拿到 API 密钥的人能控制你的 Stash，密钥要用长随机串，不要截图发人。
- 不需要局域网共享代理的话，关掉「允许外部访问」（7890），只留「启用外部控制」。
- 脚本从 GitHub 自动更新，给 GitHub 账号开双重验证。

## 说明

- 流量数字是今天的口径，含代理 / 直连拆分，来自 Stash 5.1 流量统计接口 `/traffic/history?step=hour`，脚本把每小时数据存下来按本地零点累积；刚装时只有最近10小时，跑满一天后与原生卡片一致。
- Tile 只能显示纯文字，没有进度条和今天/本月/上月切换，那是 Stash 原生卡片才有的样子。
- 流量数据走本机外部控制接口 `127.0.0.1:9090` 读取，不经过代理；节点地址通过当前代理查询出口 IP 得到。
- 适用于 Stash 5.1.0 实测通过。

## 文件

- `traffic-local.stoverride`：覆写文件，导入这个
- `traffic-local-tile.js`：Tile 脚本
- `traffic-usage.stoverride` / `traffic-usage-tile.js`：上一版（累计口径），保留备查
- `ip-traffic.stoverride` / `ip-traffic-tile.js`：旧版，保留备查
