# 火纹作战手册

《火焰之纹章 万缕千丝 / 万紫千红》困难经典中文攻略。网页使用游戏内日期。

- [赛奥朵拉篇 · 逐日行动表](https://diw1.github.io/fire-emblem-guide/theodora/) 依游戏章节和日期列出主战、赠礼、交涉、战备和外传。
- [第 5 章、名声 2 · 提前招大刀](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=5&fame=2&team=dadao) 保留莉利安与努佐。也可切换为[大刀和皮特鲁都早招](https://diw1.github.io/fire-emblem-guide/theodora/?chapter=5&fame=2&team=early)。
- [战备、军团兵和服装](https://diw1.github.io/fire-emblem-guide/theodora/supply.html?chapter=5&fame=2) 按章查 14 项材料、29 处招兵点和两章限时活动。可[下载两页可勾选版](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-field.pdf)。
- [女王线 · 十四人作战手册](https://diw1.github.io/fire-emblem-guide/theodora/guide.html) 包含十四人转职、出击队、三十人补招条件和扩充票清单，也可[下载五页 PDF](https://diw1.github.io/fire-emblem-guide/theodora/Theodora-14.pdf)。
- [凯伊篇 · 收尾培养](https://diw1.github.io/fire-emblem-guide/) 适合第一条路线临近结束时核对主力、轮换与职业投入。原有章节链接保持不变。

## 女王线日程

前三章按剧情推进。第 4 至 12 章可以选自由行动日。填入名声与女王的数字支援等级后，页面会调整提示。未填名声时按建议章节排列。下一节点包含近期周日、生日、限时事件及主战前检查。

日程与同站作战手册共用部分勾选。记录保存在浏览器的本地存储中，不读取存档、不跨设备同步。打开无参数地址可继续上次选择，分享指定位置时用 `?date=ch2`、`?date=03-08` 或 `?date=war`。分享链接不带勾选数据。

## 切换阵容与计算缺口

逐日表的「十四人阵容」可选择提前招大刀、皮特鲁、两人都换或保留原阵容。换人保留各自的首礼、支援、入队和委托进度。原招募大表和五页 PDF 展示原阵容。定位章节会优先恢复同章节的已选日期，指定日期则跳到当天。

战备页输入库存，在实际交付后勾选该项。升级估计只计算已开放且未勾的任务，名声需按游戏情况手动更新。招募和强化如果用掉同类材料，记得更新剩余库存。PDF 进度单独保存在文件里。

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
