import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export function activate(context: vscode.ExtensionContext) {
    console.log('Smart Code Pusher is now active!');

    // Command 1: Scaffold project from natural language description
    const scaffoldCmd = vscode.commands.registerCommand('smartCodePusher.scaffold', async () => {
        const description = await vscode.window.showInputBox({
            prompt: 'Project describe করো (বাংলা বা English) — যেমন: "React + TypeScript todo app with local storage"',
            placeHolder: 'e.g. Python FastAPI CRUD API with SQLite',
            ignoreFocusOut: true
        });

        if (!description) {
            return;
        }

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('আগে একটা folder খোলো (File > Open Folder)');
            return;
        }

        const root = workspaceFolders[0].uri.fsPath;

        // Simple keyword-based template engine (expandable to real AI later)
        const files = generateScaffold(description.toLowerCase());

        if (files.length === 0) {
            vscode.window.showWarningMessage('কোনো matching template পাইনি। Description আরো specific করো।');
            return;
        }

        // Create files
        for (const file of files) {
            const fullPath = path.join(root, file.path);
            const dir = path.dirname(fullPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(fullPath, file.content, 'utf8');
        }

        vscode.window.showInformationMessage(`✅ ${files.length} টা file তৈরি হয়েছে! এখন Commit & Push করতে পারো।`);
        
        // Optionally open the main file
        if (files[0]) {
            const doc = await vscode.workspace.openTextDocument(path.join(root, files[0].path));
            await vscode.window.showTextDocument(doc);
        }
    });

    // Command 2: Commit & Push
    const commitPushCmd = vscode.commands.registerCommand('smartCodePusher.commitAndPush', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('Workspace খোলা নেই');
            return;
        }

        const root = workspaceFolders[0].uri.fsPath;
        const config = vscode.workspace.getConfiguration('smartCodePusher');
        const defaultMsg = config.get<string>('autoCommitMessage') || 'feat: scaffolded by Smart Code Pusher';
        const branch = config.get<string>('defaultBranch') || 'main';

        const commitMsg = await vscode.window.showInputBox({
            prompt: 'Commit message',
            value: defaultMsg
        });

        if (!commitMsg) return;

        try {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Committing & Pushing...',
                cancellable: false
            }, async () => {
                // git add .
                await execAsync('git add .', { cwd: root });
                
                // git commit
                try {
                    await execAsync(`git commit -m "${commitMsg.replace(/"/g, '\\"')}"`, { cwd: root });
                } catch (e: any) {
                    // maybe nothing to commit
                    if (!e.stdout?.includes('nothing to commit')) {
                        throw e;
                    }
                }

                // git push
                await execAsync(`git push -u origin ${branch}`, { cwd: root });
            });

            vscode.window.showInformationMessage('🚀 Successfully pushed to GitHub!');
        } catch (err: any) {
            const msg = err.stderr || err.message || String(err);
            vscode.window.showErrorMessage(`Git error: ${msg}`);
            
            // Helpful tips
            if (msg.includes('not a git repository')) {
                vscode.window.showInformationMessage('এই folder এ git init করো আগে: git init && git remote add origin <url>');
            }
        }
    });

    // Command 3: Generate single file
    const generateFileCmd = vscode.commands.registerCommand('smartCodePusher.generateFile', async () => {
        const fileType = await vscode.window.showQuickPick([
            { label: 'React Component (.tsx)', value: 'react' },
            { label: 'Python FastAPI Route', value: 'fastapi' },
            { label: 'Node Express Route', value: 'express' },
            { label: 'Simple HTML + Tailwind', value: 'html' },
            { label: 'README.md template', value: 'readme' }
        ], { placeHolder: 'কোন ধরনের file চাও?' });

        if (!fileType) return;

        const name = await vscode.window.showInputBox({
            prompt: 'File / Component name',
            placeHolder: 'TodoList'
        });

        if (!name) return;

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) return;

        const root = workspaceFolders[0].uri.fsPath;
        let filePath = '';
        let content = '';

        switch (fileType.value) {
            case 'react':
                filePath = path.join(root, 'src', 'components', `${name}.tsx`);
                content = `import React from 'react';\n\ninterface ${name}Props {\n  // props\n}\n\nexport const ${name}: React.FC<${name}Props> = () => {\n  return (\n    <div className="p-4">\n      <h2 className="text-xl font-bold">${name}</h2>\n    </div>\n  );\n};\n\nexport default ${name};\n`;
                break;
            case 'fastapi':
                filePath = path.join(root, 'app', 'routers', `${name.toLowerCase()}.py`);
                content = `from fastapi import APIRouter\n\nrouter = APIRouter(prefix="/${name.toLowerCase()}", tags=["${name}"])\n\n@router.get("/")\ndef get_${name.toLowerCase()}():\n    return {"message": "Hello from ${name}"}\n`;
                break;
            case 'express':
                filePath = path.join(root, 'routes', `${name.toLowerCase()}.js`);
                content = `const express = require('express');\nconst router = express.Router();\n\nrouter.get('/', (req, res) => {\n  res.json({ message: 'Hello from ${name}' });\n});\n\nmodule.exports = router;\n`;
                break;
            case 'html':
                filePath = path.join(root, `${name.toLowerCase()}.html`);
                content = `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${name}</title>\n  <script src="https://cdn.tailwindcss.com"></script>\n</head>\n<body class="bg-gray-900 text-white min-h-screen flex items-center justify-center">\n  <h1 class="text-4xl font-bold">${name}</h1>\n</body>\n</html>\n`;
                break;
            case 'readme':
                filePath = path.join(root, 'README.md');
                content = `# ${name}\n\n## Description\n\nProject generated with **Smart Code Pusher**.\n\n## Getting Started\n\n\\'\'\'bash\nnpm install\nnpm start\n\\'\'\\'\'\n\n## License\nMIT\n`;
                break;
        }

        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(filePath, content, 'utf8');

        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc);
        vscode.window.showInformationMessage(`✅ ${path.basename(filePath)} তৈরি হয়েছে!`);
    });

    context.subscriptions.push(scaffoldCmd, commitPushCmd, generateFileCmd);
}

