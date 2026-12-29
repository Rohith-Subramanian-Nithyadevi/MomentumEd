const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/doubts', require('./routes/doubtRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/assignments', require('./routes/assignmentRoutes'));

// Must come last
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({ message: err.status ? err.message : 'Internal Server Error' });
});

module.exports = app;
