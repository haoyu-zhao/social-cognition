import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()], build:{rollupOptions:{output:{manualChunks:{katex:['katex'],react:['react','react-dom/client']}}}}, test: { include: ['tests/**/*.test.ts'], testTimeout: 60000 } });
