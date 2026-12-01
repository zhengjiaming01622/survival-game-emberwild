[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/zhengjiaming01622/survival-game-emberwild/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/zhengjiaming01622/survival-game-emberwild/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

[Make the best survival game - make.fun bounty](https://make.fun/bounty/best-survival-game-20261130-2200)

# 余烬荒野 · Emberwild

2D 俯视生存游戏（make.fun 比赛 best-survival-game-20261130-2200 参赛作品）。

白天采集木材、石块和浆果，黄昏前建造篝火和木墙，夜里野狼来袭——待在篝火光圈内才能活到天亮。活过天数越多，狼群越大。

## 玩法

- **WASD / 方向键** —— 移动
- **按住 E** —— 采集树木 / 石块 / 浆果（靠近熄灭的篝火按 E 点燃，消耗 1 木材）
- **F** —— 吃浆果（+30 饥饿，+4 生命）
- **B / 1 / 2** —— 建造：篝火需要先制作套件（5木+3石），木墙需要 4 木；鼠标点击地面放置
- **M** —— 静音

饥饿随时间下降，归零后持续掉血；野狼白天远遁、黄昏出现、夜晚逼近攻击，篝火光圈内安全。篝火会烧掉木材（每 150 秒 1 木），没木材就会熄灭。

## 运行

纯静态文件，零网络请求（无外部图片、字体、音频、库）：

```sh
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000/game/index.html
```

## 技术

- 纯原生 Canvas 2D + ES modules，无外部库；美术全部程序绘制，音效全部 WebAudio 合成。
- `game/js/` 按职责拆分：`world.js` 世界生成、`player.js` 移动与采集、`daynight.js` 昼夜循环与光照、`inventory.js` 背包、`crafting.js` 建造、`enemies.js` 野狼、`hud.js` 界面、`audio.js` 合成音效、`main.js` 主循环。
- 截图用场景参数（真实渲染，只预设初始状态）：`?scene=day|dusk|night|morning`。

## 截图

- `screenshots/01-cover.png` —— 白天采集
- `screenshots/02-build.png` —— 黄昏篝火 + 木墙
- `screenshots/03-night.png` —— 夜晚，野狼在光圈外逼近
- `screenshots/04-morning.jpg` —— 第二天清晨，"你活过了第 1 夜！"

## 许可证

MIT（见 LICENSE）。