export function deactivate() {}

/**
 * Very lightweight keyword-based scaffolder.
 * Later you can plug real LLM (Ollama / Grok API) here.
 */
function generateScaffold(desc: string): { path: string; content: string }[] {
    const files: { path: string; content: string }[] = [];

    // React + TypeScript Todo
    if (desc.includes('react') && (desc.includes('todo') || desc.includes('todos'))) {
        files.push({
            path: 'package.json',
            content: `{\n  "name": "todo-app",\n  "private": true,\n  "version": "0.0.0",\n  "type": "module",\n  "scripts": {\n    "dev": "vite",\n    "build": "tsc && vite build",\n    "preview": "vite preview"\n  },\n  "dependencies": {\n    "react": "^18.2.0",\n    "react-dom": "^18.2.0"\n  },\n  "devDependencies": {\n    "@types/react": "^18.2.0",\n    "@types/react-dom": "^18.2.0",\n    "@vitejs/plugin-react": "^4.0.0",\n    "typescript": "^5.0.0",\n    "vite": "^5.0.0"\n  }\n}`
        });
        files.push({
            path: 'src/App.tsx',
            content: `import { useState, useEffect } from 'react';\n\ninterface Todo {\n  id: number;\n  text: string;\n  done: boolean;\n}\n\nfunction App() {\n  const [todos, setTodos] = useState<Todo[]>(() => {\n    const saved = localStorage.getItem('todos');\n    return saved ? JSON.parse(saved) : [];\n  });\n  const [input, setInput] = useState('');\n\n  useEffect(() => {\n    localStorage.setItem('todos', JSON.stringify(todos));\n  }, [todos]);\n\n  const addTodo = () => {\n    if (!input.trim()) return;\n    setTodos([...todos, { id: Date.now(), text: input, done: false }]);\n    setInput('');\n  };\n\n  return (\n    <div style={{ maxWidth: 500, margin: '40px auto', fontFamily: 'system-ui' }}>\n      <h1>Smart Todo</h1>\n      <div style={{ display: 'flex', gap: 8 }}>\n        <input\n          value={input}\n          onChange={e => setInput(e.target.value)}\n          onKeyDown={e => e.key === 'Enter' && addTodo()}\n          placeholder="New todo..."\n          style={{ flex: 1, padding: 8 }}\n        />\n        <button onClick={addTodo}>Add</button>\n      </div>\n      <ul>\n        {todos.map(t => (\n          <li key={t.id} style={{ textDecoration: t.done ? 'line-through' : 'none' }}>\n            <input\n              type="checkbox"\n              checked={t.done}\n              onChange={() =>\n                setTodos(todos.map(x => x.id === t.id ? { ...x, done: !x.done } : x))\n              }\n            />\n            {t.text}\n          </li>\n        ))}\n      </ul>\n    </div>\n  );\n}\n\nexport default App;\n`
        });
        files.push({
            path: 'src/main.tsx',
            content: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nReactDOM.createRoot(document.getElementById('root')!).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>\n);\n`
        });
        files.push({
            path: 'index.html',
            content: `<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>Smart Todo</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`
        });
        files.push({
            path: 'vite.config.ts',
            content: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n});\n`
        });
        files.push({
            path: 'tsconfig.json',
            content: `{\n  "compilerOptions": {\n    "target": "ES2020",\n    "useDefineForClassFields": true,\n    "lib": ["ES2020", "DOM", "DOM.Iterable"],\n    "module": "ESNext",\n    "skipLibCheck": true,\n    "moduleResolution": "bundler",\n    "allowImportingTsExtensions": true,\n    "resolveJsonModule": true,\n    "isolatedModules": true,\n    "noEmit": true,\n    "jsx": "react-jsx",\n    "strict": true\n  },\n  "include": ["src"]\n}\n`
        });
    }

    // FastAPI basic
    else if (desc.includes('fastapi') || (desc.includes('python') && desc.includes('api'))) {
        files.push({
            path: 'main.py',
            content: `from fastapi import FastAPI\nfrom pydantic import BaseModel\n\napp = FastAPI(title="Smart API")\n\nclass Item(BaseModel):\n    name: str\n    price: float\n\n@app.get("/")\ndef root():\n    return {"message": "Hello from Smart Code Pusher"}\n\n@app.post("/items/")\ndef create_item(item: Item):\n    return item\n\nif __name__ == "__main__":\n    import uvicorn\n    uvicorn.run(app, host="0.0.0.0", port=8000)\n`
        });
        files.push({
            path: 'requirements.txt',
            content: `fastapi\nuvicorn[standard]\npydantic\n`
        });
        files.push({
            path: 'README.md',
            content: `# FastAPI Project\n\nGenerated by **Smart Code Pusher**\n\n```bash\npip install -r requirements.txt\npython main.py\n```\n`
        });
    }

    // Express basic
    else if (desc.includes('express') || desc.includes('node api')) {
        files.push({
            path: 'package.json',
            content: `{\n  "name": "smart-express-api",\n  "version": "1.0.0",\n  "main": "index.js",\n  "scripts": {\n    "start": "node index.js",\n    "dev": "node --watch index.js"\n  },\n  "dependencies": {\n    "express": "^4.18.2"\n  }\n}\n`
        });
        files.push({
            path: 'index.js',
            content: `const express = require('express');\nconst app = express();\nconst port = process.env.PORT || 3000;\n\napp.use(express.json());\n\napp.get('/', (req, res) => {\n  res.json({ message: 'Hello from Smart Code Pusher' });\n});\n\napp.listen(port, () => {\n  console.log(\`Server running on http://localhost:\${port}\`);\n});\n`
        });
    }

    // Fallback simple README
    if (files.length === 0) {
        files.push({
            path: 'README.md',
            content: `# Project\n\nDescription: ${desc}\n\nGenerated with Smart Code Pusher.\n`
        });
    }

    return files;
}
