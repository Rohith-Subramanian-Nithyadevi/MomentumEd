require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const ensureAdmin = require('./utils/ensureAdmin');

for (const name of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[name]) {
        console.error(`Missing required environment variable: ${name}. See .env.example.`);
        process.exit(1);
    }
}

mongoose.connect(process.env.MONGO_URI).then(async () => {
    console.log('✅ MongoDB Connected Successfully');
    await ensureAdmin();
}).catch((err) => {
    console.error('❌ MongoDB Connection Error:', err);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
