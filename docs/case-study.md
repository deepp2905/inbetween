# inbetween: case study draft

> Working draft. Each section has a **headline** (the skim layer), what's **on screen** (the demo or visual that carries it), a **caption** (draft copy, kept short), and the **evidence** (commits to pull values, clips or before/after states from).
> Read the headlines alone, top to bottom: they should tell the whole story in about 30 seconds.
> `[brackets]` are things only you can fill in.

---

## 0. Hero

**Title:** inbetween
**Subtitle:** See the messy middle of your designs.

**tl;dr (directly under the subtitle, one line):**
> inbetween is a small tool you can install in any project. Scrub through a timeline to see how your design evolved over time.

**Headline (over the demo):** Finished designs hide the work.

**On screen:** The train ticket, live, with its timeline. It autoplays once and then waits for you. No intro paragraph above it.

**Caption:**
> This is one component, and every version it's been through. Drag it.

**Meta line (small, under the demo):** 201 commits · Nov 6 – Nov 25, 2026 · React, Framer Motion, Web Audio · [your role line]

---

## 1. The belief

**Headline:** Design decisions are getting lost in chat.

**On screen:** Nothing interactive. Just this text, set large. It's the only section that's mostly words, so keep it to three sentences.

**Caption:**
> Designers are shipping code now, and a lot of decisions get lost in a chat with an LLM. What ships is only the last frame; the drafts, detours and ideas you pulled back get thrown away.
> inbetween helps you see what changed and when.

---

## 2. The core bet

**Headline:** One component, never swapped.

**On screen:** A side-by-side, both driven by the **same** playhead:
- **Left, "How version history usually works":** screenshots crossfading between v7 and v8.
- **Right, "inbetween":** the live ticket at position 6.4, notches 40% cut in, corners and padding mid-flight.

Freeze the playhead at 6.4 by default so the difference is obvious before anyone touches it.

**Caption:**
> A slideshow tells you *that* something changed. inbetween lets you feel *how*. Radius, padding, colour, even whether the notch exists: they're all numbers the playhead blends. At 6.4 you're looking at a real component, 40% of the way from v7 to v8.

**One technical aside (collapsed, optional):** History is a changelog of patches (`{ notch: true }`), booleans become 0→1 presence, everything runs on motion values so scrubbing never re-renders React. Three lines, a code snippet, done.

**Boundary worth stating:** the renderer decides what can interpolate; the viewer never guesses. That's why screenshots aren't supported, and it's a deliberate choice, not a gap.

---

## 3. Decisions

The heart of the case study. Every card uses the same pattern: **tension → move → a toggle so they feel it**. Keep each one to one screen.

### 3a. Scrubbing should feel notched, not slippery

**Tension:** Dragging the playhead was smooth but meaningless. Versions slid past with no sense of *where* one ended and the next began.

**Move:** Detents. Between two bars the playhead follows a sigmoid, `fᵏ / (fᵏ + (1−f)ᵏ)`: it holds near each bar and snaps through the middle, like a notched knob, but stays continuous so the preview never jumps.

**On screen:** The ruler with a **Detents on / off** toggle. Below it, a small plot of the curve.

**The twist (this makes the card):** I ran playback through the detents too, so it would hold and snap the same way. It stuttered. Reverted within the minute. Detents belong to your hand, not the clock.

**Evidence:** `48a98a4` add detents · `64dc5ab` sharper catch-and-snap · `8dc3786` playback through detents · `580638c` reverted

### 3b. A sound that keeps up with your hand

**Tension:** A tick on every bar sounded great when scrubbing slowly and became a buzz on a fast fling.

**Move:** Every bar → every 2nd → every 3rd → none of those felt right at both speeds. The answer was adaptive: every bar when you're slow, every 4th when you're fast. Ticks also pitch up with position (0.8× → 1.35×). No audio files; everything is synthesized at play time.

**On screen:** The ruler with a four-way switch: *every bar / every 2nd / every 3rd / adaptive*. Sound on by default for this card, with a clear mute.

**Caption:**
> Five commits in one afternoon, five answers to the same question. Only the last one worked at both speeds.

**Evidence:** `9c4097f` → `9d4764b` → `8ba91db` → `f858327` → `c04d937`

