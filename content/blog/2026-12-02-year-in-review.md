---
title: "A year of building with Opus"
date: "2026-12-02T15:00:00Z"
description: "Opus 4.5 came out a year ago. Here's how a year of better models and a better process changed how we build Smarter Weather and how I spend my time as a founder, trade-offs included."
tags: ["ai", "agents", "claude-code", "opus", "smarter-weather", "year-in-review", "founder"]
draft: false
featured: true
toc: true
stats:
  - value: "7.3×"
    label: "pull requests merged a month"
    was: "117 in summer 2025, 859 this fall"
  - value: "5,356"
    label: "merged in the last twelve months"
    was: "507 the twelve months before"
  - value: "832"
    label: "lines in the median pull request"
    was: "25 in summer 2025"
  - value: "97%"
    label: "of code changes come with tests"
    was: "19% in summer 2025"
---

A little over a year ago, Anthropic released Claude Opus 4.5. By then I'd spent six months building Smarter Weather, which turns the forecast into advice people and organizations can act on. AI was already a core part of our engineering process, but the best models available were still largely assistants. Opus 4.5 was the first model I could trust to do real engineering work, not just help me with it.

So for its first birthday, I went back through a year of my pull requests, commits and agent logs to see what actually changed, and how much of it came from better models versus deliberate changes to how we build. Founders love a metric and engineers love a query, and I am, unfortunately, both.

From December 2025 through November 2026 I merged **5,356 pull requests** into Smarter Weather. In the twelve months before that I merged 507, so that's 10.6× year over year, though I was only full time for half of that earlier year. The fairer comparison is my best stretch before Opus: in summer 2025 I averaged 117 merged PRs a month. This October and November I averaged 859. That's **7.3×**.

## Three steps, not a ramp

The growth came in three steps, and each one lines up with a change in the models, in how we build, or in both.

<div class="af-story">

```chart
{"type": "columns", "title": "From 117 pull requests a month to 859", "sub": "merged per month", "label": "Column chart of pull requests merged per month from December 2024 to November 2026, with three numbered steps: Opus in Cursor in December 2025, parallel pull requests, Fable and /ship in summer 2026, Claude Code from October 2026. 171 or fewer a month before December 2025, then steps up to 302 in January 2026, 558 in July, and 881 in November 2026. The summer 2025 average was 117.", "x": ["Dec 2024", "Jan 2025", "Feb 2025", "Mar 2025", "Apr 2025", "May 2025", "Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["December 2024", "January 2025", "February 2025", "March 2025", "April 2025", "May 2025", "June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 18, 23], "xTicksPhone": [0, 12, 23], "values": [14, 28, 38, 12, 0, 5, 104, 76, 171, 22, 15, 22, 145, 302, 319, 229, 335, 203, 291, 558, 680, 576, 837, 881], "phases": [[0, "p0"], [12, "p1"], [22, "p2"]], "yTicks": [0, 250, 500, 750, 1000], "ref": {"value": 117.0, "label": "Summer 2025 average: 117", "short": "Summer 2025: 117"}, "steps": [{"at": 12, "n": 1, "name": "Opus in Cursor"}, {"at": 19, "n": 2, "name": "Parallel PRs, Fable and /ship"}, {"at": 22, "n": 3, "name": "Claude Code"}], "labels": [23], "valueName": "merged", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor"}, {"tone": "p2", "name": "Claude Code"}], "caption": "By the month each pull request merged, in Chicago time. The fall 2025 dip was time off."}
```

- <span class="af-step">1</span>**December 2025: Opus in Cursor.** December was my first month with Opus 4.5 in Cursor, at 145 merged PRs. January was 302, already 2.6× my summer 2025 pace.
- <span class="af-step">2</span>**Summer 2026: I redesigned how we build.** It finally sank in that I'd become the bottleneck in our dev loop, so I put my energy into process efficiency: keeping my judgment on the decisions that need it, and building a process that carries out the rest. First we ran several PRs at once: about four open at any moment by July, up from fewer than one in April. Then in August Fable joined Opus, and I wrote /ship to remove myself from the critical path while keeping the decisions with me (more on it below). July was 558 and August 680.
- <span class="af-step">3</span>**Late September 2026: Claude Code.** We moved to Claude Code, with Opus 5.5 leading and Fable working as its subagents. September, the month we switched, dipped to 576. October was 837 and November 881. The busiest week, starting November 9, merged 280.

