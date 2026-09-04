# Contributing to Aetheria

First off, thank you for considering contributing to **Aetheria**! It's people like you that make Aetheria such an inspiring tool for focus, tranquility, and productivity.

Following these guidelines helps to communicate that you respect the time of the developers managing and developing this open source project. In return, they should reciprocate that respect in addressing your issue, assessing changes, and helping you finalize your pull requests.

---

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [What Can I Contribute?](#what-can-i-contribute)
3. [Development Setup](#development-setup)
4. [Pull Request Workflow](#pull-request-workflow)
5. [Git Commit Message Conventions](#git-commit-message-conventions)
6. [Code Style & Best Practices](#code-style--best-practices)
7. [Reporting Bugs](#reporting-bugs)
8. [Suggesting Enhancements](#suggesting-enhancements)

---

## Code of Conduct

This project and everyone participating in it is governed by the [Aetheria Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to the project maintainers.

---

## What Can I Contribute?

- **New Biomes & Environments**: Add new atmospheric settings (e.g., Deep Cyberpunk Rain, Autumn Aspen Grove, Desert Oasis).
- **Soundscape Mixers**: Add high-fidelity spatial audio channels and generative audio loops.
- **Productivity Widgets**: Propose or build lightweight widgets (e.g., Daily Habit Tracker, Flashcards, Calculator, Whiteboard).
- **Bug Fixes & Performance**: Optimize canvas rendering, frame rate, particle physics, or window management.
- **Accessibility & Internationalization**: Improve keyboard navigation, ARIA landmarks, and multi-language support.

---

## Development Setup

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** (or **pnpm** / **yarn**)
- **Git**

### 2. Fork & Clone
```bash
# Clone your fork
git clone https://github.com/<your-username>/Aetheria_workspace.git
cd Aetheria_workspace

# Add upstream remote
git remote add upstream https://github.com/yash-vrdhan/Aetheria_workspace.git
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:5173` in your browser.

### 5. Build Verification
Before submitting code, ensure that the production build completes without warnings or errors:
```bash
npm run build
npm run lint
```

---

## Pull Request Workflow

1. **Create a topic branch** from `main`:
   ```bash
   git checkout -b feature/my-amazing-feature
   # or
   git checkout -b fix/window-drag-glitch
   ```

2. **Make your changes** cleanly with regular, atomic commits.
3. **Test thoroughly** across multiple window sizes, biomes, and browsers (Chrome, Firefox, Safari).
4. **Push to your fork**:
   ```bash
   git push origin feature/my-amazing-feature
   ```
5. **Open a Pull Request** against `main` on the upstream repository.
6. Provide a clear description of the changes, screenshots/GIFs if UI-related, and link any relevant issues.

---

## Git Commit Message Conventions

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` A new feature for the user
- `fix:` A bug fix
- `docs:` Documentation only changes
- `style:` Changes that do not affect the meaning of the code (white-space, formatting, etc.)
- `refactor:` A code change that neither fixes a bug nor adds a feature
- `perf:` A code change that improves performance
- `test:` Adding missing tests or correcting existing tests
- `chore:` Changes to the build process, auxiliary tools, or libraries

**Examples:**
```text
feat(audio): add binaural beat frequency modulation
fix(window): prevent subwindow drag coordinates from overflowing screen
docs(readme): update keyboard shortcuts reference table
perf(particles): optimize snow particle canvas rendering loop
```

---

## Code Style & Best Practices

- **React 19 Hooks**: Use functional components and custom hooks for shared state or side effects.
- **Glassmorphism CSS Tokens**: Rely on existing CSS variables in `src/index.css` (e.g., `--glass-bg`, `--accent-current`, `--border-glass`) rather than hardcoded RGB/HEX values.
- **Clean Components**: Keep UI widgets self-contained in `src/components/<feature>/`.
- **State Persistence**: When adding user preferences or widget states, use the `useLocalStorage` hook so data persists across browser sessions.

---

## Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates. When filing a bug:
- Use the **Bug Report Template**.
- Provide clear steps to reproduce the issue.
- Include your browser version and OS.
- Attach screenshots or console error logs if available.

---

## Suggesting Enhancements

Feature requests and design ideas are very welcome!
- Use the **Feature Request Template**.
- Explain why this enhancement would be useful to Aetheria users.
- Provide mockups, sketches, or reference links if applicable.

---

Thank you for helping build a calmer, more focused virtual workstation! 🌲✨
