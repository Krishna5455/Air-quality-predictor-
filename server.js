// Import the Express library
const express = require('express');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// --- PAGE ROUTES ---

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'login page.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (email === 'nasa@example.com' && password === 'tempo2025') {
    res.redirect('/dashboard');
  } else {
    res.redirect('/?error=true');
  }
});

// --- API ROUTES ---

// UPDATED: Now handles location searches via query parameters
app.get('/api/weather', async (req, res) => {
    // Get the location from the query string, default to NYC if not provided
    const locationQuery = req.query.location || "New York, NY";
    
    try {
        // --- NEW: Step 1 - Geocode the location name to get coordinates ---
        const geocodeUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationQuery)}&format=json&limit=1`;
        const geocodeResponse = await fetch(geocodeUrl, {
            headers: { 'User-Agent': 'NASA Hackathon App (dev)' }
        });
        if (!geocodeResponse.ok) throw new Error('Failed to geocode location');
        const geocodeData = await geocodeResponse.json();

        if (geocodeData.length === 0) {
            return res.status(404).json({ error: 'Location not found.' });
        }
        
        const { lat, lon } = geocodeData[0];

        // Step 2: Get the grid endpoint for the coordinates from the NWS API
        const pointsUrl = `https://api.weather.gov/points/${lat},${lon}`;
        const pointsResponse = await fetch(pointsUrl, {
            headers: { 'User-Agent': 'NASA Hackathon App (dev)' }
        });
        if (!pointsResponse.ok) throw new Error('Failed to get weather points');
        const pointsData = await pointsResponse.json();

        // Step 3: Use the grid endpoint to get the actual forecast
        const forecastUrl = pointsData.properties.forecast;
        const forecastResponse = await fetch(forecastUrl, {
            headers: { 'User-Agent': 'NASA Hackathon App (dev)' }
        });
        if (!forecastResponse.ok) throw new Error('Failed to get forecast');
        const forecastData = await forecastResponse.json();

        // Step 4: Send the relevant forecast data (and location name) back
        const weather = forecastData.properties.periods[0];
        weather.locationName = geocodeData[0].display_name.split(',')[0]; // Get just the city name
        res.json(weather);

    } catch (error) {
        console.error("API Error:", error.message);
        res.status(500).json({ error: 'Failed to fetch weather data.' });
    }
});

// --- START THE SERVER ---
app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});

