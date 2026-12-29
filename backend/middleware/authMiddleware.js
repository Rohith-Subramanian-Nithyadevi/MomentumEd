const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
    try {
        const { id } = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
        req.user = await User.findById(id).select('-password');
    } catch {
        return res.status(401).json({ message: 'Not authorized, token failed' });
    }
    if (!req.user) return res.status(401).json({ message: 'Account no longer exists' });
    if (!req.user.isVerified) {
        return res.status(403).json({ message: 'Your account is pending Admin verification.' });
    }
    next();
};

const restrictTo = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'You do not have permission to perform this action' });
    }
    next();
};

module.exports = { protect, restrictTo };
