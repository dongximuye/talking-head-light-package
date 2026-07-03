# 口播轻包装执行手册

## 工具优先级

开工前先说明美颜边界：

- 本 skill 不负责开启美颜。
- 如需美颜，使用者应先用剪映、CapCut、相机软件或其他美颜工具生成美颜底版。
- Codex/HyperFrames 负责字幕、裁切、标题、版式、提示卡、预览和渲染，不稳定负责磨皮、瘦脸、五官调整或美妆滤镜。
- 不要把亮度、对比度、饱和度调整说成美颜。

字幕来源优先级：

1. 用户已提供并确认过的 SRT/VTT/JSON。
2. 用户在审核台导出的字幕：优先在浏览器下载目录查找最新的 `reviewed-subtitles.srt` / `reviewed-subtitles.json`，复制到本次视频工作目录，再继续制作。不要因为工作目录里没有就说找不到。
3. 用户提供未审核字幕：先生成审核台，人工确认后再用。
4. 没有字幕：优先用 `hyperframes-media` 的 `npx hyperframes transcribe <video> --model small --language zh`。
5. 转写工具不可用：说明缺少转写能力，不能假装有字幕；请求用户提供字幕或安装/启用转写工具。

视频执行优先级：

1. 已通过版式可复用：先读 `references/approved-layouts.md`，看样张，替换文字。
2. 用户要求专门设计：先提醒返工风险，再用 video-spec-builder 的方式一次性确认关键需求。
3. 没有 HyperFrames：只能输出规格、字幕、预览设计说明，不能承诺渲染 MP4。

不要直接修改 skill 目录下的模板。先把 `assets/layout-blue-white/` 或 `assets/layout-warm-yellow/` 复制到本次视频的 HyperFrames 项目目录，再替换占位符和素材路径。

默认禁止打开 HyperFrames Studio：

- 不要默认运行 `npx hyperframes preview`，它会打开浏览器/Studio。
- 只有使用者明确说“打开 HyperFrames 界面/Studio/浏览器预览”时才运行 preview。
- 默认预览必须用 `npx hyperframes snapshot --at <times> --output previews` 生成 PNG 文件。
- `lint`、`validate`、`inspect`、`snapshot`、`render` 可以在后台运行，不应打断用户电脑界面。

## 建议文件结构

在原视频旁边建立专属工作目录：

```text
<video-folder>/
  source-or-beautified.mp4
  reviewed-subtitles.srt
  final.mp4
  <video-id>-work/
    review-workbench.html
    hyperframes-project/
      index.html
      assets/
      data/captions.js
      previews/
```

## 审核台

从 SRT 生成审核台：

```bash
node <skill>/scripts/create-review-workbench.mjs input.srt review-workbench.html
```

审核台必须支持：

- 查看完整原文和最终全文，方便按整体语义判断哪里要删。
- 直接修改字幕文本。
- 快速删除/恢复单句，以删除非正式内容、口水话、重复句或错误句。
- 搜索原文和修改稿。
- 显示保留、删除、改写数量。
- 导出差异报告，方便下次学习用户删改习惯。
- 自动本地保存编辑状态，避免刷新丢失。
- 导出 reviewed-subtitles.srt 或 JSON。

不要只生成一个普通表格。普通表格只能算 V0，不符合“剪气口人工审核”的最低可操作标准。

## 字幕进入 HyperFrames

```bash
node <skill>/scripts/srt-to-captions.mjs reviewed-subtitles.srt data/captions.js
node <skill>/scripts/compare-caption-source.mjs reviewed-subtitles.srt data/captions.js
node <skill>/scripts/audit-packaging-readiness.mjs reviewed-subtitles.srt data/captions.js index.html
```

一致性校验或成片前质量门不通过时，不允许进入预览或完整渲染。

字幕质量硬规则：

- SRT 里的人工换行必须保留到 `captions.js`，不要把多行字幕压回一行。
- 模板禁止按字数动态改变字幕字号。整条视频同一版式应使用统一字号，除非用户明确批准某个特殊字幕单独处理。
- 长字幕必须先按中文语义断行，不能交给程序按字数乱切。
- 一组字幕最多两行；如果两行仍过长，应拆 timing 或改短。
- 不要自动给单个词上高亮。高亮只在人工确认语义后使用，不能把“第一反应就是补课”切成“补课”孤立强调。

## 预览要求

生成方式：

```bash
npx hyperframes snapshot --at 1,8,20,45 --output previews
```

至少输出 3-4 张图：

- `preview-01-title.png`：标题和顶部身份。
- `preview-02-caption-heavy.png`：字幕较长或信息密集帧。
- `preview-03-card.png`：提示卡、人物介绍或 CTA 帧。
- `preview-04-late-normal.png`：后半段普通帧，防止只看特殊好帧。

预览自评必须回答：

- 第一眼能不能看懂主题？
- 顶部是否还空？
- 标题是否够大、字间距/行距是否舒服？
- 标题形式是否美观？禁止厚重黑色挤压阴影、老式立体艺术字、随意黄字和廉价光泽感。
- 字幕是否中偏下且不被平台 UI 遮挡？
- 高亮是否克制？
- 卡片是否挡人？
- 是否有错字或旧字幕回流？
- 是否存在不自然断句，例如把一个完整短语拆成“真正优秀爱 / 学习的孩子”或“很多父母第一反应 / 就是补课”？
- 同一组预览里的字幕字号是否完全一致？

如果标题形式不美观、字幕字号不一致、长句断行不自然、旧字幕回流、或高亮破坏语义，不能把预览交给用户确认；先修改，再重新出预览。

## 清理

先生成清理计划：

```bash
node <skill>/scripts/clean-plan.mjs <video-folder> <final-mp4-name>
```

只删除计划里的明显临时项。必须保留：

- 原视频。
- 优化/美颜底版。
- reviewed 字幕。
- 最终成稿。

删除前确认路径位于目标视频文件夹内，不能跨目录删除。
