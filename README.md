# 火纹作战手册

《火焰之纹章 万缕千丝 / 万紫千红》困难经典中文攻略。网页使用游戏内日期。

- [赛奥朵拉篇 · 逐日行动表](https://diw1.github.io/fire-emblem-guide/theodora/) 依游戏章节和日期列出主战、赠礼、交涉、战备和外传。
- [第 8 章名声 8 · 第 9 章已备齐，7/1 待交](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=8&fame=8&team=dadao&done=a8,b8,u8,u11&ready=9) 在下方进度基础上，首次打开至少记洛卡 35、柯夏鲁雀鳝 10。更高库存与手动修正保留。日程与战备页按缺口安排第 10、11 章，7/1 实际交付再勾选。
- [第 8 章、名声 8 · 大刀与努佐](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=8&fame=8&team=dadao&done=a8,b8,u8,u11) 将第八章两项战备和两名天翼兵合入本机记录。保留已经走到的更晚日期和更高名声。普通入口不会自动勾选。
- [第八章净化剑来源](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=8&team=dadao#swords89) · [第九章逐周路线与限期任务](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=9&team=dadao#c9) · [第 8、9 章 A4 勾选表](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-89.pdf) 共三页，62 个复选框和一组密信去向单选。
- [第 7 章、名声 6 · 今日行动](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=7&fame=6) 沿用本机选定的阵容。同章保留所选日期，跨章从 4/21 开始。
- [第七章的回城日与风弓](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=7&fame=6#c7) 和[第八章的大回廊与密信](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=8#c8)。[三页 A4 勾选表](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-78.pdf) 有 50 个勾选框和一项交信记录。
- [第 5 章、名声 2 · 提前招大刀](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=5&fame=2&team=dadao) 保留莉利安与努佐。也可切换为[大刀和皮特鲁都早招](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=5&fame=2&team=early)。
- [战备、军团兵和服装](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=5&fame=2) 按章查 14 项材料、29 处招兵点和第 5–8 章限时活动。可[下载两页可勾选版](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-field.pdf)。
- [女王线 · 十四人作战手册](https://diw1.github.io/fire-emblem-guide/theodora/guide.html) 包含十四人转职、出击队、三十人补招条件和扩充票清单，也可[下载五页 PDF](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-14.pdf)。
- [凯伊篇 · 收尾培养](https://diw1.github.io/fire-emblem-guide/) 适合第一条路线临近结束时核对主力、轮换与职业投入。原有章节链接保持不变。

## 女王线日程

前三章按剧情推进。第 4 至 12 章可以选自由行动日。填入名声与女王的数字支援等级后，页面会调整提示。未填名声时按建议章节排列。下一节点包含近期周日、生日、限时事件及主战前检查。

日程与同站作战手册共用部分勾选。记录保存在浏览器的本地存储中，不读取存档、不跨设备同步。打开无参数地址可继续上次选择，分享指定位置时用 `?date=ch2`、`?date=03-08` 或 `?date=war`。分享链接不带勾选数据。

## 切换阵容与计算缺口

逐日表的「十四人阵容」可选择提前招大刀、皮特鲁、两人都换或保留原阵容。换人保留各自的首礼、支援、入队和委托进度。原招募大表和五页 PDF 展示原阵容。定位章节会优先恢复同章节的已选日期，指定日期则跳到当天。

战备页输入库存，在实际交付后勾选该项。第 7 至 9 章分别显示本章战备加主战的预估和历章战备的汇总，两种口径有重叠。交付后按游戏更新当前名声和升级差额。招募和强化如果用掉同类材料，记得更新剩余库存。第 8、9 章在日程中记录密信交给谁，第 10、11 章会按所选分支提醒。PDF 进度单独保存在文件里。

## 本地预览

使用 Node.js 20 或更新版本，无第三方运行时依赖。

```sh
node scripts/validate.mjs
node scripts/serve.mjs
```

打开 [预览首页](http://127.0.0.1:4187/) 或 [女王线日程](http://127.0.0.1:4187/theodora/)。

## 发布与维护

推送到 main 后，仓库现有的 Pages 工作流会先运行校验，再发布 dist 目录。也可以手动运行 Deploy guide to GitHub Pages。

- `dist/index.html` 和 `dist/styles.css` 保留凯伊篇。
- `dist/theodora/route.mjs` 记录人物、日期、招募条件与战备数据。
- `dist/theodora/app.mjs` 管理当日任务和本地进度。静态时间表和作战手册可在关闭脚本时阅读。
- `scripts/validate.mjs` 校验链接、可发布文件、章节与日期、出击名单和部分事件条件。

本项目为非官方攻略，与 Nintendo 或 Intelligent Systems 无关联。各页保留资料链接，招募目标章节与配队为攻略建议。未包含游戏文件和游戏原图。