</div>

Between steps, output stayed flat: from January through June I merged between 203 and 335 a month. Each step also changed something different: first pace, with more PRs on more days; then how many ran at once; then size. From July and August to this fall the monthly count rose only 1.4×, but the median PR went from 314 lines in August to 796 in October.

## Bigger pieces of work

Counting PRs undersells what happened, because the PRs changed shape. In summer 2025 my median PR touched 2 files and changed 25 lines. This fall it touched 15 files and changed 832 lines.

```chart
{"type": "line", "title": "The median pull request got over 30 times bigger", "sub": "median lines changed per month, log scale", "label": "Line chart of the median merged pull request's size per month, on a log scale, from 14 lines in June 2025 to 870 in November 2026.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "values": [13.5, 77.5, 25.0, 64.0, 29.0, 181.0, 45.0, 58.0, 102.0, 81.0, 174.0, 168.0, 157.0, 193.0, 314.0, 391.5, 796.0, 869.5], "digits": 0, "phases": [[0, "p0"], [6, "p1"], [16, "p2"]], "yTicks": [10, 100, 1000], "log": true, "labels": [17], "valueName": "lines in the median PR", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor"}, {"tone": "p2", "name": "Claude Code"}], "caption": "Lines added plus lines deleted in the median merged pull request each month, not counting lockfiles and generated, vendored or data files."}
```

A PR used to be a fix. Now it's usually a whole slice of a feature, with its tests.

The other change is how many are in motion at once. In summer 2025 I worked on about one PR at a time, start to finish. This fall about 11 were open at any given moment, and at one point 23.

```chart
{"type": "line", "title": "From one pull request at a time to more than ten", "sub": "pull requests open at once, monthly average", "label": "Line chart of how many of my pull requests were open at once, averaged over each month: about one or fewer until May 2026, then rising to about 12 in November 2026.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "values": [0.01, 0.02, 0.74, 1.02, 1.0, 1.0, 1.27, 0.31, 0.11, 0.3, 0.21, 2.75, 3.53, 4.16, 5.67, 5.59, 9.07, 12.35], "digits": 1, "phases": [[0, "p0"], [6, "p1"], [16, "p2"]], "yTicks": [0, 5, 10, 15], "labels": [17], "valueName": "open on average", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor"}, {"tone": "p2", "name": "Claude Code"}], "caption": "The time-weighted average number of my pull requests open at once. The most at one moment was 23, in November 2026."}
```

This is the part that feels most like my old job. At Microsoft I led feature crews of engineers, product and design. Now I run a crew again, except this one opens PRs at 2am.

## Tests stopped being optional

In summer 2025, 19% of my PRs that changed code also changed tests. This fall it's 97%. Writing tests used to be the step I skipped when I was busy. Now the agents write them as part of the change, and they don't get dropped.

Our codebase grew with it, and I'd treat this number with suspicion: 126,000 lines to 3.19 million in a year. Lines of code are not value, and 25 times more code is 25 times more to keep coherent. The part I'd defend is the mix: tests went from 10% of it to 39%. That counts whether tests exist, not whether they're good.

## How we maintain engineering quality

More output only counts if the work holds up. As the models got more capable, the engineering problem moved from writing code to designing a process that reliably puts them to work. For us that's /ship, the workflow I designed to take a change from plan to merged PR. It logs every run, and it has run about 2,400 times since August.

```chart
{"type": "pipeline", "title": "How /ship takes a change from plan to merge", "sub": "and who does each step", "label": "Diagram of the /ship pipeline in eight steps: plan, written by me with an agent; plan review, by a staff-level agent; approval, by me, the human gate; build, by a senior-level agent in its own worktree; two review rounds, with the senior fixing; the pull request, opened by the senior; CI, watched by a junior-level agent; and merge, by me. Changes at the approval step go back to the plan.", "steps": [{"name": "Plan", "role": "me, with an agent"}, {"name": "Plan review", "role": "staff"}, {"name": "Approval", "role": "me", "gate": true}, {"name": "Build", "role": "senior, own worktree"}, {"name": "Review ×2", "role": "senior fixes"}, {"name": "Pull request", "role": "senior"}, {"name": "CI", "role": "junior watches"}, {"name": "Merge", "role": "me"}], "back": {"from": 2, "to": 0, "label": "changes go back to the plan"}, "caption": "Most of our changes run this loop. The models behind each role change as they improve; the roles don't. CI fixes stop after three rounds, and only I merge."}
```

