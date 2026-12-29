import { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'lapwing',
  globalStyle: 'src/global/global.css',
  outputTargets: [{ type: 'www', serviceWorker: null }],
  testing: {
    testPathIgnorePatterns: ['/node_modules/', '/.stencil/', '/www/', '/scripts/'],
  },
};
