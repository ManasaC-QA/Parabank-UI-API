const fs = require('fs');
const path = require('path');

const artifactsDir = path.join(__dirname, 'artifacts');

if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
}