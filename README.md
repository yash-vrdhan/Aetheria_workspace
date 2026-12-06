# 🌲 Aetheria — Virtual Forest Workspace & Ambient Productivity Sanctuary

<div align="center">

![Aetheria Banner](https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=1400&q=80)

### *An immersive, living 3D virtual workstation crafted for deep work, tranquil focus, and creative flow.*

**[🌐 Live demo](https://yash-vrdhan.github.io/Aetheria_workspace/)**

[![React 19](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg?style=for-the-badge)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge)](CONTRIBUTING.md)
[![Status](https://img.shields.io/badge/Status-Active%20Sanctuary-blueviolet.svg?style=for-the-badge)](#)

[✨ Features](#-features) • [🚀 Quick Start](#-quick-start) • [⌨️ Keyboard Shortcuts](#️-keyboard-shortcuts) • [📂 Project Architecture](#-project-architecture) • [🤝 Contributing](#-contributing) • [📜 License](#-license)

</div>

---

## 🍃 Overview

**Aetheria** transforms your screen into a living, responsive natural sanctuary. It blends high-productivity workstation tools with serene nature simulation, generative lo-fi audio, real-time particle weather dynamics, and ambient audio soundscapes.

Built with **React 19**, **Vite**, and **VisionOS/macOS-inspired glassmorphism**, Aetheria features floating draggable/resizable windows, dynamic day/night biome shifting, interactive calendar scheduling, Pomodoro timers, action Kanban boards, Notion-style notes, and AI Copilot integration.

---

## ✨ Features

### 🌲 1. Living 3D Realms & Atmospheric Weather
- **Immersive 3D Realms**: Built with *three.js*, *React Three Fiber*, and *drei*:
  - *Whispering Pines*: instanced, wind-swayed forest with fireflies, light shafts, and day/night driven by your local clock.
  - *Aurora Lake*: reflective lake, shader-driven aurora, and stars.
  - *Sky Garden*: floating islands, drifting blossom petals, and clouds.
  - *Coastal Drive*: a driving scene with switchable cameras.
- **Cinematic Rendering**: Bloom, vignette, and film grain post-processing via three.js addons, a GSAP camera fly-in, and cursor-driven parallax.
- **Adaptive Performance**: Quality scales with `PerformanceMonitor` and `AdaptiveDpr`, rendering pauses when the tab is hidden, and each realm is code-split so only the active one loads.
- **2D Biomes**: Classic vector scenes (*Enchanted Pine*, *Sakura Blossoms*, *Nordic Fjords*, *Highland Mist*, *Tropical Coast*) remain available alongside the 3D realms.
- **Weather**: Clear, rain, thunderstorm (with lightning), snow, and mist, rendered in both the 3D and 2D scenes.

### 🎧 2. Ambient Audio & Focus Lo-Fi Radio
- **Multi-Channel Soundscape Mixer**: Layer individual volume controls for *Rain on Leaves*, *Forest Winds*, *Campfire Crackle*, *Night Crickets*, *Gentle Stream*, *Birds Chirping*, and *Thunder*.
- **Lo-Fi Focus Radio**: Curated relaxing music streams with play/pause, track skipping, and volume control.
- **Web Audio Engine**: Synthetic white noise, pink noise, and binaural 432Hz/528Hz alpha wave generators.

### ⏱️ 3. Pomodoro Focus Timer
- **Customizable Intervals**: Focus (25m), Short Break (5m), Long Break (15m), or custom durations.
- **Visual Progress Rings**: Color-coded circular progression tied to the active biome theme.
- **Completion Celebrations**: Satisfying sound alerts and particle confetti upon completing focus sessions.

### 📝 4. Notion-Style Notes & Sanctuary Journal
- **Rich Document Editor**: Clean markdown-supported editor with headers, lists, code blocks, checklists, and quotes.
- **Local Persistence**: Automatic saving to browser local storage — never lose your thoughts.
- **Export & Backup**: One-click Markdown (.md) export.

### 📋 5. Action Kanban Board
- **Task Management**: Organize tasks across *To-Do*, *In Progress*, and *Completed* stages.
- **Priority Tags**: Set urgent, medium, and low priority indicators.
- **Due Dates & Streaks**: Keep track of daily deliverables and productivity momentum.

### 📅 6. Interactive Calendar & Agenda
- **Monthly & Weekly View**: Navigate upcoming schedules, meetings, and project milestones.
- **Quick Event Creation**: Add events with time blocks, color categories, and reminder notifications.

### 🤖 7. Gemini & ChatGPT AI Copilot
- **Productivity Assistant**: Brainstorm ideas, draft copy, debug code, and synthesize summaries.
- **Custom System Directives**: Configurable AI tone and personality (Focus Coach, Technical Architect, Minimalist Scribe).

### 🖥️ 8. VisionOS Glass Desktop Environment
- **Draggable & Resizable Subwindows**: Arrange your ideal multi-tasking workspace layout. Window positions and sizes are remembered across reloads.
- **Interactive macOS Dock**: Quick launch, minimize, and restore windows.
- **Zen Mode (`H`)**: Hide all UI chrome with a single keystroke to immerse in the living nature backdrop.
- **Command Palette (`Cmd+K` / `Ctrl+K`)**: Lightning-fast search to switch biomes, trigger weather, open tools, or activate shortcuts. With keyboard navigation.

### 🪄 9. Motion-Powered Interface
- **Spring Animations**: Windows open, close, and minimize-to-dock with spring physics (via [Motion](https://motion.dev/)).
- **macOS Dock Magnification**: Dock icons scale smoothly under the cursor.
- **Drag-to-Reorder Kanban**: Move tasks between columns and reorder them by dragging.
- **Animated Pomodoro Ring**: Smooth, spring-driven progress for the focus timer.
- **Reduced Motion**: All animations respect the system `prefers-reduced-motion` setting.

---

## 🧰 Built With

- [three.js](https://threejs.org/) — 3D rendering engine
- [React Three Fiber](https://r3f.docs.pmnd.rs/) — React renderer for three.js
- [drei](https://drei.docs.pmnd.rs/) — Helpers for React Three Fiber
- [Motion](https://motion.dev/) — Animation library for React UI
- [GSAP](https://gsap.com/) — Camera fly-in and timeline animation
- [lucide-react](https://lucide.dev/) — Icon set
- [Vite](https://vitejs.dev/) — Build tool and dev server

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>Cmd</kbd> + <kbd>K</kbd> / <kbd>Ctrl</kbd> + <kbd>K</kbd> | Open Global Command Palette |
| <kbd>H</kbd> | Toggle Zen Immersion Mode (Hide/Show UI) |
| <kbd>Esc</kbd> | Close Active Modals / Command Palette |
| <kbd>Space</kbd> | Play / Pause Lo-Fi Focus Music |

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18.0.0 or higher)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/) or [yarn](https://yarnpkg.com/)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yash-vrdhan/Aetheria_workspace.git
   cd Aetheria_workspace
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Navigate to `http://localhost:5173` to enter the sanctuary.

### Production Build

```bash
# Build optimized production bundle
npm run build

# Preview production build locally
npm run preview
```

### Deployment

The site is deployed to GitHub Pages at <https://yash-vrdhan.github.io/Aetheria_workspace/>. Every push to `main` runs the workflow in `.github/workflows/deploy.yml`, which installs dependencies, runs `npm run build` (with the base path set to `/Aetheria_workspace/`), and publishes `dist/` through GitHub Actions. The workflow can also be run by hand from the Actions tab via `workflow_dispatch`. For GitHub Pages to serve it, the repository's Pages source must be set to **GitHub Actions** in the repository settings.

---

## 📂 Project Architecture

```text
workstation/
├── public/                 # Static public assets (icons, favicon)
├── src/
│   ├── assets/             # Biome high-resolution scenery artwork
│   ├── components/
│   │   ├── ai/             # AI Subwindow & Copilot assistant
│   │   ├── audio/          # Lo-Fi Radio Player & Ambient Soundscape Mixer
│   │   ├── background/     # 3D Canvas, Vector Forest, & Biome Scene Selector
│   │   ├── calendar/       # Interactive Agenda & Calendar Widget
│   │   ├── common/         # GlassWindow, Dock, TopBar, CommandPalette
│   │   ├── habits/         # Kanban Action Board & Habit Tracker
│   │   ├── notes/          # Notion-style Rich Markdown Editor
│   │   └── timer/          # Pomodoro Focus Timer
│   ├── hooks/              # Custom React hooks (useLocalStorage, useAudio, etc.)
│   ├── App.jsx             # Main Window Manager & Viewport Controller
│   ├── App.css             # Component-level styling & animations
│   ├── index.css           # Global tokens, glassmorphism design system & biomes
│   └── main.jsx            # Application entry point
├── .github/                # GitHub Issue & PR templates, Workflows
├── CONTRIBUTING.md         # Contribution guidelines
├── CODE_OF_CONDUCT.md     # Contributor covenant code of conduct
├── LICENSE                 # MIT License
├── package.json            # Dependencies and scripts
└── vite.config.js          # Vite configuration
```

---

## 🎨 Design System & Glassmorphism

Aetheria uses a custom CSS token-driven glassmorphism engine:

- **Backdrop Filters**: Multi-layer ultra-thin `backdrop-filter: blur(24px) saturate(180%)` for hardware-accelerated liquid glass.
- **Adaptive Ambient Glow**: Window borders and active tabs automatically adopt the active biome's accent colors (`--accent-current`, `--accent-current-glow`).
- **Typography**: Paired with [Outfit](https://fonts.google.com/specimen/Outfit), [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono).

---

## 🤝 Contributing

Contributions make the open-source community an inspiring place to learn, create, and build. Any contributions you make are **greatly appreciated**!

Please review our [Contributing Guidelines](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before getting started.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📜 License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for more information.

---

<div align="center">

Crafted with 🌲 & ☕ for productive minds everywhere.

[Back to top ↑](#-aetheria--virtual-forest-workspace--ambient-productivity-sanctuary)

</div>
