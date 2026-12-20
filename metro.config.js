const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Lets the generated migrations import their .sql files.
config.resolver.sourceExts.push('sql');

module.exports = config;
