---
title: "A year of building with Opus"
date: "2026-12-02T15:00:00Z"
description: "Opus 4.5 came out a year ago. Here's what a year of building Smarter Weather with AI agents did to my output, how I got myself out of the critical path, and what it cost."
tags: ["ai", "agents", "claude-code", "opus", "smarter-weather", "year-in-review", "founder"]
draft: false
featured: true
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

A little over a year ago, Anthropic released Claude Opus 4.5. By then I'd been building Smarter Weather, which turns the forecast into advice people and organizations can act on, for six months. I worked full time, by myself, using the best AI models available at the time. They helped, but nothing compared to Opus.

So for its first birthday, I counted. Founders love a metric and engineers love a query, and I am, unfortunately, both.

From December 2025 through November 2026 I merged **5,356 pull requests** into Smarter Weather. In the twelve months before that I merged 507, so that's 10.6× year over year, though I was only full time for half of that earlier year. The fairer comparison is my best stretch before Opus: in summer 2025 I averaged 117 merged PRs a month. This October and November I averaged 859. That's **7.3×**.

## Three steps, not a ramp

```chart
{"type": "columns", "title": "Pull requests merged per month", "sub": "December 2024 to November 2026", "label": "Column chart of pull requests merged per month from December 2024 to November 2026, with three numbered steps: Opus in Cursor in December 2025, parallel pull requests, Fable and /ship in summer 2026, Claude Code from October 2026. 171 or fewer a month before December 2025, then steps up to 302 in January 2026, 558 in July, and 881 in November 2026. The summer 2025 average was 117.", "x": ["Dec 2024", "Jan 2025", "Feb 2025", "Mar 2025", "Apr 2025", "May 2025", "Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["December 2024", "January 2025", "February 2025", "March 2025", "April 2025", "May 2025", "June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 18, 23], "xTicksPhone": [0, 12, 23], "values": [14, 28, 38, 12, 0, 5, 104, 76, 171, 22, 15, 22, 145, 302, 319, 229, 335, 203, 291, 558, 680, 576, 837, 881], "phases": [[0, "p0"], [12, "p1"], [22, "p2"]], "yTicks": [0, 250, 500, 750, 1000], "ref": {"value": 117.0, "label": "Summer 2025 average: 117", "short": "Summer 2025: 117"}, "steps": [{"at": 12, "n": 1, "name": "Opus in Cursor"}, {"at": 19, "n": 2, "name": "Parallel PRs, Fable and /ship"}, {"at": 22, "n": 3, "name": "Claude Code"}], "wide": true, "labels": [23], "valueName": "merged", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor, then Opus and Fable"}, {"tone": "p2", "name": "Claude Code"}], "caption": "Pull requests I merged into Smarter Weather, by month in Chicago time. Bots are excluded; agents commit under my name, so their work counts. The fall 2025 dip was time off."}
```

The growth came in three steps, and each one lines up with a change in how I work.

- <span class="af-step">1</span>**December 2025: Opus in Cursor.** December was my first month with Opus 4.5 in Cursor, at 145 merged PRs. January was 302, already 2.6× my summer 2025 pace.
- <span class="af-step">2</span>**Summer 2026: I got out of the way.** I realized I'd become the bottleneck in my own dev loop, so I started working on the process instead of the code. First I ran several PRs at once: about four open at any moment by July, up from fewer than one in April. Then in August Fable joined Opus, and I wrote /ship to take myself off the critical path (more on it below). July was 558 and August 680.
- <span class="af-step">3</span>**Late September 2026: Claude Code.** I moved to Claude Code, with Opus 5.5 leading and Fable working as its subagents. September, the month I switched, dipped to 576. October was 837 and November 881. The busiest week, starting November 9, merged 280.

Between steps, output stayed flat: from January through June I merged between 203 and 335 a month. And each step moved a different number. The first was pace: more PRs, on more days. The second was how many ran at once. The third was size: from July and August to this fall the count rose only 1.4×, but the median PR went from 314 lines in August to 796 in October.

## Bigger pieces of work

Counting PRs undersells the change, because the PRs changed shape. In summer 2025 my median PR touched 2 files and changed 25 lines. This fall it touched 15 files and changed 832 lines.

