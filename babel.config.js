module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Bundles the generated SQL migrations as strings.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
