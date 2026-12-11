# 落日神殿 — 怪物与防御塔编号目录

> 适用游戏：本目录只对应 `creator-worlds/games/sunset-shrine/`。
> 入口：[`index.html`](https://raw.githubusercontent.com/a2315758011/creator-worlds/main/games/sunset-shrine/index.html)
> 资源目录：`games/sunset-shrine/assets/open/`
> 编号规则：`EN` = Enemy（怪物），`TW` = Tower（防御塔）。编号是本游戏资产的稳定识别码，不代表波次、等级或强度排序；后续新增资产只追加编号，不复用旧编号。

## 一、怪物编号

| 编号 | 游戏内名称/定位 | 实际模型 | 资源文件 | 出场规则 | 动画 |
| --- | --- | --- | --- | --- | --- |
| **EN-001** | 沙海异兽·蛛行者（侦察型） | Quaternius Spider | `enemy-spider.glb` | 普通怪物 `scout` 的随机外观之一 | 行走、攻击、跳跃、死亡 |
| **EN-002** | 沙海异兽·黏液体（侦察型） | Quaternius Slime | `enemy-slime.glb` | 普通怪物 `scout` 的随机外观之一 | 待机、奔跑、近战攻击、死亡 |
| **EN-003** | 远古兽人（重型） | Quaternius Orc | `enemy-orc.glb` | 重型怪物 `brute` | 待机、跑步、挥拳、受击、死亡 |

### 怪物使用说明

- **EN-001 与 EN-002 共用普通怪物数值类型 `scout`**：生命值 30、移动速度 3.0、攻击伤害 2、击杀奖励 6；每次生成时随机选择蜘蛛或史莱姆模型。
- **EN-003 对应重型怪物类型 `brute`**：生命值 90、移动速度 1.8、攻击伤害 5、击杀奖励 15；使用兽人模型。
- 因为 EN-001/EN-002 是同一数值类型的外观变体，波次配置中的 `scout` 数量指两者合计数量，不是每种各刷一遍。

## 二、防御塔编号

| 编号 | 游戏内名称 | 实际模型 | 资源文件 | 战斗定位 | 建造费用 |
| --- | --- | --- | --- | --- | ---: |
| **TW-001** | 守望速射塔 | Quaternius WatchTower SecondAge Level 3 | `tower-watchtower.glb` | 单体自动索敌、快速发射投射物 | 40 凝晶 |
| **TW-002** | 星辉神殿塔（冰霜塔） | Quaternius Temple SecondAge Level 3 | `tower-temple.glb` | 范围脉冲伤害，并减缓范围内敌人 | 60 凝晶 |

### 防御塔使用说明

- **TW-001 / rapid**：攻击范围 14，单次伤害 8，攻击间隔 0.5 秒；自动选择范围内最近的存活敌人并发射投射物。
- **TW-002 / frost**：攻击范围 9，单次伤害 4，攻击间隔 1.5 秒；范围内敌人受到伤害并被减速，触发冰霜脉冲。
- 建造预览（ghost）复用对应塔的正式模型，不使用独立占位几何体。

## 三、编号与代码映射

| 资产编号 | 代码类型/键 | 资源加载键 | 资源路径 |
| --- | --- | --- | --- |
| EN-001 | `scout` 外观变体 | `enemySpider` | `./assets/open/enemy-spider.glb` |
| EN-002 | `scout` 外观变体 | `enemySlime` | `./assets/open/enemy-slime.glb` |
| EN-003 | `brute` | `enemyOrc` | `./assets/open/enemy-orc.glb` |
| TW-001 | `rapid` | `towerRapid` | `./assets/open/tower-watchtower.glb` |
| TW-002 | `frost` | `towerFrost` | `./assets/open/tower-temple.glb` |

## 四、开源许可与维护

五个模型均按各自来源记录为 **CC0 1.0**，模型随游戏仓库本地分发，运行时不依赖第三方 CDN。完整来源、原始模型名、许可证据和校验值见 [ASSET_SOURCES.md](./ASSET_SOURCES.md) 与 [asset-manifest.json](./asset-manifest.json)。

维护约定：
1. 新增怪物使用下一个未占用的 `EN-xxx`；新增防御塔使用下一个未占用的 `TW-xxx`。
2. 新模型必须同步登记本目录、`asset-manifest.json` 和 `ASSET_SOURCES.md`。
3. 编号一经发布不因模型替换、改名或平衡调整而改变；如替换模型，在对应编号记录中更新模型映射和变更说明。
4. 本目录记录的是这款《落日神殿》的实际集成资产，不是整个 creator-worlds 仓库的通用编号表。
