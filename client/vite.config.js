import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  // 빌드 결과물은 저장소 최상위 dist/ 에 둔다 (Vercel 기본 출력 폴더와 같음)
  build: { outDir: path.resolve(__dirname, '../dist'), emptyOutDir: true },
  resolve: { alias: { '@shared': path.resolve(__dirname, '../shared') } },
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:3000' },
  },
});
