const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URI || 'redis://localhost:6379'
});

redisClient.on('connect', () => {
    console.log('Connected to Redis successfully');
});

redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err.message);
});

async function connectToRedis() {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
        }
    } catch (err) {
        console.error('Failed to connect to Redis:', err.message);
    }
}

module.exports = { redisClient, connectToRedis };
