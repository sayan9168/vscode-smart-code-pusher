# Smart Code Pusher 🚀

**Describe → Generate → Commit → Push**

A lightweight but powerful VS Code extension that lets you scaffold real project files from a natural language description and push them to GitHub in one flow.

## Features

- **Scaffold from description**  
  Command: `Smart Code Pusher: Scaffold Project from Description`  
  Example inputs:
  - `React + TypeScript todo app with local storage`
  - `Python FastAPI CRUD API`
  - `Node Express API`

- **Generate single useful files**  
  React components, FastAPI routers, Express routes, HTML+Tailwind, README templates.

- **One-click Commit & Push**  
  `Smart Code Pusher: Commit & Push` — runs `git add .` → `git commit` → `git push`.

## Installation (Development)

```bash
git clone https://github.com/sayan9168/vscode-smart-code-pusher.git
cd vscode-smart-code-pusher
npm install
npm run compile
```

Then press `F5` in VS Code to launch the Extension Development Host.

## How to use

1. Open any folder in VS Code.
2. `Ctrl+Shift+P` → **Smart Code Pusher: Scaffold Project from Description**
3. Type your idea (Bengali or English works).
4. Files appear instantly.
5. `Ctrl+Shift+P` → **Smart Code Pusher: Commit & Push**

## Roadmap (easy to extend)

- [ ] Real LLM integration (Ollama / Grok / OpenAI)
- [ ] More templates (Next.js, Flutter, Django, Svelte…)
- [ ] Auto `git init` + remote creation via GitHub API
- [ ] Diff preview before writing files

## Author

**Sayan Mahata** ([@sayan9168](https://github.com/sayan9168))  
System Architect & Security Researcher · Sayanox

MIT License
