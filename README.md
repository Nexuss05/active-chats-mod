<p align="center">
  <img src="assets/banner.png" alt="Active Chats, a Claude Code mod for the Claude desktop app: a panel that lists every running chat with its project and a 3D pixel icon, and lights up yellow the ones that finished, need an answer or failed" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Claude Code mod and plugin" src="https://img.shields.io/badge/Claude%20Code-mod%20%2B%20plugin-6C5CFF">
  <img alt="Works in the Code tab of the Claude desktop app" src="https://img.shields.io/badge/works%20in-Claude%20desktop%20%7C%20Code%20tab-8A5CFF">
  <img alt="Platform: macOS" src="https://img.shields.io/badge/platform-macOS-black">
</p>

# Active Chats: a Claude Code mod that keeps every running chat in sight (Claude desktop, Code tab, macOS)

**A Claude Code mod that adds a panel beside the conversation with all your active chats, their projects and how each one stands.** When a chat finishes, asks you something or fails, its row turns yellow and moves to the top. One click opens it, so you stop scrolling the sidebar to find out who is waiting for you.

It was made for days with a dozen chats working at once on different projects. The look and the icons come from the [Aura Design skill](https://github.com/Nexuss05/aura-design-skill): the pixels are rendered from its real shaders.

| What you see | How it behaves |
|---|---|
| One row per active chat: project, title, state | Reads the states again every six seconds |
| A 3D pixel icon for each project | The same icon in every chat, for good |
| Yellow rows for the chats that need you | They go back to normal once you open them |
| Two live counts: working and news | Sorted by name in each group, so rows don't jump around while chats work |
| The chat you are in, marked | It never lights up: you are already reading it |
| A small version when the panel is minimized | The two counts and the first four yellow rows |

## What the panel looks like

<img src="assets/active-chats-demo.gif" align="right" width="300" alt="Animated demo of the Active Chats panel with made-up chats: four chats work, one finishes and turns yellow, another asks a question and turns yellow, then a click opens it and its row goes back to normal, in light and dark mode">

- **A header with two numbers:**
  - how many chats are working right now, beside a ring that floats while they do;
  - how many have news, in a tile that turns all yellow as soon as there is one;
  - side by side at any panel width, with nothing drawn over the words.
- **Three groups, always in the same order:**
  - news first: waiting for you, then failed, then finished;
  - then the chats at work;
  - then the quiet ones you used in the last 24 hours.
- **Project icons:**
  - ten Aura objects in four colors, on an ink tile;
  - each new project gets a free one and keeps it;
  - the icon floats gently while its chat is working.
- **Yellow means "look here":** a full yellow row with its reason written on it, not a small dot.
- **Projects by name:** the row shows the folder the chat works in. A chat in a worktree goes under the repository it was cut from.
- **Light and dark:** it follows the theme of the app.
- **Accessibility built in:**
  - the state is always written, never told by color alone;
  - every row has a spoken label with project, title and state;
  - Reduce Motion stops the icons.

<sub>The demo is a drawing of the panel made with the mod's own icons and made-up chats, not a screenshot of real ones.</sub>

<br clear="right">

### The ten project icons at a glance

<p align="center">
  <img src="assets/objects.png" alt="The ten Aura objects used as project icons: ring, blob, coins, orb, heart, shield, flame, hourglass, cube and speech bubble, on the dithered light field and on ink" width="100%">
</p>

Ring, blob, coins, orb, heart, shield, flame, hourglass, cube and bubble, each in violet, cyan, lime or coral: 40 different icons. No two projects share one until you have more than 40.

## What the mod does

<p align="center"><img src="assets/what-it-does.png" alt="The five steps of the Active Chats mod: list every active chat, give each project an icon, watch the states, light up yellow the chats with news, open a chat with one click" width="100%"></p>

1. **Lists the chats:**
   - it asks the Claude app for its open sessions, up to 60;
   - it keeps the ones with something going on, plus the quiet ones of the last day;
   - archived chats stay out.
2. **Gives each project an icon**, and remembers it, so the same project looks the same in every chat and after a restart.
3. **Watches the states:**
   - it reads them again every six seconds;
   - only while the panel is open and its chat is on screen, so ten open chats don't ask ten times;
   - if the app is still starting, it tries again for about two minutes.
4. **Lights up the news:** the row turns yellow, moves to the top and says why.
5. **Opens a chat with one click**, in the same copy of the Claude app you are using.

## Chat states

<p align="center"><img src="assets/states.png" alt="One panel, five states: waiting, failed and finished light up yellow; working and idle stay quiet. The states come from the Claude app" width="100%"></p>

The state comes from the Claude app itself, the same one the sidebar uses. The labels in the panel are in Italian:

| State | On the row | What it means |
|---|---|---|
| Waiting | `TI ASPETTA`, yellow | Claude asked a question or needs a permission |
| Failed | `ERRORE`, yellow | The turn stopped with an error |
| Finished | `FINITO`, yellow | The turn ended and you haven't read it yet |
| Working | in the `AL LAVORO` group, icon floating | Claude is on it |
| Idle | in the `FERME, ULTIME 24 ORE` group | Nothing new, used in the last day |
| This chat | `SEI QUI` | The chat you are in |

To change the words, edit `LABEL` and the section names in `hooks/register.tsx`.

## Try it without your chats

<p align="center"><img src="assets/tests.png" alt="Terminal with claude plugin validate and claude plugin test: nine tests pass on made-up chats" width="100%"></p>

The tests draw the panel on made-up chats with a fake clock, so nothing of yours is read or opened:

```bash
git clone https://github.com/Nexuss05/active-chats-mod.git && cd active-chats-mod
claude plugin validate .
claude plugin test .
```
They check that news come first and in yellow, that a click opens the right chat, that a finished chat lights up by itself and clears once read, that two projects never share an icon, and that nothing is read while the chat is out of view.

## Install

<p align="center"><img src="assets/install.png" alt="Install the Active Chats mod in Claude Code from the Claude desktop app, a terminal session, a shell or a local folder" width="100%"></p>

### Option A: from a terminal (recommended)

In a Claude Code terminal session:
```
/plugin marketplace add Nexuss05/active-chats-mod
/plugin install chat-attive@active-chats-mod
```
Or from a shell:
```bash
claude plugin marketplace add Nexuss05/active-chats-mod
claude plugin install chat-attive@active-chats-mod
```
Choose the **user** scope to have the panel in every project. Updates arrive with `/plugin marketplace update`.

### Option B: from the Claude desktop app

1. Next to the message box, click **+**, then **Plugins**.
2. Choose **Add marketplace** and type `Nexuss05/active-chats-mod`.
3. Choose **Add plugin** and pick **chat-attive**.

The exact menu labels may change.

### Option C: one line

```
/plugin install chat-attive --marketplace Nexuss05/active-chats-mod
```
Answer `y` to add the marketplace, then choose the scope.

### Option D: from a local folder

To change the mod and use your own version:
```bash
git clone https://github.com/Nexuss05/active-chats-mod.git
claude plugin marketplace add ./active-chats-mod
claude plugin install chat-attive@active-chats-mod
```

### After the install

The panel opens by itself in every **new** chat of the Code tab. Chats that were already open get it when they restart.

To turn it off:
```bash
claude plugin disable chat-attive@active-chats-mod
```

## Use it

<p align="center"><img src="assets/use-it.png" alt="Example: a chat about a settings page with the Active Chats panel on the right, where two chats of other projects are lit up yellow" width="100%"></p>

There is nothing to learn:
- *work in one chat* and keep the panel beside it;
- *a row turns yellow*: that chat finished, failed or waits for you;
- *click it* and that chat opens;
- *closed the panel?* Type `/chat-attive` and it comes back;
- *short on space?* Minimize it: the counts and the first yellow rows stay visible.

### What the mod will *not* do on its own

These stay with you, by design:
- answering, stopping, renaming or archiving a chat: it only reads the list and opens the one you click;
- approving or changing what Claude does: it has no hook on tool calls, prompts or permissions. The install screen shows a general warning because Claude Code can't inspect a mod's code by itself; the three events it uses are `session.start`, `command.run` and `ui.render`;
- sending anything anywhere: it makes no network calls. It reads chat titles, folders and states to draw them, and saves only one thing on your Mac, the list of project names with their icon numbers.

## Structure

```
.claude-plugin/              Claude Code plugin + marketplace manifests
hooks/
  hooks.json                 names the module to load
  register.tsx               the mod: start-up, timer, /chat-attive command, panel drawing
  chats.ts                   which chats to show, their project, state and order
  aura.ts                    Aura colors, icon assignment, SVG icons
  art.ts                     pixel data of the ten objects, generated from the Aura shaders
types/index.d.ts             the values the panel keeps
tests/panel.test.tsx         nine tests on made-up chats
assets/                      README images
```

## Requirements

- The Claude desktop app for macOS, with the Code tab.
- A Claude Code version that supports mods (hooks modules). Built and tested on 2.1.358.
- No packages to install and nothing to configure.

The list of chats comes from the desktop app's own tools, so in a plain terminal session the panel doesn't open. Those tools are part of the app and may change with an update: if the panel stops filling up, please open an issue.

## Contributing

Issues and pull requests are welcome. Use the **Mod feedback** issue form and attach screenshots, especially when a row looks wrong, a state doesn't match the sidebar or a click opens nothing. Hide the names of private projects first. Changes are merged after the maintainer's review. See [SECURITY.md](SECURITY.md) for reporting security problems privately.

## Disclaimer

Not affiliated with Anthropic or Apple. Claude and Claude Code belong to Anthropic, macOS and SF Pro to Apple; the mod uses the fonts of the app and never bundles them.

## License

MIT. See [LICENSE](LICENSE).

---

<sub>Keywords: Claude Code mod, Claude Code plugin, Claude desktop app, Code tab, active chats, active sessions, parallel sessions, multiple Claude Code sessions, session manager, session list, session switcher, side panel, sidebar, chat status, status panel, notifications, needs input, finished turn, unread chats, multitasking with AI agents, parallel agents, agent dashboard, worktrees, hooks module, plugin hooks, ui.render, pane, macOS, Aura design, dithering, pixel art icons, pixel art 3D, vibe coding, developer tools, productivity, Anthropic.</sub>