**Staff it like a team.** /ship assigns agents by level: a staff-level agent reviews the plan for correctness, a senior builds and a junior watches CI. The expensive model goes where judgment matters most, and routine work runs on cheaper ones.

**Get the plan right before code exists.** Once the staff review passes, nothing gets built until I approve the plan. In October and November I changed 43% of plans at least once before approving them, even though every one had already been through the staff review.

**Reviews happen before the PR.** The build runs in its own isolated worktree, with a short, capped loop of local checks. Then come two rounds of automated review and fixes, and only then does the PR open. CI runs last, on code that's already been reviewed. In November the reviews raised about 15 findings per run and fixed about 13 before the PR opened, and 82% of runs needed no CI fix at all.

The number I watch most: of the 1,728 PRs I opened this fall, I closed 9 without merging. All of these measure the process. None of them proves the code is correct, and I'll come back to that.

## The day got longer

```chart
{"type": "heatmap", "title": "Late-night commits went from 7% to 26%", "sub": "share of my commits by hour of day", "label": "Heatmap of the share of my commits in each hour of the day, for four periods. The share between 10pm and 6am is 7%, 12%, 15% and 26% across the four periods, in order.", "x": ["6am", "7am", "8am", "9am", "10am", "11am", "noon", "1pm", "2pm", "3pm", "4pm", "5pm", "6pm", "7pm", "8pm", "9pm", "10pm", "11pm", "midnight", "1am", "2am", "3am", "4am", "5am"], "xLong": ["6am to 7am", "7am to 8am", "8am to 9am", "9am to 10am", "10am to 11am", "11am to noon", "noon to 1pm", "1pm to 2pm", "2pm to 3pm", "3pm to 4pm", "4pm to 5pm", "5pm to 6pm", "6pm to 7pm", "7pm to 8pm", "8pm to 9pm", "9pm to 10pm", "10pm to 11pm", "11pm to midnight", "midnight to 1am", "1am to 2am", "2am to 3am", "3am to 4am", "4am to 5am", "5am to 6am"], "xTicks": [0, 6, 12, 18], "xTicksPhone": [0, 6, 12, 18], "unit": "of commits", "rows": [{"name": "Jun–Nov 2025, before Opus", "values": [0.0, 0.0021, 0.0064, 0.0299, 0.0554, 0.1109, 0.1151, 0.0661, 0.081, 0.0789, 0.1407, 0.0704, 0.0746, 0.0469, 0.032, 0.0235, 0.0213, 0.0149, 0.0213, 0.0021, 0.0064, 0.0, 0.0, 0.0], "end": "7%"}, {"name": "Dec 2025–Feb 2026, Opus in Cursor", "values": [0.0, 0.0, 0.0082, 0.0304, 0.0467, 0.0911, 0.0689, 0.0678, 0.0748, 0.0806, 0.0818, 0.0911, 0.0794, 0.0584, 0.0584, 0.0397, 0.0362, 0.0467, 0.0327, 0.007, 0.0, 0.0, 0.0, 0.0], "end": "12%"}, {"name": "Mar–Aug 2026, Cursor", "values": [0.0012, 0.0003, 0.0018, 0.0176, 0.0405, 0.068, 0.0841, 0.0912, 0.0883, 0.0736, 0.079, 0.0871, 0.0641, 0.0528, 0.0552, 0.0459, 0.0572, 0.0477, 0.031, 0.0098, 0.0021, 0.0009, 0.0, 0.0006], "end": "15%"}, {"name": "Oct–Nov 2026, Claude Code", "values": [0.0, 0.0002, 0.0045, 0.0184, 0.0441, 0.0562, 0.0677, 0.0825, 0.0811, 0.0724, 0.0704, 0.0645, 0.0503, 0.0461, 0.0478, 0.0334, 0.0489, 0.0582, 0.0617, 0.0684, 0.0198, 0.0022, 0.0012, 0.0002], "end": "26%"}], "endName": "10pm to 6am", "caption": "Each row is one period; a stronger color means a larger share of that period's commits. Hours are the committer's own clock, and since October most commits are an agent's. September 2026, the switch to Claude Code, is left out.", "band": {"from": 16, "label": "10pm to 6am"}}
```

