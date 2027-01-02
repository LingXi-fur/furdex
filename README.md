<div align="center">

<img src="./public/favicon.svg" width="84" height="84" alt="FurDex Logo" />

# 🃏 FurDex · 兽设 3D 镭射集换闪卡工坊

**免费 · 开源 · 100% 浏览器本地运行的 Furry 兽设 3D 全息双面集换闪卡 (TCG) 生成器**

[![Live App](https://img.shields.io/badge/🌐_在线捏3D闪卡-lingxi--fur.github.io%2Ffurdex-f59e0b?style=for-the-badge)](https://lingxi-fur.github.io/furdex/)
[![GitHub Release](https://img.shields.io/github/v/release/LingXi-fur/furdex?style=for-the-badge&color=059669)](https://github.com/LingXi-fur/furdex/releases)
[![Unit Tests](https://img.shields.io/badge/Tests-Vitest-10b981?style=for-the-badge&logo=vitest&logoColor=white)](#%E6%9C%AC%E5%9C%B0%E5%BC%80%E5%8F%91)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb?style=for-the-badge)](./LICENSE)

[简体中文](./README.md) · [English](./README_EN.md) · [💬 晒卡与交换区 Discussions](https://github.com/LingXi-fur/furdex/discussions) · [💡 许愿新卡框 / 反馈 Bug](https://github.com/LingXi-fur/furdex/issues/new/choose)

</div>

---

## v1.2 交换、备份和混合拼版

- **从新卡或[兽设联动页](https://lingxi-fur.github.io/studio/)开始**。初始卡面由浏览器直接绘制，独立编号，留空毛装师、摄影、联络方式和活动；也可从兽设联动页带着昵称、物种、嘴型与 5 色矢量立绘直接进入 3D 闪卡。点示例才加载该张照片。切到示例或新卡后，可以切回上一张编辑稿。切卡后分享联系方式需要重新勾选。

- 收一张卡，再选「另存为新卡」可保留不同版本。勾选卡片可按顺序导出，未勾选时交换和备份范围为整册。
- **分享给别人**时，链接和交换文件默认隐藏社媒账号，保留装师与摄影署名。链接和交换文件分别勾选是否带账号，交换后或更改选卡范围后会重置。自传插画会替换成默认图案。请确认其他文字也适合公开。
- **给自己备份**时，选「含图备份」。保留社媒账号和本地缩放后的插画（最长边 1440 px），每个文件不超过 16 MB，最多 500 张。浏览器只自动保存文字和预设图案，刷新前请先备份。插画备份不能代替原图。
- **导入**兼容旧图鉴文件。先查看数量和样例，再仅追加不同 ID 的卡片，或替换整册。下次修改图鉴前可以撤销。
- **混合拼版**按勾选顺序排 1–9 张不同的卡。保持顺序，分别下载正面和对位背面。单张卡背、同卡 A4 和混合 A4 导出的社媒栏默认留空，勾选仅对下一次对应的背面导出生效。编辑预览和私人备份仍会保留填写的账号。请将图片按 210 × 297 mm 放置，选双面长边翻转，先试印一张校准设备边距。

## ✨ 为什么毛毛和毛摄都会爱上它？

- 🌈 **真实 3D 鼠标倾斜彩虹镭射反光**：移动光标即可实时欣赏 `UR 极光棱镜 / SSR 鎏金全息 / CYBER 赛博霓虹 / PASTEL 樱花甜心 / OBSIDIAN 黑金典藏 / MECHA 赛博机甲 / WAFU 和风鎏金 / AURORA 极光冰晶` **8 套**实体级闪卡反光效果！
- 🔄 **3D 180° 双面翻转档案**：点击卡片直接翻面！正面是立绘 + 2 个自定义兽圈专属技能；背面是 **六维 RPG 能力雷达图**（毛茸茸度 / 出片率 / 社牛值 / 耐热体力 / 好rua度 / 整活指数）+ 装师/摄影署名与**返图社媒认领栏**！
- 🧬 **没画稿也能玩 · 兽设基因融合抽卡机**：任选 10 大物种中的 2 种（狐 / 狼 / 龙 / 鲨 / 猫 / 兔 / 雪豹 / 柴犬 / 鹿 / 枭），一键融合抽取限定 SSR/UR 混合兽设闪卡与搞笑兽聚技能！
- 🖨️ **精确 300 DPI 标准实体闪卡 PNG 导出**：一键导出正面与背面 `744×1039px`（精确对应 **`63×88mm`** 宝可梦/游戏王实体闪卡规格），直接送印淘宝逆向 UV 镭射兽聚无料卡，或直接拖进 [**FurKit · 无料拼版**](https://lingxi-fur.github.io/furkit/#furprint) A4 打印！
- 🎬 **纯前端录制 3 秒「3D 镭射扫光动图视频 (WebM)」**：无需安装剪辑软件或 FFmpeg，浏览器直接录制丝滑扫光动图发朋友圈 / B站 / 小红书！
- 🔗 **免登录 3D 赏卡分享链接 & 本地集换图鉴册 (Binder)**：一键复制 `?view=1#c=...` 全屏 3D 展台链接分享给同好，还能在本地图鉴册收藏、导入/导出 JSON 与朋友换卡！

---

## 🛠️ 本地开发

```bash
git clone https://github.com/LingXi-fur/furdex.git
cd furdex
npm install
npm run dev
npm test
npm run build
```

---

## 🐾 LingXi Furry 开源工具站

更多免费、免登录、本地运行的 Furry 工具（共 11 个项目与[兽设联动页](https://lingxi-fur.github.io/studio/)）已收录在 [**LingXi Furry 总站 →**](https://lingxi-fur.github.io/)

- **🐾 [FurKit · 毛毛工具箱 (12 合 1)](https://lingxi-fur.github.io/furkit/)** — 现场短码选片返图、画框防盗、约稿排单、兽聚日程与 A4 无料拼版
- **🎞️ [PawSnap · 复古 CCD 拍立得 & 人生四格](https://lingxi-fur.github.io/pawsnap/)** — 逐格调构图保留毛耳尾巴，单张 / 长条 / 四宫格无水印导出
- **🎙️ [PawTuber · 毛爪直播桌宠](https://lingxi-fur.github.io/pawtuber/)** — 8 物种矢量捏脸与独立嘴型、OBS 透明底挂件与 6 表情贴纸包

基于 [MIT License](./LICENSE) 开源，欢迎点个 **⭐ Star** 并来 [Discussions](https://github.com/LingXi-fur/furdex/discussions) 晒出你的限定闪卡！
