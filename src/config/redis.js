const { createClient } = require('redis');

let redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

if (redisUrl && !redisUrl.startsWith('redis://') && !redisUrl.startsWith('rediss://')) {
    if (!redisUrl.includes(':')) {
        redisUrl = `redis://${redisUrl}:6379`;
    } else {
        redisUrl = `redis://${redisUrl}`;
    }
}

const redisClient = createClient({
    url: redisUrl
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
