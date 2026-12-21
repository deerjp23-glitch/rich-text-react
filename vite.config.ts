import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'style',
    },
    sourcemap: true,
    emptyOutDir: true,
    rollupOptions: {
      // 运行时依赖（react-markdown / remark-gfm）打进产物，满足"零外部依赖"约束
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});