In summer 2025, 7% of my commits landed between 10pm and 6am, and 2% on weekends. This fall it's 26% and 11%. Days with at least one commit or PR went from 13 a month to 28.

Per day with any work in it, the 7.3× is 3.4×: 9 merged PRs a day in summer 2025, 31 this fall. The rest is more days.

Part of that is me. Building like this is hard to put down, and a founder's week was never 40 hours. The other part is the agents, which keep working after I step away, so a share of those late-night commits happened while I was asleep.

## What it costs

None of this is free. Here's what went the wrong way.

- **Each PR waits longer.** In summer 2025 the median PR merged about a minute after I opened it. This fall it's 82 minutes: CI, then waiting for me. One in ten waits more than ten hours. Slower PRs, many at once, is the trade I chose.
- **It costs money.** I'm not sharing the bill, but I treat cost as a physics problem I'm continuously optimizing. I regularly revisit the whole setup for ways to make it cheaper and more streamlined.
- **The backlog grows.** In October and November I opened about 1,360 issues a month and closed about 900. Ideas and follow-ups arrive faster than we can close them, so regular backlog audits are now part of the job.

```chart
{"type": "pair", "title": "Issues now arrive faster than we close them", "sub": "opened and closed per month, June 2025 to November 2026", "label": "Line chart of issues opened and closed each month. The two lines track each other until September 2026; in October and November 1420 and 1304 were opened against 885 and 906 closed.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "series": [{"name": "Opened", "tone": "r3", "values": [107, 78, 177, 26, 16, 20, 145, 315, 330, 243, 417, 190, 324, 493, 763, 712, 1420, 1304]}, {"name": "Closed", "tone": "ink", "values": [108, 77, 173, 22, 15, 20, 145, 311, 323, 254, 342, 173, 292, 494, 717, 766, 885, 906]}], "yTicks": [0, 500, 1000, 1500], "legend": [{"tone": "r3", "name": "Opened", "line": true}, {"tone": "ink", "name": "Closed", "line": true}], "caption": "Issues I opened, and issues closed, in Smarter Weather's repositories each month. Bot-filed issues are not counted as opened. The shaded band is the gap between the two."}
```

## What being a founder looks like now

An average working day in November was about 170 prompts typed, about 30 plans read and approved, a dozen PRs open and 33 merged. Coding by hand is essentially extinct for me at this point.

AI agents now write nearly all of our code, freeing me to focus on growing Smarter Weather, setting its strategic direction, and steering engineering toward that vision.

My engineering background remains one of the most valuable things I bring as a founder. Increasingly, its value isn't in the code I write, but in designing the systems that build our software and exercising judgment about what we build and how.

In July 2025 [I wrote here](/blog/2025-07-02-how-i-built-my-personal-website/) that vibe coding is "a dangerous trap" and that "understanding your code and your product remains imperative." I still believe that. What changed is where my oversight happens. At more than 30 PRs on a working day, manually reviewing every implementation diff would put me right back on the critical path. Instead, I've deliberately moved my oversight upstream, to the architecture and the plans, where I can have the greatest impact on what gets built and how. The system then checks the code against those plans: tests on almost every change, two review rounds, then CI. Understanding the engineering matters as much as it ever did, because every plan I approve depends on it. I don't have a clean number for bugs that got through, so I can't call this proof.

<blockquote class="af-pull"><p>Redirecting a design before the build costs me a sentence. After the build it costs a rewrite.</p></blockquote>

If you want to try this yourself, I'd start with three habits. Put your approval on the plan, before any code exists. Review before the PR opens, so CI isn't your first reviewer. And log every run from day one; a whole section of this post comes from that log.

The change I'd point another founder to doesn't show up in the charts. Most of my day now goes into building the company itself.

I'll count again next December. Until then, if you're building this way, or think I counted something wrong, I'd love to hear it. The social links are below, and thanks for reading!

## How I counted

- **Pull requests** are the ones I opened in Smarter Weather's repositories and merged, counted by the month they merged in Chicago time. Agents open them under my account, so their work counts. Bot PRs, like version bumps, don't.
- **Lines** are lines added plus lines deleted as each PR landed, not counting lockfiles and generated, vendored or data files.
- **Summer 2025** is June through August 2025. **This fall** is October and November 2026. Everything runs through November 30, 2026.
- **Working days** are days with at least one commit or pull request from me.
- **/ship numbers** come from its own run log, which records every run.
