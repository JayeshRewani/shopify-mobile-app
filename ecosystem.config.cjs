const path = require("node:path");

// react-router-serve does not load .env itself, so Node reads it via --env-file.
// The file is re-read on every `pm2 reload`.
module.exports = {
  apps: [
    {
      name: "appmint",
      cwd: __dirname,
      script: path.join(__dirname, "node_modules/@react-router/serve/bin.js"),
      args: "./build/server/index.js",
      node_args: "--env-file=.env",
      env: {
        NODE_ENV: "production",
      },
      max_memory_restart: "800M",
      time: true,
    },
  ],
};
