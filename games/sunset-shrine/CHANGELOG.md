# 落日神殿 · 改动账本

> 规则：任何 AI 改动本目录前先读本账本与 GAME.md，改完必须记账（日期 | 谁改 | 分类 | 一句话）。

| 日期 | 谁改 | 分类 | 说明 |
| --- | --- | --- | --- |
| 2026-12-10 | 灵光 | 新增 | 按「Top 19 · 3D Web」视频方案实测：概念图定调 → 无头 Blender 程序化建模（bmesh+顶点AO+程序化纹理）→ GLB → Three.js 第一人称场景，含浑天仪动画、碰撞、移动端摇杆；沙箱无 Tripo 账号，AI 生资产环节用 Blender 程序化建模替代 |
| 2026-12-10 | 灵光 | 修复 | 地面纹理块状格改 fbm+blur2d 平滑；石墙纹理减块状感；天幕补光 0.85→1.05 |
| 2026-12-10 | 灵光 | 依赖 | three@0.161.0 及 GLTFLoader、draco 全部本地 vendor，CDN 只兜底（遵循 game-worlds 铁律） |
| 2026-12-10 | 灵光 | 验收 | 无头浏览器冒烟测试 4 镜头通过，console 报错 0，GLB 2.25MB（预算 6MB），截图存 qa/ |
| 2026-12-10 | 灵光 | 修复 | 用户真机经大厅挂载卡加载：相对路径在大厅域名 404。定案 vendor/utils/assets 同步副本入 game-worlds（raw MIME 挡 ES module、jsdelivr gh 不稳），源码仍以本目录为正本，改 vendor/资产后需同步副本并记两边账本 |
| 2026-12-11 | 灵光 | 新内容 | 阶段1·第一人称战斗壳：index.html 拆为 src/（core/combat/entities/systems/ui/data），数值集中 src/data/config.js；新增怪物波次（3 刷怪点→神殿核心，5 波沙蝎兵/石像卫）、核心血量与胜负结算、英雄自动普攻（准星索敌）+手动技能「日耀爆发」（范围伤害+减速，Q/按钮）、自由建造（速射塔/冰霜塔，占地+通路 BFS 校验，塔体阻挡敌人与玩家）、HUD（核心血条/波次/凝晶/技能冷却/建造栏）与重开；保留原探索体验、加载流程与 __SHRINE__ 钩子（新增 debug 接口） |
| 2026-12-11 | 灵光 | 验收 | 冒烟测试扩为 8 镜头（探索 4 + 战斗 4：波次/建造幽灵/塔+技能/失败结算），playwright 无头 0 console 报错；快进模拟（8 倍速）验证击杀计数、波次推进、核心受击与失败判定；已知待调优：门前列双塔+普攻可无损清第 1 波，数值偏宽松 |
| 2026-12-11 | 灵光 | 修复 | 阶段1拆 src/ 后 game-worlds 挂载副本漏同步 src/，大厅入口卡加载页；已补同步并本地验证通过。raw 直链仍受 text/plain MIME 限制不能直接运行，入口以大厅为准 |
| 2026-12-11 | ChatGPT | 美术资源替换 | 接入 Quaternius CC0 的 2 座防御塔与蜘蛛/史莱姆/兽人 3 种骨骼怪物；本地捆绑 GLB、动画独立克隆、死亡动作与真实模型建造预览；桌面/手机浏览器集成验收通过 || 2026-12-12 | 灵光 | 优化 | 首次加载提速：6 个 GLB 全部 Draco 压缩（3.9MB→1.0MB，主场景 2.2MB→372KB，节点/网格数与 Orrery_Assembly 校验一致）；补 vendor/DRACOLoader.js（three@0.187 配套），GLTFLoader 统一挂 Draco 解码；进游戏只等主场景，塔/怪 5 个模型改后台补载，开战/建造前 await 就绪；加载进度条改真实进度。本地实测首屏 4.4MB→2.6MB、3.5s→2.9s（快网），弱网收益更大；冒烟测试 8 镜头通过 0 报错 |
| 2026-12-12 | 灵光 | 新内容 | 接入 Quaternius Ultimate Monsters 怪物包：40 只 CC0 怪物（Draco 压缩、各 14 段动画，共 7.7MB）打包进 assets/open/um/，正本入 game-assets 中央仓库（packs/quaternius-ultimate-monsters）；asset-library 新增 UM_CATALOG 与后台补载（本地优先、jsDelivr/raw 兜底，并发 4、单只失败跳过），敌人生成时按 scout/brute 分池随机选用已就绪外观，不阻塞首屏与交互；ASSET_SOURCES/asset-manifest 登记；冒烟测试 8 镜头 0 报错，战斗实测 Dino/Hywirl/Ninja 等正常出场 |
| 2026-12-14 | 灵光 | 新功能 | 新增帧率读数（fpsChip）：滚动 FPS、近30秒最低帧率与卡顿计数，按30帧基线绿/黄/红变色，点击收起/展开（偏好存 localStorage），切后台不计；调试钩子新增 debug.fps()；冒烟测试补帧率通路断言，快进模拟改轮询等待消除无头低帧导致的波次断言波动；8镜头冒烟 0 报错 |
| 2026-12-14 | 灵光 | 修复 | 用户真机反馈横移左右反了（按左走右）：player.js 右向量 _right 符号写反（取了 fwd.z/-fwd.x，实为左向量），改为 -fwd.z/fwd.x；键盘与触屏摇杆共用该向量一并修复。无头实测按D向世界+X、按A向-X，8镜头冒烟0报错；已同步 game-worlds 挂载副本 |