```chart
{"type": "line", "title": "Median pull request size", "sub": "lines changed, log scale", "label": "Line chart of the median merged pull request's size per month, on a log scale, from 14 lines in June 2025 to 870 in November 2026.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "values": [13.5, 77.5, 25.0, 64.0, 29.0, 181.0, 45.0, 58.0, 102.0, 81.0, 174.0, 168.0, 157.0, 193.0, 314.0, 391.5, 796.0, 869.5], "digits": 0, "phases": [[0, "p0"], [6, "p1"], [16, "p2"]], "yTicks": [10, 100, 1000], "log": true, "labels": [17], "valueName": "lines in the median PR", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor, then Opus and Fable"}, {"tone": "p2", "name": "Claude Code"}], "caption": "Lines added plus lines deleted in the median merged pull request each month, not counting lockfiles and generated, vendored or data files."}
```

A PR used to be a fix. Now it's usually a whole slice of a feature, with its tests.

The other change is how many are in motion at once. In summer 2025 I worked on about one PR at a time, start to finish. This fall about 11 were open at any given moment, and at one point 23.

```chart
{"type": "line", "title": "Pull requests open at the same time", "sub": "monthly average", "label": "Line chart of how many of my pull requests were open at once, averaged over each month: about one or fewer until May 2026, then rising to about 12 in November 2026.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "values": [0.01, 0.02, 0.74, 1.02, 1.0, 1.0, 1.27, 0.31, 0.11, 0.3, 0.21, 2.75, 3.53, 4.16, 5.67, 5.59, 9.07, 12.35], "digits": 1, "phases": [[0, "p0"], [6, "p1"], [16, "p2"]], "yTicks": [0, 5, 10, 15], "labels": [17], "valueName": "open on average", "legend": [{"tone": "p0", "name": "Before Opus"}, {"tone": "p1", "name": "Opus in Cursor, then Opus and Fable"}, {"tone": "p2", "name": "Claude Code"}], "caption": "The time-weighted average number of my pull requests open at once. The most at one moment was 23, in November 2026."}
```

This is the part that feels most like my old job. At Microsoft I led feature crews of engineers, product and design. Now I run a crew again, except this one opens PRs at 2am.

## Tests stopped being optional

In summer 2025, 19% of my PRs that changed code also changed tests. This fall it's 97%. Writing tests used to be the step I skipped when I was busy. Now the agents write them as part of the change, and they don't get skipped.

The codebase grew with it, and I'd treat this number with suspicion: 126,000 lines to 3.19 million in a year. Lines of code are not value, and 25 times more code is 25 times more to keep coherent. The part I'd defend is the mix: tests went from 10% of it to 39%. That counts whether tests exist, not whether they're good.

## How I keep it correct

More output only counts if it's right. What keeps it right is a skill I wrote called /ship. It takes a change from a plan to a merged PR, records every run, and has run about 2,400 times since August.

```chart
{"type": "pipeline", "title": "How /ship takes a change from plan to merge", "sub": "and who does each step", "label": "Diagram of the /ship pipeline in eight steps: plan, written by me with an agent; plan review, by a staff-level agent; approval, by me, the human gate; build, by a senior-level agent in its own worktree; two review rounds, with the senior fixing; the pull request, opened by the senior; CI, watched by a junior-level agent; and merge, by me. Changes at the approval step go back to the plan.", "steps": [{"name": "Plan", "role": "me, with an agent"}, {"name": "Plan review", "role": "staff"}, {"name": "Approval", "role": "me", "gate": true}, {"name": "Build", "role": "senior, own worktree"}, {"name": "Review ×2", "role": "senior fixes"}, {"name": "Pull request", "role": "senior"}, {"name": "CI", "role": "junior watches"}, {"name": "Merge", "role": "me"}], "back": {"from": 2, "to": 0, "label": "changes go back to the plan"}, "caption": "Most of my changes run this loop. The models behind each role change as they improve; the roles don't. CI fixes stop after three rounds, and only I merge."}
```

