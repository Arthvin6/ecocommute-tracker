# Eco Commute Tracker - Deployment Guide

Since this project uses Node.js, Express, and SQLite (a file-based database), the ideal deployment platform must support both a running Node server and persistent file storage. Traditional serverless platforms (like Vercel or Netlify) are strictly for stateless apps and do not permanently store SQLite databases. 

We recommend the following completely FREE, beginner-friendly options for college projects.

---

## 🚀 Option 1: Glitch.com (Highly Recommended for College Projects)
Glitch provides a completely free, persistent, online environment that runs Node.js and SQLite out-of-the-box.

### Steps:
1. Create a free account on [Glitch.com](https://glitch.com/).
2. Click **New Project** > **Import from GitHub** (or **Glitch Hello Node** and zip upload your files).
3. If importing via GitHub:
   - Push your `EcoCommute` folder (including `package.json`, `server.js`, `database.js`, `routes/`, and `public/`) to a public GitHub repository. (Exclude `node_modules`).
   - Paste the GitHub Repo URL into Glitch.
4. Glitch will automatically run `npm install` and start the server using your `package.json`'s main file. 
5. If you need to specify the start script, ensure your `package.json` contains:
   \`\`\`json
   "scripts": {
       "start": "node server.js"
   }
   \`\`\`
6. **Important for SQLite on Glitch**: Move your `.db` database file path to a `.data/` folder (e.g., `./.data/ecocommute.db`) to ensure Glitch does not restart your server every time the database updates.
7. Click **"Preview"** to see your live web application!

---

## ☁️ Option 2: Render.com (Professional Alternative)
Render provides free web services, which are great for Node.js. 

### Steps:
1. Create a free account on [Render](https://render.com/).
2. Upload this project to a GitHub repository.
3. On Render's dashboard, click **New +** -> **Web Service**.
4. Connect your GitHub repository.
5. Setup Configuration:
   - **Environment**: Node
   - **Build Command**: \`npm install\`
   - **Start Command**: \`node server.js\`
6. Click **Create Web Service**. 
7. *Note*: The SQLite database on Render's free tier will reset when the server spins down. For a permanent production database, you would migrate to Render's managed PostgreSQL database. For a college presentation, the free tier SQLite behavior is usually sufficient for a quick live demo.

---

## 💻 Option 3: Local Demonstration (Offline/Localhost)
For college presentations, running locally is the fastest and safest guarantee against Wi-Fi failures in the classroom.

### Steps:
1. Ensure Node.js is installed on your Windows/Mac.
2. Open terminal in the `EcoCommute/` folder.
3. Run:
   \`\`\`bash
   npm install
   node server.js
   \`\`\`
4. Open your browser and navigate to \`http://localhost:3000\`.
5. You can present directly, smoothly, and without internet latency!
