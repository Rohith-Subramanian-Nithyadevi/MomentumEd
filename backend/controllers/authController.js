const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, role = 'student' } = req.body;
        if (![name, email, password].every((v) => typeof v === 'string' && v.trim())) {
            return res.status(400).json({ message: 'Name, email and password are required.' });
        }

        // Admins are created from environment variables, never through registration
        if (!['student', 'teacher', 'advisor'].includes(role)) {
            return res.status(403).json({ message: 'This role cannot be registered publicly.' });
        }

        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: 'User already exists' });

        const isVerified = role === 'student';
        const user = await User.create({ name, email, password, role, isVerified });
        
        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            token: generateToken(user._id)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            if (!user.isVerified) {
                return res.status(403).json({ message: 'Your account is pending Admin verification.' });
            }
            res.json({
                _id: user._id, name: user.name, email: user.email, role: user.role, token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};