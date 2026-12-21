import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// 預設建置給 GitHub Pages（/react-reversi-game/）；--mode worker 建置給 reversi.yanchen.app 的 Worker（根路徑，讀 .env.worker）；
// --mode crazygames 從 src/crazygames/index.html 建置 CrazyGames 版（相對路徑）到 dist-crazygames/
export default defineConfig(({ mode }) => {
  if (mode === 'crazygames') {
    return {
      root: here('./src/crazygames'),
      base: './',
      envDir: here('.'),
      plugins: [react()],
      build: { outDir: here('./dist-crazygames'), emptyOutDir: true },
    };
  }
  return {
    base: mode === 'worker' ? '/' : '/react-reversi-game/',
    plugins: [react()],
    build: {
      outDir: mode === 'worker' ? 'build-worker' : 'build',
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
      include: ['src/**/*.test.{js,jsx}', 'server/**/*.test.js'],
    },
  };
});
