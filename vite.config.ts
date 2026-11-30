import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {spawn, type ChildProcess} from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function isPortListening(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({port, host});
    socket.setTimeout(400);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
  });
}

function flaskBackendPlugin(): Plugin {
  let flaskProc: ChildProcess | null = null;
  let starting = false;

  return {
    name: 'markethub-flask-backend',
    async configureServer(server) {
      if (starting) return;
      starting = true;
      const alreadyRunning = await isPortListening(5000);
      if (!alreadyRunning) {
        flaskProc = spawn('python3', ['-m', 'backend.run'], {
          cwd: __dirname,
          stdio: 'inherit',
          env: {...process.env, FLASK_PORT: '5000', FLASK_HOST: '127.0.0.1'},
        });
        flaskProc.on('error', (err) => {
          console.error('[MarketHub] Failed to launch Flask backend:', err.message);
        });
      }

      server.httpServer?.once('close', () => {
        if (flaskProc && !flaskProc.killed) {
          flaskProc.kill('SIGTERM');
          flaskProc = null;
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      flaskBackendPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
