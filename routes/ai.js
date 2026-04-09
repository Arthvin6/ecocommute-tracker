const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');
const db = require('../database');

// Initialize Gemini with the provided API key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Helper function to get real-time weather in Mumbai
async function getMumbaiWeather() {
    try {
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=19.0760&longitude=72.8777&current=temperature_2m,weather_code&temperature_unit=celsius';
        const response = await fetch(url);
        const data = await response.json();
        
        let condition = "Sunny";
        const code = data.current.weather_code;
        if (code >= 1 && code <= 3) condition = "Cloudy";
        else if (code >= 51 && code <= 67) condition = "Rainy";
        else if (code >= 71) condition = "Stormy";

        return `${data.current.temperature_2m}°C and ${condition} in Mumbai`;
    } catch (e) {
        console.warn("Weather API failed, defaulting to generic.", e);
        return "Unknown weather";
    }
}

// Helper: retry Gemini calls up to 3 times
async function callGemini(prompt, retries = 3) {
    for (let i = 1; i <= retries; i++) {
        try {
            const result = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            return result.text;
        } catch (err) {
            console.error(`Gemini attempt ${i}/${retries}:`, err.message || err);
            if (i < retries) await new Promise(r => setTimeout(r, 2000));
        }
    }
    return null;
}

// Post endpoint for Chat Assistant
router.post('/chat', async (req, res) => {
    try {
        const prompt = req.body.prompt;
        const weatherContext = req.body.weatherContext || "Unknown";
        
        if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

        const systemPrompt = `You are a friendly, helpful Eco Commute Assistant. Answer concisely. 
The current local weather is: ${weatherContext}. If the user asks about transit, use this weather to inform your recommendation (e.g. if raining, suggest bus/train. If sunny, suggest biking/walking).
User says: ${prompt}`;

        const text = await callGemini(systemPrompt);
        if (text) {
            res.json({ response: text });
        } else {
            res.json({ response: "⚠️ The AI service is busy right now. Please try again in a moment." });
        }
    } catch (err) {
        console.error('Gemini Chat Error:', err);
        res.json({ response: "⚠️ The AI service is busy right now. Please try again in a moment." });
    }
});

// Get endpoint for Commute Insights
router.get('/insights', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    const userId = req.session.userId;

    db.all('SELECT * FROM Commutes WHERE user_id = ? ORDER BY date DESC LIMIT 15', [userId], async (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });

        if (rows.length === 0) {
            return res.json({ insights: "You haven't logged any commutes yet! Start logging your trips so I can give you personalized eco-friendly tips." });
        }

        const weatherStr = await getMumbaiWeather();
        
        const prompt = `Here is my recent commute history (JSON list of trips): ${JSON.stringify(rows)}. 
        The current weather today is ${weatherStr}. 
        Analyze my history and give me 2 or 3 short, encouraging bullet points on how I can reduce my CO2 emissions. 
        Important: Using the real-time weather, explicitly suggest whether I should take a bike, walk, or use public transit today. Calculate and state exactly how much CO2 I would save compared to driving a car (e.g. "Taking your bike instead of the car will save 2kg of CO2").
        Keep it conversational, helpful, and concise. Format as Markdown.`;
        
        const text = await callGemini(prompt);
        if (text) {
            res.json({ insights: text });
        } else {
            res.json({ insights: "⚠️ The AI service is experiencing high demand. Please click **AI Insights** again in a moment." });
        }
    });
});

module.exports = router;
