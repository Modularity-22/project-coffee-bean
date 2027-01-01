const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle the prebuilt SQLite snapshot (assets/data/coffee.db) and, for web,
// the sql.js WebAssembly build (see src/catalogue.web.tsx).
config.resolver.assetExts.push('db', 'wasm');

module.exports = config;
