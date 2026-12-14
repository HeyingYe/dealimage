import terser from '@rollup/plugin-terser';

const input = 'src/index.js';
const name = 'DealImage';

export default {
  input,
  output: [
    { file: 'dist/dealimage.esm.js', format: 'es' },
    { file: 'dist/dealimage.cjs', format: 'cjs', exports: 'default' },
    { file: 'dist/dealimage.umd.js', format: 'umd', name, exports: 'default' },
    { file: 'dist/dealimage.umd.min.js', format: 'umd', name, exports: 'default', plugins: [terser()] },
  ],
};