### 3c. The edge should give, but never lie

**Tension:** I wanted the timeline to feel tactile, not rigid. Dragging past the last version hit a hard wall, and it felt broken.

**Move:** A rubber band. The ruler stretches with resistance that approaches a max but never reaches it; edge bars thin like elastic under tension. On release it snaps back in 280ms **with no bounce**, because bounce read as "springy toy". The value itself never leaves the range: only the ruler stretches.

**On screen:** **Hard stop / Rubber band** toggle. Let them pull the edge in both modes.

**Evidence:** `0fee708` rubber band · `60d0dac` bar thinning · `c711723` 280ms snap-back

### 3d. Teach the gesture without a coach mark

**Tension:** People opened an example and didn't know the timeline was draggable. A tooltip saying "drag me" felt like an apology.

**Move:** The first example you open each visit, the timeline glides to v8 and back on its own. Only the timeline moves, not the preview, so it reads as "this thing moves" rather than "the design changed". Any touch interrupts it. I tried adding a tick sound to it; reverted, because a hint that makes noise is an interruption.

**On screen:** A **Replay hint** button beside a closed drawer tile.

**Evidence:** `539b9f6` hint · `37230eb` timeline only · `dae7f02` extend to v8 · `beda0c6` / `c955785` tick added and reverted

### 3e. Twelve versions and thirty-one versions want different rulers

**Tension:** The project card has 31 iterations. With the same settings as the 12-step ticket, the ruler was a dense, unreadable comb.

**Move:** Length- and device-aware defaults. Histories of 16+ get fewer bars per version, a wider swell and a 960px ruler; phones get thinner, tighter bars. Then I moved that logic out of the site and into the library (`defaultSettingsFor`), because anyone using it shouldn't have to know this.

**On screen:** The 31-iteration ruler with **Same defaults / Length-aware** toggle.

**Evidence:** `8abade2` (12+) → `49da3a8` (moved to 16+) → `45e103a` into the library

> If this is too many cards, cut 3e first. 3a and 3c are the strongest.

---

## 4. The case study's own messy middle

**Headline:** This page has a history too. Scrub it.

**On screen (the signature moment):** The inbetween timeline, scrubbing through **its own design history.** Don't use screenshots (that would break the rule from section 2). Instead, render the ruler itself and drive its settings as interpolatable data. Every one of these is a number or a boolean already in the commit log:

| Rev | What changed | Commit |
| --- | --- | --- |
| v1 | First ruler | `a4f7060` |
| v2 | 17px spacing, 5 bars/version, 114px max, 4px radius | `6aa22b2` |
| v3 | Denser: 8 bars/version, 720px max width | `63bd5d6` |
| v4 | Swell narrowed to 1.6 | `543db68` |
| v5 | Resting bar height raised to 15% | `6795aaf` |
| v6 | Rubber band at the edges | `0fee708` |
| v7 | Tooltip rides 12px above the bar | `3887fad` |
| v8 | Detents | `48a98a4` |
| v9 | Long-history defaults: 4 bars/version, 6.4 swell | `8abade2` |

`[pull exact first-version values from settings.ts at a4f7060]`

Each revision's story panel holds the one-line "why". The reader learns the craft decisions by *using the product on itself*.

**Caption:**
> Every value in this ruler changed at least once. Here's the ruler, scrubbed through its own history.

---

## 5. What I cut

**Headline:** Half the work was taking things back out.

**On screen:** A compact list styled as struck-through items, each with a date. Optionally a tiny ruler per item showing when it lived and died (added → removed).

| Cut | Lived | Why it went |
| --- | --- | --- |
| Detents during playback | minutes | Playback stuttered (`8dc3786` → `580638c`) |
| Grab and release sounds on the playhead | a few hours | Too busy for an action you repeat constantly (`072b420`) |
| Tick sound during the first-open hint | same day | A hint that makes noise is an interruption (`c955785`) |
| Hover-to-pause on the wireframe section | same day | Pausing on any hover felt jumpy; moved to drag-only (`2820f22` → `0fc9860`) |
| "Coming soon" chip on Get started | same day | `fd345e7` → `bd7695c` `[why]` |
| Full screen button | 4 days | `f3670d3` → `eaa40ab` `[why]` |
| Motion and easing controls in the tweak panel | day one | Not what shaped the feel (`66b3fe9`) |
| Detents, Layout and Swell sections of the tweak panel | ~2 weeks | Settled; what's left is what you actually tune (`b39b022`) |
| Dotted preview background | same day | Competed with the component (`24e8d11`) |

