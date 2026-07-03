---
name: talking-head-light-package
description: Create a 9:16 lightly packaged Chinese talking-head short video from a user-provided single-speaker source video, with Codex generating/reviewing subtitles when needed. Use when the user asks for 口播轻包装, 视频号成稿, 剪气口审核, 字幕包装, 标题常驻, 根据视频内容专门设计, HyperFrames preview/render workflow, or reusable 黄浩明口播版式.
---

# 口播轻包装视频

## Boundaries

This skill covers:

- Breath-cut transcript review workflow with human approval.
- Subtitle generation or subtitle-file cleanup from the user-provided video.
- Subtitle correction, simplified Chinese cleanup, and subtitle segmentation.
- Layout design for one-person face-camera or seated lecture videos.
- Preview images before full render.
- HyperFrames project setup, validation, preview, full render, and final cleanup.
- Reusable layout selection from approved local examples.

This skill does not cover:

- Enabling beauty filters, skin retouching, face reshaping, or Jianying/CapCut beauty presets.
- Publishing to 视频号 or any platform.
- Inventing speaker identity, claims, data, or endorsements.

At the start of a talking-head video task, proactively tell the user: this skill does not enable beauty filters. If beauty treatment is needed, the user should first create a beautified base clip in Jianying/CapCut/camera software/another beauty tool, then provide that clip for subtitle, layout, preview, and HyperFrames rendering.

Why: Codex and HyperFrames are reliable for composition, cropping, captions, title cards, overlays, and rendering. They are not a stable face-beauty engine for skin smoothing, face reshaping, makeup, or camera-level beauty presets. Do not describe brightness/contrast adjustments as beauty work.

## Companion Skills And Tools

When available, load these skills for execution details:

- `video-spec-builder`: use for custom design intake, unclear audience/platform/title/packaging choices, or when the user says “根据内容专门设计”.
- `hyperframes`, `hyperframes-cli`: use for composition authoring, static snapshots, inspect, and render. This skill overrides the generic CLI workflow: do not run `npx hyperframes preview` unless the user explicitly asks to open Studio.
- `hyperframes-media`: use when no subtitle file exists and the source video must be transcribed.

If a companion skill is not installed, continue with this skill's workflow and say what is missing. Do not pretend a missing renderer or transcriber is available.

Read `references/execution-playbook.md` before building a project from scratch or doing cleanup.

## Stage Gate

Separate transcript review from video packaging.

- Transcript/subtitle review stage: do not create a HyperFrames project, do not run `npx hyperframes init`, `preview`, `inspect`, or `render`, and do not open HyperFrames Studio/browser.
- It is OK to open the local HTML review workbench in a browser, because it is only for text review.
- Enter HyperFrames only after the user has exported/confirmed the reviewed subtitle and explicitly says to proceed to layout preview or final packaging.
- `npx hyperframes preview` opens a Studio/browser window by default. Do not use it as the default preview method. Use `npx hyperframes snapshot --at <times> --output previews` for preview images. Ask the user before opening HyperFrames Studio.

## Required Workflow

1. Keep files beside the source video. For each source clip, create a dedicated working folder next to it. Do not put final video assets in the department shell directory.
2. Locate the current base video. The user only needs to provide the video material. If no subtitle file exists, transcribe it first. Preferred command: `npx hyperframes transcribe <video> --model small --language zh`.
3. Create a full-text review workbench before cutting breath gaps or correcting text. If starting from SRT, run `node <skill>/scripts/create-review-workbench.mjs <input.srt> <workbench.html>`.
4. Stop here until the user confirms the reviewed subtitle. Do not start HyperFrames while the user is still editing the workbench.
5. Treat the reviewed transcript/subtitle as the single source of truth. Before rendering, compare the HyperFrames caption data against the reviewed subtitle and check for old wording returning. If the user says they exported from the review workbench, first search the browser download directory for the newest `reviewed-subtitles.srt` or `reviewed-subtitles.json`; do not assume export failed just because the working folder is empty.
6. If the user asks Codex to design a custom layout based on the video content rather than reuse an approved layout, warn clearly: free design has much higher uncertainty and will likely need several preview revisions. Then use video-spec-builder to confirm the rough creative direction before visual execution.
7. Build or update a HyperFrames composition at `1080 x 1920`, 30fps. Use a muted video element plus a separate audio element from the same source video.
8. Generate static preview frames first with `npx hyperframes snapshot --at <times> --output previews`. Include at least one title frame, one subtitle-heavy frame, and one card/person-intro frame if cards exist. Do not run `npx hyperframes preview` for this.
9. Do not render the full MP4 until the preview passes title, headroom, subtitle, card, and overall attractiveness checks. If the user explicitly says an existing layout is already qualified, rendering may proceed directly.
10. After full render, inspect multiple frames, not a single good frame. Verify dimensions, audio, title persistence, subtitle safe zone, reviewed wording, and card occlusion.
11. After the user confirms the final draft, generate a cleanup plan with `node <skill>/scripts/clean-plan.mjs <video-folder> <final-mp4-name>`, review the plan, then delete only obsolete renders, temporary HyperFrames projects, preview frames, and workbenches. Never delete the source video, beautified base, reviewed subtitle, or final MP4 unless explicitly asked.

## Custom Design Intake

When custom design is requested, ask a compact batch of key questions in one round instead of only two at a time. Keep it readable, but gather enough to avoid blind visual trial-and-error:

