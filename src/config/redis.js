const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Keep the event listener to catch stream errors after the initial connection
redisClient.on('error', (err) => {
    console.error('Redis Client Stream Error:', err);
});

// Export a connection function so the caller controls when it connects
const connectRedis = async () => {
    try {
        await redisClient.connect();
        console.log('Redis connected successfully');
    } catch (err) {
        console.error('Failed to connect to Redis on startup:', err);
        // process.exit(1);
    }
};

module.exports = {
    redisClient,
    connectRedis
};
