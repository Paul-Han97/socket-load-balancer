module.exports = {
  apps: [
    {
      name: 'socket-load-balancer-3000',
      script: 'dist/main.js',
      exec_mode: 'fork',
      instances: 1,
      env: {
        APP_PORT: 3000,
      },
    },
    {
      name: 'socket-load-balancer-3001',
      script: 'dist/main.js',
      exec_mode: 'fork',
      instances: 1,
      env: {
        APP_PORT: 3001,
      },
    },
    {
      name: 'socket-load-balancer-3002',
      script: 'dist/main.js',
      exec_mode: 'fork',
      instances: 1,
      env: {
        APP_PORT: 3002,
      },
    },
  ],
};
