module.exports = {
  apps: [
    {
      name: "nexgen-backend",
      script: "server.js",
      cwd: "/var/www/nexgen",
      env: {
        NODE_ENV: "production",
        PORT: 5001,
        DB_HOST: "127.0.0.1",
        DB_USER: "root",
        DB_PASSWORD: "CHANGE_ME",
        DB_NAME: "nexgen_db"
      }
    }
  ]
};
