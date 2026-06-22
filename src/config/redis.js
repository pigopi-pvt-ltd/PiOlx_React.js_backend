// const { createClient } = require('redis');

// // Enforce critical environment variables in production
// if (process.env.NODE_ENV === 'production' && !process.env.REDIS_URL) {
//   console.error('FATAL ERROR: REDIS_URL environment variable is missing.');
//   process.exit(1);
// }

// const redisClient = createClient({
//   // url: process.env.REDIS_URL || 'redis://localhost:6379'
// });

// // Keep the event listener to catch stream errors after the initial connection
// redisClient.on('error', (err) => {
//   console.error('Redis Client Stream Error:', err);
// });

// // Export a connection function so the caller controls when it connects
// const connectRedis = async () => {
//   try {
//     await redisClient.connect();
//     console.log('Redis connected successfully');
//   } catch (err) {
//     console.error('Failed to connect to Redis on startup:', err);
//     // Fail-fast: exit the process so PM2 / Docker knows the app failed to boot
//     process.exit(1);
//   }
// };

// module.exports = {
//   redisClient,
//   connectRedis
// };