- Platform and ratio: 视频号 / 抖音 / 小红书 / B站, usually 9:16 unless stated otherwise.
- Retention goal: credibility, emotional impact, parent anxiety relief, method clarity, or sales conversion.
- Title direction: question, diagnosis, promise, contrast, or case-style.
- Visual tone: clean authority, warm coaching, strong warning, light documentary, or energetic short-video style.
- Packaging density: title only, title plus subtitles, title plus occasional prompt cards, or heavier information cards.
- Subtitle preference: calm full-line subtitles, short punchy groups, or keyword-highlight style.
- CTA level: none, subtle platform-native CTA, or visible end card.
- Reuse vs custom: approved layout starting point, or new layout with expected multiple revisions.

If the user already answered some of these, summarize the known answers and ask only the missing important ones. Do not keep asking about dimensions already fixed by the platform or approved layout.

## Subtitle Rules

- Convert the reviewed SRT into HyperFrames captions with `node <skill>/scripts/srt-to-captions.mjs <reviewed.srt> data/captions.js`.
- Before preview/render, run `node <skill>/scripts/compare-caption-source.mjs <reviewed.srt> data/captions.js`.
- Before preview/render, also run `node <skill>/scripts/audit-packaging-readiness.mjs <reviewed.srt> data/captions.js index.html`.
- Subtitles belong in the middle-lower safe zone, usually around 60%-75% of frame height, avoiding 视频号 bottom overlays.
- Do not put subtitles inside rectangular boxes.
- Split long spoken lines into short sense groups. Phone viewers should not need to parse a paragraph. Preserve manual SRT line breaks into `captions.js`; never collapse reviewed multi-line subtitles back into one long line.
- Do not use automatic per-caption font sizing. A layout should use one consistent subtitle font size across the video unless the user explicitly approves an exception.
- Do not let code guess semantic line breaks blindly. If a line is long, manually split by Chinese meaning and check preview frames before render.
- Highlight only meaningful judgment, mechanism, pain point, method, or result words.
- Do not auto-highlight isolated words if that breaks reading order or makes the subtitle feel awkward. Highlight a whole meaningful phrase or use no highlight.
- Do not highlight filler, sequence markers, polite phrases, or structural words such as `第一`, `第二`, `可是问题是`, `所以`, `真心建议`.
- Normally highlight no more than 1-2 words or phrases per subtitle group.
- Check simplified Chinese before render. Traditional variants and old ASR errors must not return.

## Title Rules

- The main title should stay visible throughout the video unless the user explicitly asks otherwise.
- For education content aimed at Chinese parents, prefer question-style titles over accusatory commands.
- Avoid title openings such as `别`, `不是`, or phrasing that sounds like blaming the parent.
- The title must be large enough for phone viewing. Check letter spacing, line height, punctuation, and visual center, not only CSS center alignment.
- Use the top headroom as a design asset. If the original frame has too much empty space above the speaker, cover it with a title card or title band instead of leaving dead air.
- Avoid old PowerPoint/WordArt-style title forms: thick black extrusion, heavy fake 3D shadows, bevel-like stacked shadows, random oversized yellow words, and overly glossy title cards. If the title looks like decorative art text instead of a clean short-video headline, reject the preview and redesign before asking the user to confirm.

## HyperFrames Gates

Run these before full render when possible:

- `npx hyperframes lint`
- `npx hyperframes validate`
- `npx hyperframes inspect --at <representative times>`

For completed renders, also verify:

- Output is `1080 x 1920`.
- Audio track exists.
- The rendered captions match the reviewed subtitle source.
- Multiple sampled frames look consistent.

## Approved Layouts

Read `references/approved-layouts.md` before reusing an approved layout.

Use these as starting points, not as fixed text.

### 黄浩明-蓝白轻包装版式1

Preview sample: `examples/huanghaoming-blue-white-layout1.png`
Template: `assets/layout-blue-white/index.html`

Best for:

- Blue/white indoor background.
- Medium or medium-close speaker shot.
- Obvious headroom that can be filled by a large top title card.
- Educational advice videos that need authority and clarity.

Key rules:

- Top identity line format: `{{PERSON_LABEL}} · {{CATEGORY_LABEL}}`, centered, with thin horizontal lines on both sides that do not touch the text. For Huang Haoming examples this was `黄浩明 · 家庭教育`; replace it for other speakers.
- Large two-line title card at the top; white/cream main text with warm yellow emphasis.
- Main title must feel full in the card: generous font size, opened letter spacing, and enough line height.
- Speaker should remain centered; do not let the title card crop the face.

### 黄浩明-暖黄轻包装版式1

Preview sample: `examples/huanghaoming-warm-yellow-layout1-checksheet.jpg`
Template: `assets/layout-warm-yellow/index.html`

Best for:

- Light, warm, clean talking-head footage.
- Slightly wider seated speaker shot.
- Content that needs a softer, less confrontational family-education tone.

Key rules:

- Persistent warm top title area, not pure black.
- Main title can use a short question such as `孩子不催不动 / 怎么办`.
- Subtitles sit middle-lower, large and centered, with restrained gold highlights.
- Prompt cards should be small, semi-transparent, brief, and never cover the face.

## Failure Lessons To Avoid

- Do not let a successful previous layout remain only as memory. Name it, save a sample, and write the rules that made it work.
- Do not proceed from one flattering preview frame. Sample across title, subtitle-heavy, card, and later-video moments.
- Do not trust that edited JSON/SRT was used. Check the exact file path HyperFrames reads.
- The review workbench exports into the browser download directory. Search Downloads for the newest reviewed subtitle before saying it cannot be found.
- Dynamic subtitle sizing caused visible inconsistency in a real run; remove `fontForText`/`style.fontSize` from templates and reject previews with varying caption sizes.
- Automatic line splitting caused unnatural Chinese captions in a real run; use reviewed SRT line breaks and manual semantic segmentation instead.
- Do not let subtitle style become louder than the speaker.
- Do not claim beauty work unless an external tool or a user-provided beautified base video is actually used.
