<img src="docs/readme/banner_en.jpg" width="100%" alt="ai-trap-dungeon — Trap dungeon keeper, AI that learns dungeons by dying in them. Solo personal project, Dec 2026, built with an AI coding tool (Claude), web game. 587k deaths (150M training steps), 60% on the first try (1,000 unseen dungeons), 76% on the 20th try (with the notebook passed on). On the right, a challenger walks the dungeon with a lamp among pots left by those who died before">

<div align="center">

![C](https://img.shields.io/badge/C-rules_and_network-A8B9CC?logo=c&logoColor=black) ![WebAssembly](https://img.shields.io/badge/WebAssembly-SIMD-654FF0?logo=webassembly&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-Canvas_2D-F7DF1E?logo=javascript&logoColor=black) ![Node.js](https://img.shields.io/badge/Node.js-automated_tests-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222222?logo=github&logoColor=white) ![License](https://img.shields.io/badge/code-MIT-blue)

**Play now → [moriochoradio.github.io/ai-trap-dungeon](https://moriochoradio.github.io/ai-trap-dungeon/)**

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A web game where AI challengers wearing cooking pots die countless times in a dungeon under a kitchen and learn to survive. It is a solo personal project made with an AI coding tool (Claude); what I did and what AI did are listed [below](#work-split-with-ai). Built-in help, such as path calculations and scoring rules, is written down too.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>Watch AI challengers work out a map by dying over and over. Building traps comes as a side dish</td></tr>
<tr><th align="left">Period · Team</th><td>Dec 30 – 31, 2026 · solo (7 commits before this documentation update)</td></tr>
<tr><th align="left">Stack</th><td>C (rules and network, WebAssembly SIMD) · JavaScript · Canvas 2D · web workers · Node.js built-in test runner · GitHub Pages</td></tr>
<tr><th align="left">My role</th><td><b>Changed the direction of the candidate: center it on AI dying its way through maps rather than on placing traps, with varied maps full of resources, items and variables. Public repository and GitHub Pages deployment</b></td></tr>
<tr><th align="left">Key results</th><td>On 1,000 dungeons not used in training, challengers clear <b>60%</b> on the first try and <b>76%</b> on the 20th, after inheriting the notebook (a challenger with 586,999 deaths). Newborns clear 0%<br>A rule bot following a hand-written order clears 42% on the first try and 43% on the 10th in the same dungeons<br>Of 33 automated tests, the <b>26 for rules and the network pass</b> (run on 2026-12-31). The 7 page tests need an install and were not run for this update</td></tr>
</table>

<p align="center">
<a href="#1-why-i-built-it">Why I built it</a> ·
<a href="#2-what-it-does">What it does</a> ·
<a href="#3-how-i-built-it">How I built it</a> ·
<a href="#4-results-and-limits">Results and limits</a> ·
<a href="#5-review">Review</a> ·
<a href="#code-and-running-it">Code and running it</a>
</p>

## 1. Why I built it

The first candidate was a game about placing traps. I wanted more to watch AI challengers get to know a map by dying again and again, so that process was moved to the center of the game.

| Problem | Today | This project |
|---|---|---|
| **What&nbsp;deaths&nbsp;are&nbsp;for** | If failed runs vanish, you cannot see what was learned | Pots pile up where challengers died, and the next one inherits the previous notebook |
| **Memorizing&nbsp;or&nbsp;learning** | Doing well on one map does not say whether it memorized the way or learned to survive | Tested on dungeons that never appeared in training |
| **Things&nbsp;to&nbsp;decide** | A map that only asks for a path is dull | Health, food and lamp oil run down and the bag has three slots. It must choose what to pick up and when to go around |

## 2. What it does

Finding the golden ladle at the end of the dungeon is a win. When hungry, each step costs health; when the lamp goes out, only the next tiles are visible and the notebook cannot be read. A lit lamp shows far, but easily wakes Muk, the sleeping acorn-jelly monster.

<img src="docs/readme/screens_en.jpg" width="100%" alt="Three game pictures (the game's text is in Korean). 1 Watch: on the live page, a newborn challenger enters the first dungeon, with bars for health, food and oil. 2 Be the keeper: a rubber-glove hand picks a tile for a trap. 3 Compare: three challengers after 30 runs each in the same dungeon. The one with no deaths, on the left, mostly dies in the first room; the one with 7,000 deaths gets further in; the one with 587,000 deaths, on the right, leaves only a few pots">

<p align="center"><sub>1 is the live page on 2026-12-31; 2 and 3 are game pictures that were already in the repository. This game does not use 3D. The game's text is in Korean.</sub></p>

| User | What they can do |
|---|---|
| **Someone watching** | See generations from no deaths to 587,000 deaths in turn, and compare three of different experience in the same dungeon. "도전자 눈으로" (through the challenger's eyes) hides what the challenger does not know |
| **The dungeon keeper** | Run the dungeon for five days. Mix effect, trigger and visibility into traps and place them within a budget. More pots mean more points, but if nobody can clear it you must close |
| **Someone raising AI** | Let your own browser teach a newborn challenger, on one dungeon only or wandering through many |

## 3. How I built it

The rules and the neural network are one set of C code. It is built natively for training and as WebAssembly for the browser, so the training world and the game world do not drift apart. One small network (hidden layers 128, 64) picks one of twelve actions and is adjusted toward higher scores in practice dungeons that are built anew (PPO reinforcement learning). No machine-learning library or outside AI service is used.

```mermaid
flowchart LR
    R[Direction changed<br/>learning by dying at the center] --> G[Build dungeons<br/>only clearable ones]
    G --> S[Rules<br/>traps · hunger · lamp · Muk]
    S --> O[What the challenger knows<br/>seen tiles · notebook · bag]
    O --> N[Network 128, 64<br/>twelve actions]
    N --> S
    S --> D[Death<br/>leaves a pot and notebook]
    D --> O
    D --> L[PPO learning<br/>adjust network by score]
    L --> N
    S --> V[Screen<br/>Canvas 2D]
    V --> P[Publish · deploy<br/>GitHub Pages]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class G,S,O,N,D,L,V plain
```

<p align="center"><sub>Thick red border = steps I decided and did · gray = parts made with the AI coding tool (Claude)</sub></p>

There is no command such as "eat when hungry" or "avoid traps" in the code. **But there was help.** Within the known map, the number of steps and the direction to an item or the ladle are calculated and given. Actions that are impossible are masked out. During training, small scores were given not only for the ladle and for dying but also for new tiles, opened doors and picked-up items. The full list is in the [measurement notes](docs/results.md#도와준-것).

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tools** | Proposed the candidate games, rule design, code, challenger training, measurement, pictures, docs and this README update. All 7 commits carry a Claude co-author line |
| **Me** | Changed the direction of the candidate: center it on AI challengers working through maps by dying countless times rather than on placing traps, include varied maps with resources, items and variables, and keep trap building as a side dish. Created the public repository and deployed it to GitHub Pages |

<table>
<tr><th width="90" align="left">Situation</th><td>Trained challengers kept switching the lamp on and off until they starved. With it on they saw the earlier notes, with it off they forgot them, and they cannot remember their previous thought.</td></tr>
<tr><th align="left">Action</th><td>Changed the rules so that a wick, once touched, cannot be touched again for eight steps, and trained again (commit <code>7e98ba9</code>).</td></tr>
<tr><th align="left">Result</th><td>Challengers trained under the new rule clear 75% on the 10th try, and <b>49%</b> if the lamp is taken away, so they do rely on the lamp and the notebook. There is no record of the score before the change.</td></tr>
</table>

## 4. Results and limits

Below are the results of sending 20 challengers in a row into each of 1,000 dungeons built from seeds not used in training.

| Deaths so far | First try | 20th try, with the notebook passed on |
|---:|---:|---:|
| 0 | 0% | 0% |
| 2,501 | 21% | 23% |
| 18,615 | 46% | 60% |
| 97,596 | 53% | 67% |
| 586,999 | **60%** | **76%** |

| Item | Result |
|---|---|
| Use&nbsp;of&nbsp;the&nbsp;notebook | If the notebook is wiped each time, even the 10th try stays at **60%** (1,000 dungeons, 10 tries each) |
| Not&nbsp;memorizing | A challenger that practiced only "공짜 잔칫상" (Free Feast) for 1.5 million steps clears it **100%** of the time, but unseen dungeons only **1%** |
| Re-check | Re-measuring the five stages in the table with the packed challengers gave the same values within 3 percentage points (2026-12-31) |
| Tests | `npm test`: **26 pass** (Node 22, 2026-12-31) |

> [!WARNING]
> **Limits** — This is one training run, not repeated with other seeds. One in ten unseen dungeons is never cleared in twenty tries. Hunger is the most common cause, and it is weak in dungeons short of oil or crowded with Muks and traps. Throwing a rice ball to hold Muk in place is hardly ever used. It was not checked on a real phone.

## 5. Review

After a first version of the dungeon rules and the four modes, the lamp rule was changed, retrained challengers were put in, and placing traps on a phone was made easier. The more they had died, the better they cleared unseen dungeons, but there was also a stage where knowing the way made them run straight on and starve.

**If I did it again**, I would train from scratch with other seeds as well, to check that this result is not one lucky run.

## Code and running it

| Location | Contents |
|---|---|
| [`core/`](core) | Rules, dungeon building, network and learning (C) |
| [`src/`](src) | Screen and the four modes, eight hand-drawn dungeons (`maps.js`) |
| [`data/brains.js`](data/brains.js) | Eight challengers from different training stages |
| [`tools/`](tools) · [`tests/`](tests) | Training, measuring and build tools · 26 rule and network tests, 7 page tests |

```bash
git clone https://github.com/MoriochoRadio/ai-trap-dungeon.git
cd ai-trap-dungeon
start index.html     # Windows. Use open on macOS, xdg-open on Linux
npm test             # 26 rule and network tests. No install needed
npm install && npm run test:page   # 7 page tests
```

The game needs only a browser; nothing to install, build or configure. Records stay in your own browser.

## More

| Document | Contents |
|---|---|
| [Measurement&nbsp;notes](docs/results.md) | Full stage tables, removing one thing at a time, the help given, what does not work (in Korean) |
| [Development&nbsp;guide](docs/development.md) | File by file, how to draw a dungeon, retraining (in Korean) |
| [Project&nbsp;notes](docs/프로젝트_기록.md) | The entire previous README (in Korean) |

<sub>No external data · all graphics are drawn by code · the fonts Do Hyeon and Gothic A1 (OFL) are only loaded from Google Fonts · code [MIT License](LICENSE) · third-party items [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
