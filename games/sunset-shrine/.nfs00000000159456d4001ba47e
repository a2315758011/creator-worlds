# 落日神殿 · 现状卡

- **一句话**：落日沙漠中的神殿探索场景——浑天仪缓缓转动，断柱大道通向大门，第一人称自由行走（WASD / 触屏摇杆）。
- **玩法**：探索拍照向，无目标无战斗；游玩模式无碰撞自由摄像机可按 conf-room 同类约定开启。
- **技术**：Three.js 0.161（本地 vendor）+ GLB 资产（Blender 5.2.5 无头程序化建模，bmesh + 顶点 AO + 程序化纹理，2.25MB）；落日天穹 shader、低角度暖阳 + 天幕补光、雾。
- **入口**：大厅 `games/sunset-shrine/` 挂载壳 → 本仓库 raw 地址。
- **构建**：`build/build.py`（需 /opt/blender），产物 `assets/sunset-shrine.glb`；运行时旋转节点 `Orrery_Assembly`（Ring0-2/Core/Hub）。
- **QA**：`qa/smoke_test.mjs`（playwright，4 镜头截图），本地服务 `python3 -m http.server 8377`。
- **已知限制**：沙箱无 Tripo 账号，AI 生资产环节由程序化建模替代；神殿门洞内为暗部无内景。
- **状态**：沙箱无头浏览器验收通过（2026-12-10），真机验收待用户。
