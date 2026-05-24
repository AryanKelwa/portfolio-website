require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Provide environment variables to the frontend
app.get('/api/config', (req, res) => {
  res.json({
    GOOGLE_SHEET_WEBHOOK_URL: process.env.GOOGLE_SHEET_WEBHOOK_URL,
    SITE_OWNER: process.env.SITE_OWNER,
    SITE_EMAIL: process.env.SITE_EMAIL,
    SITE_PHONE: process.env.SITE_PHONE,
    SITE_LINKEDIN: process.env.SITE_LINKEDIN,
  });
});

// Fallback to index.html for any other requests
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
