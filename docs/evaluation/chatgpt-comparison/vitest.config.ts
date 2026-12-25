import base from '../../../frontend/vite.config'

// Runs only the script of this folder, with the setup of the site's own tests.
export default {
  ...base,
  root: '.',
  server: { fs: { allow: ['..'] } },
  resolve: { preserveSymlinks: true },
  test: { ...base.test, include: ['../docs/evaluation/chatgpt-comparison/*.test.tsx'] },
}
