const path = require('path');

const CLIENTLIB_JS_DIR = path.resolve(
  __dirname,
  '..',
  'ui.apps',
  'src',
  'main',
  'content',
  'jcr_root',
  'apps',
  'hybrid',
  'clientlibs',
  'clientlib-react',
  'js'
);

module.exports = {
  entry: path.resolve(__dirname, 'src', 'index.js'),
  output: {
    path: CLIENTLIB_JS_DIR,
    filename: 'react-island.js',
    clean: true
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', ['@babel/preset-react', { runtime: 'automatic' }]]
          }
        }
      }
    ]
  },
  resolve: {
    extensions: ['.js', '.jsx']
  },
  performance: { hints: false }
};
