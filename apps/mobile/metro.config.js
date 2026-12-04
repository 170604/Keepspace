const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Watch all files in monorepo root & packages (portable relative resolution)
config.watchFolders = [
  monorepoRoot,
];

// 2. Resolve modules from mobile and root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// 3. Allow hierarchical lookup for pnpm symlinked dependencies
config.resolver.disableHierarchicalLookup = false;

module.exports = config;