**Caption:**
> I judged most of this by feel, so a lot of it went in and came back out within minutes. What I cut shaped the product as much as what I kept.

---

## 6. The sound

**Headline:** No audio files. Every sound is built when it plays.

**How it was made (one line, above the demo, in your words):**
> To give the timeline a tactile feel, I asked Claude to build a small audio engine with the Web Audio API, then tweaked values until they felt right.

That second half is the point. The defaults for Pitch and Length below are values I landed on by ear.

**On screen:** One compact card: a row of sound triggers on top, three sliders below, and a preset switch. Everything plays live through the site's real engine (`src/sound/engine.ts`). Sound is muted until the reader presses the first trigger (browsers require a gesture anyway), so that tap doubles as the opt-in.

### Sounds in the demo (5)

Picked by how often the site actually plays them, plus coverage of the three building blocks (body, texture, bubble):

| Trigger | Sound | Where the site plays it | Why it's in the demo |
| --- | --- | --- | --- |
| A short draggable strip (not a button) | **Tick** | Every scrub, arrow-key step and hover across a timeline (`Journey.tsx`) | By far the most-played sound. It has to be dragged, not tapped: its pitch rises with position (0.8× → 1.35×), and its cadence adapts to your speed (ties back to 3b). |
| Button | **Notch** | Speed control (pitched by speed), play/pause, tweak panel toggle | The second most frequent, and the shortest (22ms). Shows how small a sound can be and still read. |
| Button | **Open** | A gallery tile opens the drawer | The clearest example of the "bubbly lift": a padded press, then a glide upward. |
| Button | **Close** | Drawer closes | Not a separate recording: it's **Open** retuned a third higher, twice as fast and slightly quieter (`retune(OPEN, 1.25, 0.5, 0.85)`). Play Open then Close to hear the pair. |
| Button | **Save** | Copy prompt, the logo | The richest sound: three stacked bubble glides. The one that changes most when you move the sliders. |

Left out on purpose: **Copy** (sounds close to Save), **Toggle on/off** (only the sound button uses them), **Delete** (Audio Settings only), and **Grab, Release, Overshoot**, which are still defined in `sounds.ts` but no longer play anywhere. Those three could be a line in section 5: they were cut for being too busy (`072b420`, `1f0f6e9`).

### Sliders in the demo (3)

Of the six controls in Audio Settings, these three change the sound most and are easiest to hear without training your ear:

| Slider | What it does in the engine | Default | Demo range | Why this one |
| --- | --- | --- | --- | --- |
| **Pitch** | Multiplies every frequency and filter together, so the timbre holds while the register moves | 0.5 | 0.25 – 1.0 | Affects every sound. The default is a story in itself: I voiced the whole set an octave down after tuning it by ear. |
| **Length** | Scales every duration, glide and offset | 0.5 | 0.4 – 1.5 | Affects every sound and is the most dramatic: short sounds like a tap, long sounds like a toy. Also tuned down by ear (`2183761`). |
| **Bubble** | Volume of the rising glide layers relative to the tactile body | 1 | 0 – 2 | This is the set's character. At 0, Save and Open turn into dull presses; at 2 they become cartoonish. Tick and Notch have no bubble layer, which is itself a decision: sounds you hear constantly shouldn't celebrate. |

Narrow the ranges compared with Audio Settings (pitch goes to 1.5 there, length to 2.5) so nothing in the demo sounds broken.

