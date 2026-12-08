const jwt = require('jsonwebtoken')
const blacklistTokenModel = require('../models/blacklist.model')
const { redisClient } = require('../config/redis')

async function authUser(req, res, next) {
    const token = (req.headers.authorization && req.headers.authorization.split(" ")[1]) || req.cookies.token
    if (!token) {
        return res.status(401).json({
            message: "Token not provided",
        })
    }

    let isTokenBlacklisted = false

    // 1. In-memory sub-millisecond Redis check
    if (redisClient.isOpen) {
        try {
            const cachedBlacklist = await redisClient.get(`blacklist:${token}`)
            if (cachedBlacklist) {
                isTokenBlacklisted = true
            }
        } catch (err) {
            console.error("[Redis] Blacklist lookup error:", err.message)
        }
    }

    // 2. Fallback to MongoDB if not found in Redis or Redis is unavailable
    if (!isTokenBlacklisted) {
        const mongoBlacklist = await blacklistTokenModel.findOne({ token })
        if (mongoBlacklist) {
            isTokenBlacklisted = true
        }
    }

    if (isTokenBlacklisted) {
        return res.status(401).json({
            message: "Token is Invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
        next()
    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token"
        })
    }
}

module.exports = { authUser }