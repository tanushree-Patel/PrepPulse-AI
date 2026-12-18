const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const { redisClient } = require('../config/redis');

/**
 * AI Endpoints Rate Limiter
 * Limits expensive LLM calls (Gemini/Puppeteer) per user or IP
 * Backed by Redis distributed store
 */
const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // Limit each IP or logged-in user to 20 AI requests per window
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    passOnStoreError: true, // Allow requests through if Redis is temporarily unavailable
    store: new RedisStore({
        sendCommand: (...args) => {
            if (!redisClient.isOpen) {
                return Promise.resolve(null);
            }
            return redisClient.sendCommand(args);
        },
        prefix: 'rl:ai:'
    }),
    keyGenerator: (req) => {
        // Rate limit by User ID if authenticated, else by normalized client IP
        return req.user?.id || ipKeyGenerator(req.ip);
    },
    handler: (req, res) => {
        return res.status(429).json({
            message: "Too many AI generation requests. Please try again after 15 minutes.",
            retryAfterMinutes: 15
        });
    }
});

module.exports = {
    aiLimiter
};
