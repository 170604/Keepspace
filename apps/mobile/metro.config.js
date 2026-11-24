const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Watch all files in monorepo root & packages (including realpath targets on C:)
config.watchFolders = [
  monorepoRoot,
  'C:/data up 30-07-25/projects/keepspace',
  'C:/data up 30-07-25/projects/keepspace/node_modules',
];

// 2. Resolve modules from mobile and root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
  'C:/data up 30-07-25/projects/keepspace/apps/mobile/node_modules',
  'C:/data up 30-07-25/projects/keepspace/node_modules',
];

// 3. Allow hierarchical lookup for pnpm symlinked dependencies
config.resolver.disableHierarchicalLookup = false;

module.exports = config;
