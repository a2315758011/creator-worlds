# 落日神殿 · 现状卡

- **一句话**：落日沙漠中的第一人称守卫战——探索神殿大道，开启守卫战后抵御 5 波沙潮，自由建造防御塔守护神殿核心。
- **玩法**：探索模式自由行走（WASD / 触屏摇杆）；点「开始守卫战」进入战斗：怪物从南侧 3 个刷怪点向神殿核心推进并攻击，核心血量归零判负、撑过 5 波判胜。英雄混合控制：准星指向射程内敌人自动开火 + Q「日耀爆发」范围伤害减速；B 进入建造模式，消耗凝晶在地面自由放置速射塔（单体追踪弹）/ 冰霜塔（范围脉冲减速），放置校验占地与通路（网格 BFS，防堵死刷怪点/自己）。
- **技术**：Three.js 0.161（本地 vendor）+ GLB 资产（Blender 5.2.5 无头程序化建模，2.25MB）；代码拆分 `src/`（core/combat/entities/systems/ui/data），全部数值集中 `src/data/config.js`；落日天穹 shader、低角度暖阳 + 天幕补光、雾。
- **入口**：大厅 `games/sunset-shrine/` 挂载壳 → 本仓库 raw 地址。
- **构建**：`build/build.py`（需 /opt/blender），产物 `assets/sunset-shrine.glb`；运行时旋转节点 `Orrery_Assembly`（Ring0-2/Core/Hub）。
- **QA**：`qa/smoke_test.mjs`（playwright，8 镜头：探索 4 + 战斗 4，含 8 倍速快进模拟），本地服务 `python3 -m http.server 8377`；`window.__SHRINE__` 钩子保留（setView + debug：startBattle/restart/state/give/toggleBuild/placeTower）。
- **已知限制**：沙箱无 Tripo 账号，AI 生资产环节由程序化建模替代；神殿门洞内为暗部无内景；敌人为低模几何体（后续替换正式资产）；门前列双塔+普攻可无损清第 1 波，数值待调优。
- **状态**：阶段1战斗壳沙箱无头验收通过（2026-12-11），真机验收待用户；下一步按路线图推进阶段1后续步骤（肉鸽强化/装备等）。
