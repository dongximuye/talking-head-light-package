# Layout 1: 视频号口播轻包装

## Purpose

Use this layout for a single speaker facing camera, especially education/advice content for Chinese viewers. It is designed for credibility first, then attention.

## Frame

- Canvas: `1080 x 1920`
- Video: full-bleed, `object-fit: cover`
- Speaker: scale and shift upward enough to remove excess headroom, typically `scale(1.12-1.14)` and `translateY(-120px to -140px)` for a 1080x1920 face-camera crop
- Top title band: warm dark translucent, not pure black
- Main title: persistent, question-style, visually strong; default around `86-94px` on 1080x1920
- Subtitles: lower-middle safe zone, approximately `bottom: 430-460px`; use 52-72px dynamic font sizes and avoid bottom UI

## Preview-Gated Workflow

Do not run a full video render first. Generate preview frames at:

- the opening title frame
- a representative subtitle-heavy frame
- a frame with any speaker intro, concept, method, quote, or CTA card

Show these preview images to the user and revise until title scale, headroom, subtitle size/position, and overall packaging density are qualified. Only after the layout is approved should Codex run the full video render. If the user later says this exact layout is already qualified, Codex may render directly.

## Text Slots

Do not reuse old video copy. Fill these slots from the current transcript:

- `{{PERSON_LABEL}}`: speaker or account label
- `{{CATEGORY_LABEL}}`: topic category
- `{{TOPIC_KICKER}}`: short framing question
- `{{HOOK_LINE_1}}`: first title line
- `{{HOOK_LINE_2}}`: second title line
- `{{KEYWORD_A}}`: highlighted title keyword
- `{{SPEAKER_NAME}}`: speaker name
- `{{SPEAKER_PROFILE}}`: brief speaker identity
- `{{ISSUE_TAG_1..3}}`: viewer pain points from the transcript
- `{{CONCEPT_CARD}}`: short concept question
- `{{METHOD_CARD}}`: method question or method label
- `{{QUOTE_CARD}}`: short takeaway
- `{{CTA_TITLE}}`, `{{CTA_POINT_*}}`, `{{CTA_ACTION}}`: optional CTA

## Title Rules

Prefer questions over scolding:

- Good: `为什么孩子越管越不愿意说？`
- Good: `你看到的是问题，还是机会？`
- Avoid title wording that begins with `别`, `不是`, or sounds like blaming parents.

## Subtitle Rules

- Keep subtitles readable and centered.
- Avoid bottom placement because 视频号 UI may cover it.
- Do not wrap subtitles in rectangular boxes.
- Use larger subtitles for phone viewing; avoid the timid 40-50px look unless text is unusually long.
- Highlight no more than 1-2 key words per subtitle group.

## Optional Elements

Use issue tags and cards only when they help the current content. If the frame becomes crowded, remove tags first, then reduce cards. Keep the speaker's face readable.