Left out: **Softness** (attack time; subtle on sounds this short), **Brightness** (filter cutoff; mostly audible on headphones), and **Texture** (the noise layer is so quiet it's barely audible on laptop speakers). They're good for tuning and too subtle for a demo.

**Preset switch:** *Default / Bubbly / Tactile*, as three chips beside the sliders. One tap moves all six values at once, so it covers the three left-out controls without crowding the card. Tactile is the best contrast: short, dry and lower, "like a good key switch". Selecting a chip moves the three visible sliders to match.

**Caption:**
> Every sound is a few sine waves and a pinch of noise, made at play time: a soft press for the body, and a bubble that glides up when something is confirmed. The sounds you hear all the time (ticks, notches) stay tiny and plain. Drag the strip, then change the character.

**Link:** a small "Open Audio Settings →" link to `/playground` for people who want all six controls.

**Evidence:** `3fb3a17` sound set + playground · `072b420` grab/release dropped · `164b4a0` notch pitched by speed · `0e968d2` / `706c6b8` close retuned from open · `2183761` length default 0.5 · `b663ba9` Audio Settings

---

## 7. How I worked with AI

**Headline:** The code was fast. The feel took the time.

**On screen:** Two things side by side:
1. **The tweak panel**, live. This is where taste happened: sliders for swell, bar count, rubber-band resistance, saved as presets. AI can write a Gaussian; it can't tell you 1.6 feels right and 2.0 feels mushy.
2. **The commit rhythm**, as a small chart: commits per day, Nov 6 – 25. Mark the days that were almost entirely one-line tuning commits ("Tick every fourth bar (was every third)", "Give the version tooltip a 12px gap (was 8px)").

**Caption (draft, rewrite in your own voice):**
> The pattern was the same every time: I asked Claude to build something (the timeline, the audio engine, the rubber band), then I tweaked values until they felt right. I built the tweak panel so I could do that tuning by hand instead of in chat.
> The commit log shows it: the big features landed in a handful of commits. Most of the other ~190 are me changing one number and trying it again.
> `[Add anything specific: what you wrote yourself, where Claude got it wrong, what you'd do differently.]`

**Worth a line:** the library's onboarding is itself an AI prompt. **Copy prompt** gives a coding agent everything it needs to add a timeline to your component (8–14 iterations, interpolatable numbers, one persistent renderer). In 2026, the prompt is part of the docs.

---

## 8. Small touches

**Headline:** The details you'd only notice if they were missing.

**On screen:** A grid of 6 short, looping, silent clips (3–5s each), each with one line of caption. No paragraphs.

- **Fist on press.** The cursor closes the moment you grab the playhead, before the drag starts.
- **Tooltip rides the swell.** A fixed 12px above the hovered bar, rising and falling with it; hidden while dragging.
- **Spring logo.** Five bars, each a live spring. Spam-click it: the wave stacks but stays bounded.
- **Drawer remembers your flick.** Dismiss velocity carries into the exit spring.
- **No digit jitter.** Tabular numbers wherever values change.
- **Reduced motion keeps the fades.** Drops scale and movement, keeps colour and opacity, so it still feels alive.

---

## 9. Where it landed

**Headline:** `[One line on outcome, e.g. "A library, a site, and a way to show the work."]`

### How to use it

**On screen:** The install command and the Copy prompt button, side by side.

> Install it with `npm install @inbetween/react`, or copy the prompt and your agent will set it up for you. `[See the full documentation →]`

### Where it is now

**Fill in:**
- `[Reach: visitors from Clarity, notable shares or replies]`
- `[What people said, from /feedback or X: one or two short quotes, with permission]`

### What's coming next

> - **Commit history.** Build the timeline straight from your git commits, instead of writing the history yourself.
> - **Revert.** Jump back to any version of a design and restore it.
> - **Notes on each iteration.** What changed, and the why behind it.

Worth a line for the third one: the data is already there. Every revision in the example histories has a title, a "what changed" list and an optional lesson. The viewer just doesn't show them yet.

### Got ideas?

> Have an idea or a suggestion for inbetween? `[Write feedback →]` (links to `/feedback`)

**Links:** site · GitHub · X

**Credits:** Train ticket by Oria Studio · Context meter by bencho.dev · Music player by Aloma Ika. Iteration histories are illustrative.

---

## Production notes

- **Text budget:** under ~60 words per section except section 1. If a caption grows, it needs a demo instead.
- **Every demo works without reading.** Sensible default state, obvious affordance, nothing hidden behind a hover on touch.
- **Sound** is opt-in except in 3b and section 6, where it's the point.
- **Build the demos with the real `Journey`.** Toggles can be `Journey` settings overrides; no mock versions.
- **Order of work:** section 2 and section 4 first (they're the case study's identity), then 3a and 3c, then everything else.