**Staff it like a team.** /ship casts agents by level. A staff-level agent reviews the plan for correctness. A senior builds. A junior watches CI. The expensive model goes where judgment has leverage, and the cheap work stays cheap.

**Get the plan right before code exists.** Once the staff review passes, nothing gets built until I approve the plan. In October and November I changed 43% of plans at least once before approving them, and every one of them had already been through the staff review. Each of those cost me a sentence instead of a diff.

**Reviews happen before the PR.** The build runs in its own isolated worktree, with a short, capped loop of local checks. Then come two rounds of automated review and fixes, and only then does the PR open. CI runs last, on code that's already been reviewed. In November the reviews raised about 15 findings per run and fixed about 13 before the PR opened, and 82% of runs needed no CI fix at all.

The result I care most about: of the 1,728 PRs I opened this fall, I closed 9 without merging.

## The day got longer

```chart
{"type": "heatmap", "title": "When my commits land", "sub": "share of commits by hour of day", "label": "Heatmap of the share of my commits in each hour of the day, for four periods. The share between 10pm and 6am is 7%, 12%, 15% and 26% across the four periods, in order.", "x": ["6am", "7am", "8am", "9am", "10am", "11am", "noon", "1pm", "2pm", "3pm", "4pm", "5pm", "6pm", "7pm", "8pm", "9pm", "10pm", "11pm", "midnight", "1am", "2am", "3am", "4am", "5am"], "xLong": ["6am to 7am", "7am to 8am", "8am to 9am", "9am to 10am", "10am to 11am", "11am to noon", "noon to 1pm", "1pm to 2pm", "2pm to 3pm", "3pm to 4pm", "4pm to 5pm", "5pm to 6pm", "6pm to 7pm", "7pm to 8pm", "8pm to 9pm", "9pm to 10pm", "10pm to 11pm", "11pm to midnight", "midnight to 1am", "1am to 2am", "2am to 3am", "3am to 4am", "4am to 5am", "5am to 6am"], "xTicks": [0, 6, 12, 18], "xTicksPhone": [0, 6, 12, 18], "unit": "of commits", "rows": [{"name": "Jun–Nov 2025, before Opus", "values": [0.0, 0.0021, 0.0064, 0.0299, 0.0554, 0.1109, 0.1151, 0.0661, 0.081, 0.0789, 0.1407, 0.0704, 0.0746, 0.0469, 0.032, 0.0235, 0.0213, 0.0149, 0.0213, 0.0021, 0.0064, 0.0, 0.0, 0.0], "end": "7%"}, {"name": "Dec 2025–Feb 2026, Opus in Cursor", "values": [0.0, 0.0, 0.0082, 0.0304, 0.0467, 0.0911, 0.0689, 0.0678, 0.0748, 0.0806, 0.0818, 0.0911, 0.0794, 0.0584, 0.0584, 0.0397, 0.0362, 0.0467, 0.0327, 0.007, 0.0, 0.0, 0.0, 0.0], "end": "12%"}, {"name": "Mar–Aug 2026, Cursor", "values": [0.0012, 0.0003, 0.0018, 0.0176, 0.0405, 0.068, 0.0841, 0.0912, 0.0883, 0.0736, 0.079, 0.0871, 0.0641, 0.0528, 0.0552, 0.0459, 0.0572, 0.0477, 0.031, 0.0098, 0.0021, 0.0009, 0.0, 0.0006], "end": "15%"}, {"name": "Oct–Nov 2026, Claude Code", "values": [0.0, 0.0002, 0.0045, 0.0184, 0.0441, 0.0562, 0.0677, 0.0825, 0.0811, 0.0724, 0.0704, 0.0645, 0.0503, 0.0461, 0.0478, 0.0334, 0.0489, 0.0582, 0.0617, 0.0684, 0.0198, 0.0022, 0.0012, 0.0002], "end": "26%"}], "endName": "10pm to 6am", "caption": "Each row is one period; a stronger color means a larger share of that period's commits. Hours are the committer's own clock, and since October most commits are an agent's. September 2026, the switch to Claude Code, is left out.", "band": {"from": 16, "label": "10pm to 6am"}}
```

