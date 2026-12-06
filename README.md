# CodeGapper

**Learn code by writing it back from memory.** Paste any JavaScript and CodeGapper blanks out the parts worth remembering: function names, properties, operators, keywords. You fill them back in. It works like a worksheet for code, and it comes with all 75 LeetCode 75 problems built in.

**[Try it in your browser →](https://albertshkhyan.github.io/codegapper-playground/)** No sign-up needed, and it works offline once loaded.

![CodeGapper worksheet: a LeetCode solution with gaps, one typo flagged, one hint used](./docs/screenshots/worksheet-light.png)

Reading a solution makes you feel like you know it. Writing it back shows whether you do. CodeGapper turns any snippet into active recall practice in one click, so you stop rereading and start retrieving.

## What you can do

**Turn any JavaScript into a worksheet.** CodeGapper parses your code into an AST, so gaps land on real syntax and never on half a word. You choose what gets blanked: function calls, properties, operators, variables, keywords, object keys, and string, number or boolean literals. Use Easy, Medium or Hard, or set your own gap count and exclusions.

**Get graded like a person would grade you.** Equivalent answers count as correct: `'a'` matches `"a"`, `x=>x` matches `x => x`, and a trailing `;` doesn't matter. Near misses such as `lenght` get a wavy underline and a "so close" instead of a flat wrong.

**Ask for a hint instead of the answer.** Stuck on one gap? Press `⌘/` to see how the answer starts, then its shape, then the answer itself. You reveal only what you need, and the results bar counts how many hints you used.

**Practise the LeetCode 75 study plan.** One click adds all 75 problems as sessions. They come in the official order, each with a short summary, its difficulty and a link to the problem. Every solution is original, readable JavaScript, and tests check that each one returns the right answers.

![Sessions list with the LeetCode 75 collection and progress on each problem](./docs/screenshots/sessions-light.png)

**Keep your practice organised.** Save worksheets as sessions, group them, and drag to reorder. Add notes, mark each one To do, In progress or Completed, and search or sort the list. Import and export everything as JSON.

**Use it anywhere.** It has light and dark themes, works on your phone, and installs as an app that keeps working offline. Nothing leaves your browser: sessions are stored locally.

<p>
  <img src="./docs/screenshots/worksheet-dark.png" alt="Dark theme worksheet" width="72%">
  &nbsp;
  <img src="./docs/screenshots/mobile-light.png" alt="Worksheet on a phone" width="22%">
</p>

## Keyboard first

| Keys | Action |
| --- | --- |
| `⌘ Enter` | Check answers |
| `⌘ G` | New gaps |
| `Enter` / `Shift Enter` | Next / previous gap |
| `⌘ /` | Hint for the current gap |
| `⌘ S` | Save session |

On Windows and Linux, use `Ctrl` instead of `⌘`.

## Run it locally

You need Node.js 18 or newer.

```bash
git clone https://github.com/albertshkhyan/codegapper-playground.git
cd codegapper-playground
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build |
| `npm test` | Run the Vitest suite |
| `npm run lint` | ESLint |

## How it works

1. **Parse.** [Acorn](https://github.com/acornjs/acorn) turns your code into an AST, keeping exact source positions.
2. **Collect.** The gap engine walks the tree and collects the nodes that match your settings, then filters out exclusions such as single-letter names or built-ins.
3. **Select.** It picks a varied set of gaps, sorted by position.
4. **Segment.** The code is split into text and gap segments. Filling every gap with its answer always gives back your original code exactly, and tests check this.
5. **Grade.** Each answer is compared token by token, so formatting differences never count as mistakes.

### Built with

React 19, TypeScript, Vite, Zustand, Tailwind CSS, Acorn, Monaco Editor, Prism and Vitest. It is a PWA built with vite-plugin-pwa.

### Project layout

```text
src/
├── app/components/        UI: worksheet, editor, results bar, sessions, dialogs
├── collections/           Built-in practice sets (LeetCode 75), loaded on demand
├── shared/lib/gapEngine/  Parsing, gap selection, answer matching, hints
├── store/                 Zustand stores
├── hooks/                 Theme, focus trap, swipe to close, PWA install
└── utils/                 Session storage, import and export
```

### Add your own collection

Drop a `name.collection.json` file into `src/collections/` and it shows up as an **Add …** button in Sessions. The file needs a `problems` array, and each item needs a `title` and `code`. Each item can also have a `difficulty`, a `url` and a `description`. A top-level `gapSettings` object sets how every problem in the collection is gapped.

## Roadmap

Next up: attempt history, weak-spot practice, smarter gap placement, worksheets you can share by link, printable worksheets, and TypeScript and JSX support. See [ROADMAP.md](./ROADMAP.md).

## Contributing

Issues and pull requests are welcome. Before you open a PR, run `npm test`, `npm run lint` and `npm run build`.

## Thanks

[Acorn](https://github.com/acornjs/acorn) · [Monaco Editor](https://microsoft.github.io/monaco-editor/) · [Prism](https://prismjs.com/) · [Zustand](https://github.com/pmndrs/zustand)

LeetCode is a trademark of LeetCode LLC. CodeGapper is not affiliated with LeetCode. The collection links to each problem on leetcode.com and contains only original summaries and solutions.