In summer 2025, 7% of my commits landed between 10pm and 6am, and 2% on weekends. This fall it's 26% and 11%. Days with at least one commit or PR went from 13 a month to 28.

Per day with any work in it, the 7.3× is 3.4×: 9 merged PRs a day in summer 2025, 31 this fall. The rest is more days.

Some of that is me. Building like this is hard to put down, and a founder's week was never 40 hours. Some of it is the agents, which keep working after I step away, so some of those late-night commits happened while I was asleep.

## What it costs

None of this is free. Here's what went the wrong way.

- **Each PR waits longer.** In summer 2025 the median PR merged about a minute after I opened it. This fall it's 82 minutes: CI, then waiting for me. One in ten waits more than ten hours. Slower PRs, many at once, is the trade I chose.
- **It costs money.** I'm not sharing the bill, but I treat cost like a physics problem: something to keep optimizing, never a number to accept. I regularly go back through the whole setup to make it cheaper and leaner.
- **The backlog grows.** In October and November I opened about 1,360 issues a month and closed about 900. Ideas and follow-ups now arrive faster than I can close them, so regular backlog audits are now part of the job.

```chart
{"type": "pair", "title": "Issues opened and closed per month", "sub": "June 2025 to November 2026", "label": "Line chart of issues opened and closed each month. The two lines track each other until September 2026; in October and November 1420 and 1304 were opened against 885 and 906 closed.", "x": ["Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"], "xLong": ["June 2025", "July 2025", "August 2025", "September 2025", "October 2025", "November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"], "xTicks": [0, 6, 12, 17], "xTicksPhone": [0, 17], "series": [{"name": "Opened", "tone": "r3", "values": [107, 78, 177, 26, 16, 20, 145, 315, 330, 243, 417, 190, 324, 493, 763, 712, 1420, 1304]}, {"name": "Closed", "tone": "ink", "values": [108, 77, 173, 22, 15, 20, 145, 311, 323, 254, 342, 173, 292, 494, 717, 766, 885, 906]}], "yTicks": [0, 500, 1000, 1500], "legend": [{"tone": "r3", "name": "Opened", "line": true}, {"tone": "ink", "name": "Closed", "line": true}], "caption": "Issues I opened, and issues closed, in Smarter Weather's repositories each month. Bot-filed issues are not counted as opened. The shaded band is the gap between the two."}
```

## What building looks like now

An average working day in November: about 170 prompts typed, about 30 plans read and approved, a dozen PRs open, and 33 merged. That's the job now. I spend my days deciding what to build, describing it precisely, and judging what comes back. Most of the typing is someone else's.

In July 2025 [I wrote here](/blog/2025-07-02-how-i-built-my-personal-website/) that vibe coding is "a dangerous trap" and that "understanding your code and your product remains imperative." I still believe that. But I don't read the code anymore. At more than 30 PRs on a working day, reading every diff would be micromanaging, and it would put me right back in the critical path. Nothing gets built until I've approved what's being built, and the system checks the code against that plan: tests on almost every change, two review rounds, then CI. I still understand the code and the product. I get there through the plans and the design. I don't have a clean number for bugs that got through, so this is a process, not proof.

<blockquote class="af-pull"><p>Redirecting a design before the build costs me a sentence. After the build it costs a rewrite.</p></blockquote>

If you're building this way, three things I'd copy. Put your approval on the plan, not the diff. Review before the PR opens, so CI isn't your first reviewer. And log every run from day one; a whole section of this post comes from that log.

I'll count again next December. Until then, if you're building this way, or think I counted something wrong, I'd love to hear it. The social links are below, and thanks for reading!

## How I counted

- **Pull requests** are the ones I opened in Smarter Weather's repositories and merged, counted by the month they merged in Chicago time. Agents open them under my account, so their work counts. Bot PRs, like version bumps, don't.
- **Lines** are lines added plus lines deleted as each PR landed, not counting lockfiles and generated, vendored or data files.
- **Summer 2025** is June through August 2025. **This fall** is October and November 2026. Everything runs through November 30, 2026.
- **Working days** are days with at least one commit or pull request from me.
- **/ship numbers** come from its own run log, which records every run.
