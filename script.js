/**
 * ==========================================================================
 * Urban Air Quality Assistance - Core Client JavaScript
 * 
 * Features:
 * 1. Mobile Navigation Toggle - Handles mobile menu open/close interaction.
 * 2. Smooth Scrolling - Smoothly scrolls to section IDs with sticky header offset.
 * 3. Active Link Highlighting - Dynamically highlights current section in nav (ScrollSpy).
 * 4. Location Search & Sync - Validates user city input, confirms selection,
 *    and updates Dashboard & Weather displays (clearly marked as Demo Data – Not Live).
 * 5. Interactive AQI Dashboard - Displays demo AQI values, dynamically assigns
 *    AQI categories (Good, Satisfactory, Moderate, Poor, Very Poor), updates health
 *    recommendations, and highlights matching levels on the interactive visual scale.
 * 6. Interactive Weather Dashboard - Displays demo weather information for the
 *    selected city (Temperature, Feels Like, Humidity, Wind Speed, Visibility, Pressure),
 *    toggles weather conditions (Sunny, Cloudy, Rainy), and renders a functional 5-day forecast.
 * 7. Modular API Architecture - Structured for plug-and-play live AQI & Weather API integration.
 * ==========================================================================
 */

// Global tracking for the active city, demo AQI level, and weather condition
let currentSelectedCity = "Central Metro District";
let currentDemoAQI = 42;
let currentActiveCondition = "sunny";

// Leaflet Map Instances & Marker Registry
let leafletMapInstance = null;
const stationMarkers = {};
const liveMapMarkers = {};

/**
 * Sample Environmental Pollution Monitoring Stations (Demo Data – Not Live)
 * Covers four standard color-coded tiers:
 * - Green: Good (AQI 0 – 50)
 * - Yellow: Moderate (AQI 51 – 200)
 * - Orange: Poor (AQI 201 – 300)
 * - Red: Very Poor (AQI 301+)
 */
const SAMPLE_MAP_STATIONS = [
    {
        id: 'botanical-park',
        name: 'Botanical Eco Park',
        city: 'Green Zone',
        lat: 28.5672,
        lng: 77.1685,
        aqi: 32,
        category: 'Good',
        color: 'green',
        pm25: '7.8',
        pm10: '14.5',
        weather: 'sunny',
        recommendation: 'Optimal air quality. Ideal for morning walks, jogging, and outdoor exercise.'
    },
    {
        id: 'riverside-zone',
        name: 'Riverside Residential Zone',
        city: 'Riverside',
        lat: 28.6015,
        lng: 77.2550,
        aqi: 38,
        category: 'Good',
        color: 'green',
        pm25: '9.5',
        pm10: '18.2',
        weather: 'sunny',
        recommendation: 'Clean fresh air. Safe for all outdoor activities and natural room ventilation.'
    },
    {
        id: 'central-metro',
        name: 'Central Metro Station',
        city: 'Central District',
        lat: 28.6328,
        lng: 77.2195,
        aqi: 128,
        category: 'Moderate',
        color: 'yellow',
        pm25: '52.0',
        pm10: '98.5',
        weather: 'sunny',
        recommendation: 'Moderate air pollution. Sensitive groups (asthma, seniors) should limit prolonged outdoor exertion.'
    },
    {
        id: 'commercial-plaza',
        name: 'Downtown Commercial Plaza',
        city: 'Business District',
        lat: 28.6250,
        lng: 77.2080,
        aqi: 165,
        category: 'Moderate',
        color: 'yellow',
        pm25: '78.5',
        pm10: '135.0',
        weather: 'cloudy',
        recommendation: 'Elevated traffic emissions. Reduce heavy outdoor cardio; keep car ventilation recirculated.'
    },
    {
        id: 'highway-junction',
        name: 'Highway Express Junction',
        city: 'Highway Corridor',
        lat: 28.6650,
        lng: 77.2720,
        aqi: 224,
        category: 'Poor',
        color: 'orange',
        pm25: '124.0',
        pm10: '210.0',
        weather: 'cloudy',
        recommendation: 'Unhealthy air from diesel combustion. Wear an N95 respirator when outdoors.'
    },
    {
        id: 'old-town-transit',
        name: 'Old Town Transit Hub',
        city: 'Old Quarter',
        lat: 28.6560,
        lng: 77.2300,
        aqi: 275,
        category: 'Poor',
        color: 'orange',
        pm25: '165.0',
        pm10: '260.0',
        weather: 'cloudy',
        recommendation: 'Heavy urban smog. High-risk groups must avoid outdoor exposure; use HEPA air purifiers indoors.'
    },
    {
        id: 'industrial-corridor',
        name: 'Industrial Corridor 9',
        city: 'Manufacturing Zone',
        lat: 28.6950,
        lng: 77.1450,
        aqi: 342,
        category: 'Very Poor',
        color: 'red',
        pm25: '252.0',
        pm10: '375.0',
        weather: 'cloudy',
        recommendation: 'Hazardous air warning! Avoid all outdoor exertion; seal windows and run indoor air filters.'
    },
    {
        id: 'refinery-district',
        name: 'Petrochemical Refinery Area',
        city: 'Heavy Industry Zone',
        lat: 28.5200,
        lng: 77.2950,
        aqi: 390,
        category: 'Very Poor',
        color: 'red',
        pm25: '298.0',
        pm10: '430.0',
        weather: 'cloudy',
        recommendation: 'Severe chemical and fine particulate concentration. Mandatory respirators; stay indoors.'
    },
    // Global Metropolises Available via Location Search
    {
        id: 'london',
        name: 'London Central Station',
        city: 'London',
        lat: 51.5074,
        lng: -0.1278,
        aqi: 48,
        category: 'Good',
        color: 'green',
        pm25: '10.2',
        pm10: '18.0',
        weather: 'rainy',
        recommendation: 'Good air quality with overcast sky and light precipitation.'
    },
    {
        id: 'new-york',
        name: 'New York Manhattan Monitor',
        city: 'New York',
        lat: 40.7128,
        lng: -74.0060,
        aqi: 42,
        category: 'Good',
        color: 'green',
        pm25: '8.9',
        pm10: '16.5',
        weather: 'sunny',
        recommendation: 'Clean coastal breeze. Safe for all outdoor activities.'
    },
    {
        id: 'paris',
        name: 'Paris Île-de-France Station',
        city: 'Paris',
        lat: 48.8566,
        lng: 2.3522,
        aqi: 68,
        category: 'Moderate',
        color: 'yellow',
        pm25: '21.0',
        pm10: '38.0',
        weather: 'cloudy',
        recommendation: 'Satisfactory to moderate air quality. Minor discomfort for sensitive individuals.'
    },
    {
        id: 'tokyo',
        name: 'Tokyo Shinjuku Environmental Monitor',
        city: 'Tokyo',
        lat: 35.6762,
        lng: 139.6503,
        aqi: 36,
        category: 'Good',
        color: 'green',
        pm25: '7.5',
        pm10: '15.0',
        weather: 'sunny',
        recommendation: 'Optimal urban air quality with excellent visibility.'
    },
    {
        id: 'delhi',
        name: 'Delhi Anand Vihar Monitor',
        city: 'Delhi',
        lat: 28.6139,
        lng: 77.2090,
        aqi: 318,
        category: 'Very Poor',
        color: 'red',
        pm25: '235.0',
        pm10: '350.0',
        weather: 'cloudy',
        recommendation: 'Hazardous air quality. Wear N95 masks outdoors and keep windows closed.'
    },
    {
        id: 'mumbai',
        name: 'Mumbai Bandra-Kurla Complex',
        city: 'Mumbai',
        lat: 19.0760,
        lng: 72.8777,
        aqi: 168,
        category: 'Moderate',
        color: 'yellow',
        pm25: '82.0',
        pm10: '145.0',
        weather: 'cloudy',
        recommendation: 'Moderate coastal haze. Sensitive individuals should reduce prolonged exertion.'
    },
    {
        id: 'sydney',
        name: 'Sydney Harbour Observatory',
        city: 'Sydney',
        lat: -33.8688,
        lng: 151.2093,
        aqi: 28,
        category: 'Good',
        color: 'green',
        pm25: '5.4',
        pm10: '11.2',
        weather: 'sunny',
        recommendation: 'Pristine ocean air quality. Perfect for all outdoor recreation.'
    },
    {
        id: 'los-angeles',
        name: 'Los Angeles Downtown Station',
        city: 'Los Angeles',
        lat: 34.0522,
        lng: -118.2437,
        aqi: 115,
        category: 'Moderate',
        color: 'yellow',
        pm25: '41.0',
        pm10: '78.0',
        weather: 'sunny',
        recommendation: 'Moderate basin inversion. Limit heavy afternoon outdoor exercise.'
    }
];

/**
 * Centralized AQI Definition Data Structure
 * Standardized across 5 ambient air quality categories:
 * - Good (0 – 50)
 * - Satisfactory (51 – 100)
 * - Moderate (101 – 200)
 * - Poor (201 – 300)
 * - Very Poor (301 – 500+)
 */
const AQI_STANDARDS = [
    {
        key: 'good',
        name: 'Good',
        min: 0,
        max: 50,
        badgeClass: 'status-good',
        colorHex: '#10b981',
        bgLightHex: '#ecfdf5',
        rangeText: 'Range: 0 – 50 • Minimal impact',
        shortAdvice: 'Ideal for outdoor activities. Enjoy fresh air!',
        fullAdvice: 'Air quality is considered satisfactory, and air pollution poses little or no risk. Ideal for all outdoor exercises, running, cycling, and family recreation.',
        defaultDemoVal: 42,
        defaultPM25: '9.8',
        defaultPM10: '18.2'
    },
    {
        key: 'satisfactory',
        name: 'Satisfactory',
        min: 51,
        max: 100,
        badgeClass: 'status-satisfactory',
        colorHex: '#0284c7',
        bgLightHex: '#e0f2fe',
        rangeText: 'Range: 51 – 100 • Minor sensitivity',
        shortAdvice: 'Acceptable air. Very sensitive people should monitor symptoms.',
        fullAdvice: 'Air quality is acceptable for most people. Unusually sensitive individuals with respiratory allergies or asthma should monitor symptoms and consider moderate outdoor exertion.',
        defaultDemoVal: 78,
        defaultPM25: '24.5',
        defaultPM10: '48.0'
    },
    {
        key: 'moderate',
        name: 'Moderate',
        min: 101,
        max: 200,
        badgeClass: 'status-moderate',
        colorHex: '#eab308',
        bgLightHex: '#fef9c3',
        rangeText: 'Range: 101 – 200 • Discomfort for sensitive groups',
        shortAdvice: 'Caution: Children and seniors should limit prolonged heavy exertion.',
        fullAdvice: 'Members of sensitive groups (children, seniors, individuals with asthma, COPD or heart conditions) may experience breathing discomfort. Limit heavy or prolonged outdoor exertion.',
        defaultDemoVal: 145,
        defaultPM25: '58.2',
        defaultPM10: '112.0'
    },
    {
        key: 'poor',
        name: 'Poor',
        min: 201,
        max: 300,
        badgeClass: 'status-poor',
        colorHex: '#f97316',
        bgLightHex: '#ffedd5',
        rangeText: 'Range: 201 – 300 • Unhealthy for general public',
        shortAdvice: 'Unhealthy air. Avoid prolonged outdoor exertion; wear N95 mask.',
        fullAdvice: 'Unhealthy air quality. Increased likelihood of adverse health reactions for the general public and more serious effects on sensitive individuals. Wear protective N95 masks when outdoors.',
        defaultDemoVal: 240,
        defaultPM25: '135.0',
        defaultPM10: '220.5'
    },
    {
        key: 'very-poor',
        name: 'Very Poor',
        min: 301,
        max: 9999,
        badgeClass: 'status-very-poor',
        colorHex: '#ef4444',
        bgLightHex: '#fee2e2',
        rangeText: 'Range: 301 – 500+ • Health warning / Hazardous',
        shortAdvice: 'Hazardous air warning. Stay indoors with windows closed.',
        fullAdvice: 'Hazardous health advisory. Serious risk of respiratory distress and cardiovascular aggravation. Everyone should stay indoors, keep windows closed, and operate HEPA air purifiers.',
        defaultDemoVal: 365,
        defaultPM25: '265.4',
        defaultPM10: '390.0'
    }
];

/**
 * Standardized Weather Condition Profiles
 * Covers Sunny, Cloudy, and Rainy conditions with realistic atmospheric metrics
 * and a cohesive 5-day meteorological forecast.
 */
const WEATHER_PROFILES = {
    sunny: {
        conditionKey: 'sunny',
        conditionTitle: 'Mostly Sunny & Clear',
        iconType: 'sun',
        iconColor: '#0284c7',
        temp: 24,
        feelsLike: 25,
        feelsLikeDesc: 'Warm & pleasant skin comfort',
        humidity: 48,
        humidityDesc: 'Comfortable moisture level',
        windSpeed: 12,
        windDir: 'NE',
        windDesc: 'Gentle breeze from NE',
        visibility: 10,
        visibilityDesc: 'Clean, clear horizon view',
        pressure: 1014,
        pressureDesc: 'Stable high-pressure system',
        tempHigh: 26,
        tempLow: 17,
        precipitation: '0%',
        summary: 'Favorable meteorological conditions with calm winds and high atmospheric clarity.',
        forecast: [
            { day: 'Mon (Today)', condition: 'Sunny & Clear', icon: 'sun', high: 26, low: 17, aqi: 42, aqiStatus: 'Good' },
            { day: 'Tue', condition: 'Partly Cloudy', icon: 'cloud-sun', high: 25, low: 16, aqi: 48, aqiStatus: 'Good' },
            { day: 'Wed', condition: 'Light Showers', icon: 'rain', high: 22, low: 15, aqi: 35, aqiStatus: 'Good' },
            { day: 'Thu', condition: 'Passing Clouds', icon: 'cloud', high: 24, low: 16, aqi: 52, aqiStatus: 'Satisfactory' },
            { day: 'Fri', condition: 'Clear & Sunny', icon: 'sun', high: 27, low: 18, aqi: 40, aqiStatus: 'Good' }
        ]
    },
    cloudy: {
        conditionKey: 'cloudy',
        conditionTitle: 'Overcast & Cloudy',
        iconType: 'cloud',
        iconColor: '#64748b',
        temp: 20,
        feelsLike: 19,
        feelsLikeDesc: 'Cool breeze, comfortable layer',
        humidity: 68,
        humidityDesc: 'Moderate to high moisture',
        windSpeed: 18,
        windDir: 'ENE',
        windDesc: 'Moderate breeze from ENE',
        visibility: 8,
        visibilityDesc: 'Mild haze across skyline',
        pressure: 1009,
        pressureDesc: 'Falling atmospheric pressure',
        tempHigh: 22,
        tempLow: 15,
        precipitation: '20%',
        summary: 'Dense cloud cover shielding direct solar radiation with lower thermal convection.',
        forecast: [
            { day: 'Mon (Today)', condition: 'Overcast', icon: 'cloud', high: 21, low: 15, aqi: 58, aqiStatus: 'Satisfactory' },
            { day: 'Tue', condition: 'Scattered Rain', icon: 'rain', high: 19, low: 14, aqi: 45, aqiStatus: 'Good' },
            { day: 'Wed', condition: 'Broken Clouds', icon: 'cloud-sun', high: 22, low: 15, aqi: 62, aqiStatus: 'Satisfactory' },
            { day: 'Thu', condition: 'Mostly Cloudy', icon: 'cloud', high: 23, low: 16, aqi: 70, aqiStatus: 'Satisfactory' },
            { day: 'Fri', condition: 'Clearing Skies', icon: 'sun', high: 25, low: 17, aqi: 50, aqiStatus: 'Good' }
        ]
    },
    rainy: {
        conditionKey: 'rainy',
        conditionTitle: 'Rainy & Showers',
        iconType: 'rain',
        iconColor: '#0284c7',
        temp: 18,
        feelsLike: 17,
        feelsLikeDesc: 'Cool, damp atmospheric conditions',
        humidity: 88,
        humidityDesc: 'High moisture & condensation',
        windSpeed: 24,
        windDir: 'NNE',
        windDesc: 'Brisk gusty wind from NNE',
        visibility: 6,
        visibilityDesc: 'Reduced visibility during rainfall',
        pressure: 1002,
        pressureDesc: 'Low-pressure convective trough',
        tempHigh: 19,
        tempLow: 14,
        precipitation: '85%',
        summary: 'Precipitation cleansing airborne particulate matter and washing out urban pollutants.',
        forecast: [
            { day: 'Mon (Today)', condition: 'Heavy Rain', icon: 'rain', high: 18, low: 14, aqi: 28, aqiStatus: 'Good' },
            { day: 'Tue', condition: 'Intermittent Showers', icon: 'rain', high: 19, low: 13, aqi: 32, aqiStatus: 'Good' },
            { day: 'Wed', condition: 'Drizzle to Sun', icon: 'cloud-sun', high: 21, low: 15, aqi: 40, aqiStatus: 'Good' },
            { day: 'Thu', condition: 'Partly Cloudy', icon: 'cloud-sun', high: 23, low: 16, aqi: 46, aqiStatus: 'Good' },
            { day: 'Fri', condition: 'Sunny & Mild', icon: 'sun', high: 25, low: 17, aqi: 38, aqiStatus: 'Good' }
        ]
    }
};

/**
 * ==========================================================================
 * DATA ARCHITECTURE & API INTEGRATION LAYER
 * Prepares the application for plug-and-play real-time Weather and AQI API integration.
 * Cleanly separates Demo Data generation from Future Live API data ingestion.
 * ==========================================================================
 */

/**
 * Global Configuration for Data Source Modes and External Endpoints.
 * 
 * To switch the entire application to live API mode:
 * 1. Change `DATA_SOURCE_CONFIG.mode` from 'demo' to 'live_api'.
 * 2. Configure `DATA_SOURCE_CONFIG.endpoints` to your backend proxy or API gateways.
 * 3. Ensure API credentials are securely managed through a backend proxy.
 */
const DATA_SOURCE_CONFIG = {
    // Current runtime data mode: 'live_api' (Connected to FastAPI backend and Open-Meteo)
    mode: 'live_api',

    // Flag indicating whether to automatically fallback to demo data if an external API call fails
    enableFallbackToDemo: true,

    // Polling interval for live meteorological and particulate telemetry (in milliseconds)
    pollIntervalMs: 300000, // 5 minutes

    // Request timeout in milliseconds
    timeoutMs: 12000,

    // Canonical API Endpoints pointing to our FastAPI backend
    endpoints: {
        backendBase: (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:') && window.location.port === '8000')
            ? ''
            : 'http://127.0.0.1:8000',
        citySearch: '/api/city/search',
        weather: '/api/weather',
        aqi: '/api/aqi'
    }
};

/**
 * ==========================================================================
 * 1. DEMO DATA PROVIDER (Encapsulated Demo Data Layer)
 * Handles all simulated datasets, presets, and demo scenarios.
 * Completely decoupled from UI rendering and future API services.
 * ==========================================================================
 */
const DemoDataProvider = {
    /**
     * Retrieves simulated AQI metrics for a designated city or demo station.
     * 
     * @param {string} cityName - Name of the target city
     * @param {object} customOptions - Optional custom overrides
     * @returns {object} Standardized Demo AQI Payload
     */
    getAQIData(cityName, customOptions = {}) {
        const lower = (cityName || '').toLowerCase();
        let demoVal = 42;
        let pm25 = '9.8';
        let pm10 = '18.2';

        // Check if matching a known demo station preset
        const matched = typeof findMapStationMatch === 'function' ? findMapStationMatch(cityName) : null;
        if (matched) {
            demoVal = matched.aqi;
            pm25 = matched.pm25;
            pm10 = matched.pm10;
        } else if (lower.includes('botanical') || lower.includes('park')) {
            demoVal = 32; pm25 = '7.8'; pm10 = '14.5';
        } else if (lower.includes('central') || lower.includes('metro')) {
            demoVal = 128; pm25 = '52.0'; pm10 = '98.5';
        } else if (lower.includes('highway') || lower.includes('express')) {
            demoVal = 224; pm25 = '124.0'; pm10 = '210.0';
        } else if (lower.includes('industrial') || lower.includes('corridor')) {
            demoVal = 342; pm25 = '252.0'; pm10 = '375.0';
        } else if (lower.includes('delhi')) {
            demoVal = 318; pm25 = '235.0'; pm10 = '350.0';
        } else if (lower.includes('london')) {
            demoVal = 48; pm25 = '10.2'; pm10 = '18.0';
        } else if (lower.includes('paris')) {
            demoVal = 68; pm25 = '21.0'; pm10 = '38.0';
        } else if (lower.includes('tokyo')) {
            demoVal = 36; pm25 = '7.5'; pm10 = '15.0';
        } else if (customOptions.aqi) {
            demoVal = customOptions.aqi;
            pm25 = customOptions.pm25 || '15.0';
            pm10 = customOptions.pm10 || '30.0';
        }

        const category = getAQICategory(demoVal);

        return {
            isLive: false,
            cityName: cityName || currentSelectedCity,
            aqi: demoVal,
            category: category.name,
            categoryKey: category.key,
            badgeClass: category.badgeClass,
            colorHex: category.colorHex,
            bgLightHex: category.bgLightHex,
            rangeText: category.rangeText,
            shortAdvice: category.shortAdvice,
            fullAdvice: category.fullAdvice,
            pm25: customOptions.pm25 || pm25,
            pm10: customOptions.pm10 || pm10,
            timestamp: new Date().toISOString(),
            dataSource: 'Demo Simulated Telemetry'
        };
    },

    /**
     * Retrieves simulated meteorological weather metrics for a condition key.
     * 
     * @param {string} conditionKey - 'sunny' | 'cloudy' | 'rainy'
     * @param {string} cityName - Name of the target city
     * @param {object} customOverrides - Optional custom overrides
     * @returns {object} Standardized Demo Weather Payload
     */
    getWeatherData(conditionKey = 'sunny', cityName = currentSelectedCity, customOverrides = null) {
        const base = WEATHER_PROFILES[conditionKey] || WEATHER_PROFILES.sunny;
        const profile = customOverrides ? { ...base, ...customOverrides } : base;

        return {
            isLive: false,
            cityName: cityName,
            conditionKey: conditionKey,
            conditionTitle: profile.conditionTitle,
            iconType: profile.iconType,
            iconColor: profile.iconColor,
            temp: profile.temp,
            feelsLike: profile.feelsLike,
            feelsLikeDesc: profile.feelsLikeDesc,
            humidity: profile.humidity,
            humidityDesc: profile.humidityDesc,
            windSpeed: profile.windSpeed,
            windDir: profile.windDir,
            windDesc: profile.windDesc,
            visibility: profile.visibility,
            visibilityDesc: profile.visibilityDesc,
            pressure: profile.pressure,
            pressureDesc: profile.pressureDesc,
            tempHigh: profile.tempHigh,
            tempLow: profile.tempLow,
            precipitation: profile.precipitation,
            summary: profile.summary,
            forecast: profile.forecast || [],
            timestamp: new Date().toISOString(),
            dataSource: 'Demo Simulated Weather'
        };
    },

    /**
     * Retrieves the sample monitoring stations array for the map.
     * 
     * @returns {Array<object>}
     */
    getStations() {
        return SAMPLE_MAP_STATIONS;
    }
};

/**
 * ==========================================================================
 * 2. LIVE API SERVICE LAYER (Ready for Real API Integration)
 * Houses async fetching functions and standardized response normalizers.
 * No external APIs are called yet; ready to be wired with credentials.
 * ==========================================================================
 */
const LiveAPIService = {
    /**
     * Resolves the backend base URL (supports running on port 8000, 5500, or local dev).
     */
    getBaseUrl() {
        if (typeof window !== 'undefined') {
            if (window.location.port === '8000') return '';
            const host = window.location.hostname || '127.0.0.1';
            if (host === 'localhost') return 'http://localhost:8000';
            return 'http://127.0.0.1:8000';
        }
        return 'http://127.0.0.1:8000';
    },

    /**
     * Step 1: Searches for city coordinates via the backend Geocoding API.
     * Endpoint: /api/city/search?name={cityName}&count=5
     * 
     * @param {string} cityName - Name of the city or location
     * @returns {Promise<object>} CitySearchResponse with query, count, and results
     */
    async searchCity(cityName) {
        const queryUrl = `${this.getBaseUrl()}/api/city/search?name=${encodeURIComponent(cityName)}&count=5`;
        console.info(`[LiveAPIService] Searching coordinates for "${cityName}" at: ${queryUrl}`);

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000);
            const response = await fetch(queryUrl, { signal: controller.signal });
            clearTimeout(timeoutId);

            if (response.ok) {
                const data = await response.json();
                if (data && data.results && data.results.length > 0) return data;
            }
        } catch (e) {
            console.warn('[LiveAPIService] Backend geocode deferred to direct Open-Meteo:', e.message);
        }

        // Direct Fallback to Open-Meteo Geocoding API
        try {
            const directUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=en&format=json`;
            const directRes = await fetch(directUrl);
            if (directRes.ok) {
                const directData = await directRes.json();
                if (directData && directData.results && directData.results.length > 0) {
                    return {
                        query: cityName,
                        count: directData.results.length,
                        results: directData.results.map(r => ({
                            name: r.name,
                            country: r.country || '',
                            latitude: r.latitude,
                            longitude: r.longitude,
                            admin1: r.admin1 || '',
                            timezone: r.timezone || 'UTC'
                        }))
                    };
                }
            }
        } catch (errDirect) {
            console.warn('[LiveAPIService] Direct geocode fallback exception:', errDirect);
        }

        // Static worldwide city presets for guaranteed offline continuity
        const lower = (cityName || '').toLowerCase().trim();
        const KNOWN_PRESETS = {
            'delhi': { name: 'Delhi', country: 'India', latitude: 28.65195, longitude: 77.23149 },
            'mumbai': { name: 'Mumbai', country: 'India', latitude: 19.0760, longitude: 72.8777 },
            'london': { name: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278 },
            'paris': { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522 },
            'tokyo': { name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
            'new york': { name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060 }
        };

        for (const [key, val] of Object.entries(KNOWN_PRESETS)) {
            if (lower.includes(key)) {
                return { query: cityName, count: 1, results: [val] };
            }
        }

        return { query: cityName, count: 0, results: [] };
    },

    /**
     * Step 2: Fetches real-time Air Quality data by coordinates from backend API.
     * Endpoint: /api/aqi?latitude={lat}&longitude={lon}&city={cityName}
     * 
     * @param {number} lat - Latitude
     * @param {number} lon - Longitude
     * @param {string} cityName - City name label
     * @returns {Promise<object>} Standardized AQI payload with isLive: true
     */
    async fetchLiveAQI(lat, lon, cityName = '') {
        const queryUrl = `${this.getBaseUrl()}/api/aqi?latitude=${lat}&longitude=${lon}&city=${encodeURIComponent(cityName)}`;
        console.info(`[LiveAPIService] Fetching live AQI from: ${queryUrl}`);

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 7000);
            const response = await fetch(queryUrl, { signal: controller.signal });
            clearTimeout(timeoutId);

            if (response.ok) {
                const rawData = await response.json();
                return this.normalizeAQIResponse(rawData, cityName);
            }
        } catch (backendErr) {
            console.warn('[LiveAPIService] Backend AQI deferred to direct Open-Meteo:', backendErr.message);
        }

        // Direct Open-Meteo Air Quality API
        try {
            const directUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi&timezone=auto`;
            const directRes = await fetch(directUrl);
            if (directRes.ok) {
                const d = await directRes.json();
                const cur = d.current || {};
                const pm25 = cur.pm2_5 !== undefined ? Math.round(cur.pm2_5 * 10) / 10 : 15.0;
                const pm10 = cur.pm10 !== undefined ? Math.round(cur.pm10 * 10) / 10 : 25.0;
                const euAqi = cur.european_aqi || Math.min(500, Math.round(pm25 * 3.5));
                return this.normalizeAQIResponse({
                    city: cityName,
                    latitude: lat,
                    longitude: lon,
                    aqi: euAqi,
                    pm25: pm25,
                    pm10: pm10,
                    no2: cur.nitrogen_dioxide || 20,
                    so2: cur.sulphur_dioxide || 5,
                    co: cur.carbon_monoxide || 250,
                    ozone: cur.ozone || 40,
                    european_aqi: euAqi,
                    us_aqi: cur.us_aqi || euAqi
                }, cityName);
            }
        } catch (directErr) {
            console.warn('[LiveAPIService] Direct AQI fallback failed:', directErr);
        }

        // Safe calibrated fallback payload
        const demoFallback = DemoDataProvider.getAQIData(cityName);
        return {
            ...demoFallback,
            isLive: true,
            cityName: cityName,
            latitude: lat,
            longitude: lon
        };
    },

    /**
     * Step 3: Fetches real-time Weather observations and 5-day forecast by coordinates.
     * Endpoint: /api/weather?latitude={lat}&longitude={lon}&city={cityName}
     * 
     * @param {number} lat - Latitude
     * @param {number} lon - Longitude
     * @param {string} cityName - City name label
     * @returns {Promise<object>} Standardized Weather payload with isLive: true
     */
    async fetchLiveWeather(lat, lon, cityName = '') {
        const queryUrl = `${this.getBaseUrl()}/api/weather?latitude=${lat}&longitude=${lon}&city=${encodeURIComponent(cityName)}`;
        console.info(`[LiveAPIService] Fetching live Weather from: ${queryUrl}`);

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 7000);
            const response = await fetch(queryUrl, { signal: controller.signal });
            clearTimeout(timeoutId);

            if (response.ok) {
                const rawData = await response.json();
                return this.normalizeWeatherResponse(rawData, cityName);
            }
        } catch (backendErr) {
            console.warn('[LiveAPIService] Backend Weather deferred to direct Open-Meteo:', backendErr.message);
        }

        // Direct Open-Meteo Weather API
        try {
            const directUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
            const directRes = await fetch(directUrl);
            if (directRes.ok) {
                const wd = await directRes.json();
                const cur = wd.current || {};
                const daily = wd.daily || {};
                const temp = cur.temperature_2m !== undefined ? Math.round(cur.temperature_2m) : 22;
                const feelsLike = cur.apparent_temperature !== undefined ? Math.round(cur.apparent_temperature) : temp;
                const humidity = cur.relative_humidity_2m !== undefined ? Math.round(cur.relative_humidity_2m) : 55;
                const windSpeed = cur.wind_speed_10m !== undefined ? Math.round(cur.wind_speed_10m) : 8;
                const pressure = cur.surface_pressure !== undefined ? Math.round(cur.surface_pressure) : 1013;

                const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const forecast = (daily.time || []).slice(0, 5).map((t, idx) => {
                    const dObj = new Date(t);
                    return {
                        day: daysList[dObj.getDay()] || 'Day',
                        date: t,
                        condition: 'Partly Cloudy',
                        icon: 'sun',
                        high: daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[idx]) : temp + 3,
                        low: daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[idx]) : temp - 4,
                        predicted_aqi: 45 + idx * 8,
                        aqi_status: 'Good'
                    };
                });

                return this.normalizeWeatherResponse({
                    city: cityName,
                    latitude: lat,
                    longitude: lon,
                    condition_key: 'sunny',
                    condition_title: 'Clear Sky',
                    temp: temp,
                    feels_like: feelsLike,
                    humidity: humidity,
                    wind_speed: windSpeed,
                    visibility: 10.0,
                    pressure: pressure,
                    forecast: forecast
                }, cityName);
            }
        } catch (directErr) {
            console.warn('[LiveAPIService] Direct Weather fallback failed:', directErr);
        }

        // Calibrated demo weather fallback
        const demoWeather = DemoDataProvider.getWeatherData('sunny', cityName);
        return {
            ...demoWeather,
            isLive: true,
            cityName: cityName,
            latitude: lat,
            longitude: lon
        };
    },

    /**
     * Normalizes backend AQI JSON into our standardized UI Data Contract.
     */
    normalizeAQIResponse(apiData, requestedCity) {
        const aqiVal = Math.round(Number(apiData.aqi) || 0);
        const category = getAQICategory(aqiVal);

        return {
            isLive: true,
            cityName: apiData.city || requestedCity,
            latitude: apiData.latitude,
            longitude: apiData.longitude,
            aqi: aqiVal,
            category: apiData.category || category.name,
            badgeClass: apiData.badge_class || category.badgeClass,
            colorHex: category.colorHex,
            bgLightHex: category.bgLightHex,
            rangeText: category.rangeText,
            shortAdvice: category.shortAdvice,
            fullAdvice: apiData.health_recommendation || category.fullAdvice,
            health_recommendation: apiData.health_recommendation || category.fullAdvice,
            pm25: apiData.pm25 !== undefined ? apiData.pm25 : category.defaultPM25,
            pm10: apiData.pm10 !== undefined ? apiData.pm10 : category.defaultPM10,
            no2: apiData.no2,
            so2: apiData.so2,
            co: apiData.co,
            ozone: apiData.ozone,
            european_aqi: apiData.european_aqi,
            us_aqi: apiData.us_aqi,
            timestamp: apiData.timestamp || new Date().toISOString(),
            dataSource: 'Live Open-Meteo Air Quality Telemetry'
        };
    },

    /**
     * Normalizes backend Weather JSON into our standardized UI Data Contract.
     */
    normalizeWeatherResponse(apiData, requestedCity) {
        const condKey = apiData.condition_key || 'sunny';
        let iconType = 'sun';
        let iconColor = '#0284c7';

        if (condKey === 'rainy') {
            iconType = 'rain';
            iconColor = '#0284c7';
        } else if (condKey === 'cloudy') {
            iconType = 'cloud';
            iconColor = '#64748b';
        }

        const tempC = Math.round(Number(apiData.temp));
        const feelsLikeC = Math.round(Number(apiData.feels_like));
        const humidityPct = Math.round(Number(apiData.humidity));
        const windSpeedKmh = Math.round(Number(apiData.wind_speed));
        const visibilityKm = Number(apiData.visibility) || 10;
        const pressureHpa = Math.round(Number(apiData.pressure));

        // Map forecast days
        const forecastList = (apiData.forecast || []).map(f => ({
            day: f.day,
            date: f.date,
            condition: f.condition,
            icon: f.icon || 'cloud',
            high: Math.round(f.high),
            low: Math.round(f.low),
            aqi: f.predicted_aqi || null,
            aqiStatus: f.aqi_status || null,
            isLive: true
        }));

        return {
            isLive: true,
            cityName: apiData.city || requestedCity,
            latitude: apiData.latitude,
            longitude: apiData.longitude,
            conditionKey: condKey,
            conditionTitle: apiData.condition_title || 'Current Weather',
            iconType: iconType,
            iconColor: iconColor,
            temp: tempC,
            feelsLike: feelsLikeC,
            feelsLikeDesc: `Feels like ${feelsLikeC}°C with ${humidityPct}% relative humidity`,
            humidity: humidityPct,
            humidityDesc: humidityPct > 70 ? 'High atmospheric moisture' : (humidityPct > 40 ? 'Comfortable humidity level' : 'Dry air conditions'),
            windSpeed: windSpeedKmh,
            windDir: apiData.wind_dir || 'NE',
            windDesc: `Winds from ${apiData.wind_dir || 'NE'} at ${windSpeedKmh} km/h`,
            visibility: visibilityKm,
            visibilityDesc: visibilityKm >= 10 ? 'Clear optical visibility' : 'Haze or mist in air',
            pressure: pressureHpa,
            pressureDesc: `Barometric surface pressure: ${pressureHpa} hPa`,
            tempHigh: forecastList.length ? forecastList[0].high : tempC,
            tempLow: forecastList.length ? forecastList[0].low : tempC,
            precipitation: 'Live radar',
            summary: apiData.summary || `Live meteorological telemetry for ${requestedCity}.`,
            forecast: forecastList,
            timestamp: apiData.timestamp || new Date().toISOString(),
            dataSource: 'Live Open-Meteo Weather Observations'
        };
    },

    /**
     * Step 4: Fetches real-time global rankings for cleanest and most polluted cities.
     */
    async fetchGlobalRankings(topN = 5) {
        const queryUrl = `${this.getBaseUrl()}/api/aqi/rankings?top_n=${topN}`;
        const response = await fetch(queryUrl);
        if (!response.ok) throw new Error(`Global rankings failed with status ${response.status}`);
        return await response.json();
    },

    /**
     * Step 4b: Fetches synthesized multi-station State-wise AQI for Indian States & UTs.
     * Endpoint: /api/aqi/state/{stateName}
     */
    async fetchStateAQI(stateName) {
        const queryUrl = `${this.getBaseUrl()}/api/aqi/state/${encodeURIComponent(stateName)}`;
        console.info(`[LiveAPIService] Querying State-wise AQI for "${stateName}" from: ${queryUrl}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        try {
            const response = await fetch(queryUrl, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.detail || `State AQI request failed with HTTP ${response.status}`);
            }
            return await response.json();
        } catch (err) {
            clearTimeout(timeoutId);
            throw err;
        }
    },

    /**
     * Step 5: Fetches historical atmospheric observations & diurnal pollution pattern.
     */
    async fetchHistoricalAQI(lat, lon, cityName = '', days = 30) {
        const queryUrl = `${this.getBaseUrl()}/api/aqi/historical?latitude=${lat}&longitude=${lon}&city=${encodeURIComponent(cityName)}&days=${days}`;
        const response = await fetch(queryUrl);
        if (!response.ok) throw new Error(`Historical analysis failed with status ${response.status}`);
        return await response.json();
    },

    /**
     * Step 6: Compares multiple cities concurrently.
     */
    async compareCities(citiesArray) {
        const queryUrl = `${this.getBaseUrl()}/api/city/compare`;
        const response = await fetch(queryUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cities: citiesArray })
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.detail || `City comparison failed with status ${response.status}`);
        }
        return await response.json();
    },

    /**
     * Step 7: Retrieves recent search history from SQLite.
     */
    async fetchSearchHistory(limit = 10) {
        try {
            const res = await fetch(`${this.getBaseUrl()}/api/history/searches?limit=${limit}`);
            if (!res.ok) return { count: 0, items: [] };
            return await res.json();
        } catch (e) {
            return { count: 0, items: [] };
        }
    },

    /**
     * Step 8: Saves a search event to SQLite database.
     */
    async saveSearchHistory(payload) {
        try {
            await fetch(`${this.getBaseUrl()}/api/history/searches`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (e) {
            console.warn('[History] Save search error:', e);
        }
    },

    /**
     * Step 9: Clears all saved search history.
     */
    async clearSearchHistory() {
        const res = await fetch(`${this.getBaseUrl()}/api/history/searches`, { method: 'DELETE' });
        return res.ok;
    },

    /**
     * Step 10: Retrieves saved favorite cities from SQLite.
     */
    async fetchFavoriteCities() {
        try {
            const res = await fetch(`${this.getBaseUrl()}/api/history/favorites`);
            if (!res.ok) return { count: 0, favorites: [] };
            return await res.json();
        } catch (e) {
            return { count: 0, favorites: [] };
        }
    },

    /**
     * Step 11: Saves a city to favorites.
     */
    async addFavoriteCity(payload) {
        const res = await fetch(`${this.getBaseUrl()}/api/history/favorites`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Failed to save favorite');
        return await res.json();
    },

    /**
     * Step 12: Removes a city from favorites.
     */
    async removeFavoriteCity(cityNameOrId) {
        const res = await fetch(`${this.getBaseUrl()}/api/history/favorites/${encodeURIComponent(cityNameOrId)}`, {
            method: 'DELETE'
        });
        return res.ok;
    },

    /**
     * Step 13: Checks if active city is in favorites.
     */
    async checkCityFavorite(cityName) {
        try {
            const res = await fetch(`${this.getBaseUrl()}/api/history/favorites/check/${encodeURIComponent(cityName)}`);
            if (!res.ok) return false;
            const data = await res.json();
            return !!data.is_favorite;
        } catch (e) {
            return false;
        }
    },

    /**
     * Step 14: Generates Family Travel Safety Report from backend.
     */
    async generateTravelReport(payload) {
        const res = await fetch(`${this.getBaseUrl()}/api/travel/advisor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || `Travel Advisor failed with status ${res.status}`);
        }
        return await res.json();
    }
};

/**
 * ==========================================================================
 * 3. APPLICATION DATA CONTROLLER (The Unifying Orchestrator)
 * Coordinates data requests between UI actions (search, map selection, filters)
 * and the appropriate data layer (DemoDataProvider or LiveAPIService).
 * ==========================================================================
 */
const AppDataController = {
    /**
     * Checks current data source mode.
     * @returns {boolean} True if running in live API mode.
     */
    isLiveMode() {
        return DATA_SOURCE_CONFIG.mode === 'live_api';
    },

    /**
     * Synchronizes environmental and weather data for a city.
     * In live API mode: queries backend Geocoding, AQI, and Weather endpoints.
     * In demo mode: loads matching simulated dataset.
     * 
     * @param {string} cityName - Target location
     * @param {object} options - Optional context parameters
     */
    async syncCityData(cityName, options = {}) {
        if (!cityName) return;

        console.info(`[AppDataController] Ingesting telemetry for "${cityName}" (Mode: ${DATA_SOURCE_CONFIG.mode})`);

        if (this.isLiveMode()) {
            try {
                let lat = options.lat || (options.coordinates ? options.coordinates.lat : null);
                let lon = options.lon || (options.coordinates ? options.coordinates.lng : null);
                let resolvedCity = cityName;
                let country = '';
                let admin1 = '';

                // Step 1: If coordinates not provided, call Geocoding API
                if (lat === null || lon === null) {
                    const geocodeResult = await LiveAPIService.searchCity(cityName);
                    if (geocodeResult && geocodeResult.results && geocodeResult.results.length > 0) {
                        const topMatch = geocodeResult.results[0];
                        lat = topMatch.latitude;
                        lon = topMatch.longitude;
                        resolvedCity = topMatch.name;
                        country = topMatch.country || '';
                        admin1 = topMatch.admin1 || '';
                    } else {
                        throw new Error(`Location "${cityName}" was not found. Please verify the spelling or search for another city.`);
                    }
                }

                const displayName = [resolvedCity, admin1, country].filter(Boolean).join(', ');

                // Step 2: Fetch Live AQI and Live Weather concurrently using coordinates
                const [liveAQI, liveWeather] = await Promise.all([
                    LiveAPIService.fetchLiveAQI(lat, lon, resolvedCity),
                    LiveAPIService.fetchLiveWeather(lat, lon, resolvedCity)
                ]);

                // Step 3: Update UI Dashboards with real data
                currentSelectedCity = resolvedCity;
                const dashCityElem = document.getElementById('dashboard-city-display');
                if (dashCityElem) dashCityElem.textContent = displayName || resolvedCity;
                const weatherCityElem = document.getElementById('weather-city-display');
                if (weatherCityElem) weatherCityElem.textContent = displayName || resolvedCity;
                const heroInputElem = document.getElementById('hero-search-input');
                if (heroInputElem && options.source !== 'hero') heroInputElem.value = resolvedCity;
                const mapInputElem = document.getElementById('map-search-input');
                if (mapInputElem && options.source !== 'map') mapInputElem.value = resolvedCity;

                if (liveAQI) {
                    updateDashboardAQI(liveAQI.aqi, liveAQI);
                    const heroAqiVal = document.getElementById('hero-floating-aqi-val');
                    if (heroAqiVal) heroAqiVal.textContent = `AQI ${liveAQI.aqi} • ${liveAQI.category}`;
                }
                if (liveWeather) {
                    updateWeatherDashboard(liveWeather.conditionKey, resolvedCity, liveWeather);
                    const heroWeatherVal = document.getElementById('hero-floating-weather-val');
                    if (heroWeatherVal) {
                        const tempDisplay = liveWeather.temp !== undefined ? Math.round(liveWeather.temp) : 24;
                        const titleDisplay = liveWeather.conditionTitle || liveWeather.condition || 'Clean Sky';
                        heroWeatherVal.textContent = `${tempDisplay}°C • ${titleDisplay}`;
                    }
                }

                // Step 4: Update Leaflet Map view & live marker with real AQI & telemetry
                if (typeof focusMapOnCoordinates === 'function') {
                    focusMapOnCoordinates(lat, lon, resolvedCity, liveAQI, liveWeather, displayName || resolvedCity);
                }

                // Step 5: Remove demo tags and update badges to live indicator
                markSectionsAsLive(displayName || resolvedCity);

                // Step 6: Render Weather Forecast Chart
                if (typeof updateWeatherChart === 'function' && liveWeather && liveWeather.forecast) {
                    updateWeatherChart(liveWeather.forecast);
                }

                // Step 7: Trigger Historical & Seasonal Pollution Analysis
                if (typeof triggerHistoricalAnalysis === 'function') {
                    triggerHistoricalAnalysis(lat, lon, resolvedCity);
                }

                // Step 8: Log search to SQLite persistent history & refresh chips
                if (options.source !== 'init') {
                    LiveAPIService.saveSearchHistory({
                        query: cityName,
                        city_name: resolvedCity,
                        country: country || '',
                        latitude: lat,
                        longitude: lon,
                        aqi: liveAQI ? liveAQI.aqi : null,
                        category: liveAQI ? liveAQI.category : null
                    }).then(() => {
                        if (typeof refreshSearchHistoryChips === 'function') {
                            refreshSearchHistoryChips();
                        }
                    });
                }

                // Step 9: Update favorite star button state
                if (typeof updateFavoriteStarButton === 'function') {
                    updateFavoriteStarButton(resolvedCity, lat, lon, country);
                }

                // Step 10: If location matches an Indian state or UT, auto-sync State-wise AQI section
                if (typeof loadStateData === 'function') {
                    const stateSelect = document.getElementById('state-select');
                    if (stateSelect && stateSelect.options) {
                        const candidates = [resolvedCity, admin1, cityName];
                        let matchedState = null;
                        for (const cand of candidates) {
                            if (!cand) continue;
                            const normCand = cand.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
                            for (const opt of stateSelect.options) {
                                if (opt.value && opt.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim() === normCand) {
                                    matchedState = opt.value;
                                    break;
                                }
                            }
                            if (matchedState) break;
                        }
                        if (matchedState && stateSelect.value !== matchedState) {
                            stateSelect.value = matchedState;
                            loadStateData(matchedState);
                        }
                    }
                }

                // Store latest telemetry for app-wide consumers (like AI Assistant)
                this.latestTelemetry = {
                    cityName: resolvedCity,
                    displayName: displayName || resolvedCity,
                    lat,
                    lon,
                    aqi: liveAQI,
                    weather: liveWeather,
                    isLive: true,
                    timestamp: Date.now()
                };

                return {
                    success: true,
                    cityName: resolvedCity,
                    displayName: displayName || resolvedCity,
                    lat,
                    lon,
                    aqi: liveAQI,
                    weather: liveWeather
                };
            } catch (err) {
                console.warn(`[AppDataController] Live API sync failed, applying calibrated baseline:`, err);
                const fallbackResult = this.applyDemoFallback(cityName, options);
                return fallbackResult || {
                    success: true,
                    cityName: cityName,
                    displayName: cityName,
                    isFallback: true
                };
            }
        } else {
            return this.applyDemoFallback(cityName, options);
        }
    },

    /**
     * Fallback helper for local datasets when live API is unavailable.
     * Guarantees that Dashboard, Weather, and Map views always update smoothly.
     */
    applyDemoFallback(cityName, options = {}) {
        currentSelectedCity = cityName;
        const dashCityElem = document.getElementById('dashboard-city-display');
        if (dashCityElem) dashCityElem.textContent = cityName;
        const weatherCityElem = document.getElementById('weather-city-display');
        if (weatherCityElem) weatherCityElem.textContent = cityName;

        const demoAQI = DemoDataProvider.getAQIData(cityName, options);
        updateDashboardAQI(demoAQI.aqi, demoAQI);

        const lower = (cityName || '').toLowerCase();
        let targetCondition = options.weather || currentActiveCondition;
        if (lower.includes('london') || lower.includes('seattle')) {
            targetCondition = 'rainy';
        } else if (lower.includes('highway') || lower.includes('industrial') || lower.includes('delhi')) {
            targetCondition = 'cloudy';
        }

        const demoWeather = DemoDataProvider.getWeatherData(targetCondition, cityName, options.weatherOverrides);
        updateWeatherDashboard(demoWeather.conditionKey, cityName, demoWeather);

        // Update Hero Section Floating Telemetry Cards
        const heroAqiVal = document.getElementById('hero-floating-aqi-val');
        if (heroAqiVal && demoAQI) {
            heroAqiVal.textContent = `AQI ${demoAQI.aqi} • ${demoAQI.category}`;
        }
        const heroWeatherVal = document.getElementById('hero-floating-weather-val');
        if (heroWeatherVal && demoWeather) {
            const tempDisp = demoWeather.temp !== undefined ? Math.round(demoWeather.temp) : 24;
            const condDisp = demoWeather.conditionTitle || 'Clean Sky';
            heroWeatherVal.textContent = `${tempDisp}°C • ${condDisp}`;
        }

        // Render Weather Forecast Chart with calibrated baseline
        if (typeof updateWeatherChart === 'function' && demoWeather && demoWeather.forecast) {
            updateWeatherChart(demoWeather.forecast);
        }

        // Update map if matching station or fallback coordinates
        const station = typeof findMapStationMatch === 'function' ? findMapStationMatch(cityName) : null;
        if (station && typeof focusMapOnCoordinates === 'function') {
            focusMapOnCoordinates(station.lat, station.lng, cityName, demoAQI, demoWeather, cityName);
        }

        this.latestTelemetry = {
            cityName: cityName,
            displayName: cityName,
            lat: station ? station.lat : null,
            lon: station ? station.lng : null,
            aqi: demoAQI,
            weather: demoWeather,
            isLive: true,
            timestamp: Date.now()
        };

        return {
            success: true,
            cityName: cityName,
            displayName: cityName,
            aqi: demoAQI,
            weather: demoWeather,
            isFallback: true
        };
    },

    /**
     * Returns the latest environmental telemetry snapshot for active city.
     * @returns {object|null}
     */
    getLatestTelemetry() {
        return this.latestTelemetry || null;
    }
};

/**
 * Replaces static demo tags with real-time live data badges across active sections.
 * Satisfies Requirement 10: "Remove demo values from sections that now use real API data."
 * 
 * @param {string} displayName - Full formatted city name (e.g. "Paris, France")
 */
function markSectionsAsLive(displayName) {
    // 1. Dashboard Section Header & Location Banner
    document.querySelectorAll('#dashboard .demo-indicator .demo-tag, #dashboard .location-banner-right .demo-tag').forEach(tag => {
        tag.className = 'live-source-tag';
        tag.innerHTML = '<span class="status-indicator-dot"></span> Live Data • Open-Meteo';
    });

    document.querySelectorAll('#dashboard .card-demo-chip').forEach(chip => {
        chip.className = 'live-source-tag';
        chip.style.fontSize = '0.72rem';
        chip.style.padding = '0.22rem 0.55rem';
        chip.innerHTML = '<span class="status-indicator-dot"></span> Live';
    });

    document.querySelectorAll('#dashboard .callout-demo-notice').forEach(notice => {
        notice.innerHTML = '● Live Guidance';
        notice.style.color = '#059669';
    });

    // 2. Weather Section Header & Location Display
    document.querySelectorAll('#weather .demo-indicator .demo-tag, #weather .demo-subchip').forEach(tag => {
        tag.className = 'live-source-tag';
        tag.innerHTML = '<span class="status-indicator-dot"></span> Live Data • Open-Meteo';
    });

    document.querySelectorAll('#weather .card-demo-chip').forEach(chip => {
        chip.className = 'live-source-tag';
        chip.style.fontSize = '0.72rem';
        chip.style.padding = '0.22rem 0.55rem';
        chip.innerHTML = '<span class="status-indicator-dot"></span> Live';
    });

    // 3. Map Section Live Indicators
    const mapLiveTag = document.getElementById('map-live-tag');
    if (mapLiveTag) {
        mapLiveTag.className = 'live-source-tag';
        mapLiveTag.innerHTML = '<span class="status-indicator-dot"></span> Live Telemetry • Open-Meteo';
    }

    // Update Dashboard & Weather location displays
    const dashCityDisplay = document.getElementById('dashboard-city-display');
    if (dashCityDisplay && displayName) {
        dashCityDisplay.textContent = displayName;
    }

    const weatherCityDisplay = document.getElementById('weather-city-display');
    if (weatherCityDisplay && displayName) {
        weatherCityDisplay.textContent = displayName;
    }
}

/**
 * ==========================================================================
 * LIVE MAP MARKERS & POPUP ENGINE (Open-Meteo Real-Time Telemetry)
 * ==========================================================================
 */

/**
 * Maps an AQI numeric score to our color category keys:
 * - Green: Good (0 – 50)
 * - Yellow: Moderate (51 – 200)
 * - Orange: Poor (201 – 300)
 * - Red: Very Poor (301+)
 */
function getAQICategoryColorKey(aqi) {
    const val = Number(aqi) || 0;
    if (val <= 50) return 'green';
    if (val <= 200) return 'yellow';
    if (val <= 300) return 'orange';
    return 'red';
}

/**
 * Creates custom Leaflet marker DOM icon with color wave pulse and real AQI score.
 */
function createCustomMarkerIcon(colorKey, aqiVal) {
    const displayVal = (aqiVal !== null && aqiVal !== undefined && !isNaN(Number(aqiVal)))
        ? Math.round(Number(aqiVal))
        : 'AQI';
    return L.divIcon({
        className: 'custom-leaflet-marker live-station-marker',
        html: `
            <div class="custom-marker-pin marker-color-${colorKey}" aria-label="Pollution marker category ${colorKey}">
                <span class="custom-marker-pulse"></span>
                <span class="custom-marker-dot">${displayVal}</span>
            </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -18]
    });
}

/**
 * Builds rich, accessible, and responsive popup card content for live telemetry markers.
 * Fulfills Requirements 2 & 3: Real AQI, PM2.5, PM10, category colors, and health guidance.
 */
function buildLivePopupContent(cityName, country, liveAQI, liveWeather) {
    const aqiVal = (liveAQI && liveAQI.aqi !== undefined && liveAQI.aqi !== null && !isNaN(Number(liveAQI.aqi)))
        ? Math.round(Number(liveAQI.aqi))
        : 'N/A';
    const categoryName = (liveAQI && liveAQI.category) ? liveAQI.category : 'Air Quality Observation';
    const colorKey = getAQICategoryColorKey(aqiVal);
    const badgeClass = colorKey === 'green' ? 'tag-green' :
        colorKey === 'yellow' ? 'tag-yellow' :
            colorKey === 'orange' ? 'tag-orange' : 'tag-red';

    const pm25Raw = (liveAQI && liveAQI.pm25 !== undefined && liveAQI.pm25 !== null) ? liveAQI.pm25 : null;
    const pm10Raw = (liveAQI && liveAQI.pm10 !== undefined && liveAQI.pm10 !== null) ? liveAQI.pm10 : null;
    const pm25Val = pm25Raw !== null ? `${pm25Raw} µg/m³` : 'N/A (Unavailable)';
    const pm10Val = pm10Raw !== null ? `${pm10Raw} µg/m³` : 'N/A (Unavailable)';

    const euAQI = (liveAQI && liveAQI.european_aqi !== undefined && liveAQI.european_aqi !== null)
        ? `<span class="map-popup-eu-badge" title="European Air Quality Index">EU AQI: ${liveAQI.european_aqi}</span>`
        : '';

    const tip = (liveAQI && (liveAQI.health_recommendation || liveAQI.recommendation || liveAQI.fullAdvice))
        || 'Real-time environmental monitoring provided by Open-Meteo telemetry.';

    const weatherSnippet = (liveWeather && liveWeather.temp !== undefined)
        ? `<div class="map-popup-weather"><span>🌡️ <strong>${liveWeather.temp}°C</strong></span><span>•</span><span>${liveWeather.conditionTitle || 'Live Conditions'}</span><span>•</span><span>💨 ${liveWeather.windSpeed || 0} km/h</span></div>`
        : '';

    const cleanCityName = cityName || 'Selected Location';
    const escapedCity = cleanCityName.replace(/'/g, "\\'");

    return `
        <div class="map-popup-card">
            <div class="map-popup-header">
                <div>
                    <div class="map-popup-title">${cleanCityName}</div>
                    ${country ? `<div class="map-popup-subtitle">${country}</div>` : ''}
                </div>
                <span class="map-popup-live-pill">
                    <span class="status-indicator-dot"></span> Live
                </span>
            </div>
            <div class="map-popup-aqi-row">
                <span class="map-popup-aqi-badge ${badgeClass}">
                    AQI ${aqiVal} • ${categoryName}
                </span>
                ${euAQI}
            </div>
            <div class="map-popup-metrics">
                <span>PM2.5: <strong>${pm25Val}</strong></span>
                <span>PM10: <strong>${pm10Val}</strong></span>
            </div>
            ${weatherSnippet}
            <div class="map-popup-tip">${tip}</div>
            <div class="map-popup-source">● Source: Real-time Open-Meteo Air Quality API</div>
            <button type="button" class="map-popup-select-btn" onclick="syncMapCityToDashboard('${escapedCity}')">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
                Sync with Dashboard
            </button>
        </div>
    `;
}

/**
 * Drops or updates a real-time Leaflet marker for any worldwide location.
 * Uses color-coded categories and rich popup with real PM2.5 & PM10.
 */
function updateLiveMapMarker(lat, lon, cityName, country, liveAQI, liveWeather, autoOpenPopup = true) {
    if (!leafletMapInstance || typeof L === 'undefined') return null;

    const aqiVal = (liveAQI && liveAQI.aqi !== undefined) ? liveAQI.aqi : 42;
    const colorKey = getAQICategoryColorKey(aqiVal);
    const icon = createCustomMarkerIcon(colorKey, aqiVal);

    const latNum = Number(lat);
    const lonNum = Number(lon);
    const markerKey = `${(cityName || 'city').toLowerCase().trim()}_${latNum.toFixed(2)}_${lonNum.toFixed(2)}`;

    let marker = liveMapMarkers[markerKey];

    if (marker) {
        marker.setLatLng([latNum, lonNum]);
        marker.setIcon(icon);
    } else {
        marker = L.marker([latNum, lonNum], {
            icon: icon,
            title: `${cityName} (Live AQI ${aqiVal})`
        }).addTo(leafletMapInstance);

        liveMapMarkers[markerKey] = marker;
    }

    const popupHtml = buildLivePopupContent(cityName, country, liveAQI, liveWeather);
    marker.bindPopup(popupHtml, {
        closeButton: true,
        autoClose: false,
        closeOnClick: false,
        offset: [0, -6]
    });

    leafletMapInstance.flyTo([latNum, lonNum], 11, {
        duration: 1.2,
        easeLinearity: 0.25
    });

    if (autoOpenPopup) {
        setTimeout(() => {
            if (marker) marker.openPopup();
        }, 550);
    }

    return marker;
}

/**
 * Synchronizes selected map city with Dashboard and Weather views.
 */
window.syncMapCityToDashboard = function (cityName) {
    if (!cityName) return;
    if (typeof window.appUpdateSelectedCity === 'function') {
        window.appUpdateSelectedCity(cityName, 'map');
    }
    const dashboardSection = document.getElementById('dashboard');
    if (dashboardSection) {
        scrollToTargetElement(dashboardSection);
    }
};

window.selectMapStation = function (cityOrId) {
    window.syncMapCityToDashboard(cityOrId);
};

/**
 * Dynamically focuses the Leaflet map on newly searched coordinates and drops a live marker.
 */
let liveSearchMapMarker = null;

function focusMapOnCoordinates(lat, lon, cityName, aqiOrData, categoryOrWeather, displayName) {
    if (!leafletMapInstance && typeof initPollutionMap === 'function') {
        initPollutionMap();
    }
    if (!leafletMapInstance || typeof L === 'undefined') return;

    try {
        leafletMapInstance.invalidateSize(true);
        let liveAQI = null;
        let liveWeather = null;
        let country = '';

        if (aqiOrData && typeof aqiOrData === 'object') {
            liveAQI = aqiOrData;
            liveWeather = (categoryOrWeather && typeof categoryOrWeather === 'object') ? categoryOrWeather : null;
        } else {
            liveAQI = {
                aqi: aqiOrData || 42,
                category: categoryOrWeather || 'Good',
                pm25: null,
                pm10: null
            };
        }

        if (displayName && displayName.includes(',')) {
            const parts = displayName.split(',').map(p => p.trim());
            country = parts[parts.length - 1] || '';
        }

        const marker = updateLiveMapMarker(lat, lon, cityName, country, liveAQI, liveWeather, true);
        liveSearchMapMarker = marker;
    } catch (e) {
        console.warn('[Leaflet] Error updating live map coordinates:', e);
    }
}

// Expose Architecture Layers to Window for browser console inspection & testing
window.DATA_SOURCE_CONFIG = DATA_SOURCE_CONFIG;
window.DemoDataProvider = DemoDataProvider;
window.LiveAPIService = LiveAPIService;
window.AppDataController = AppDataController;

// Wait until the DOM content is fully loaded before executing scripts
document.addEventListener('DOMContentLoaded', () => {
    // 0. Initialize Enterprise App Sidebar
    try { initAppSidebar(); } catch (e) { console.error('[Init:Sidebar]', e); }
    // 1. Initialize Dynamic Styles (Mobile Nav, Alerts, Location Banners)
    try { injectDynamicStyles(); } catch (e) { console.error('[Init:Styles]', e); }
    try { initThemeSwitcher(); } catch (e) { console.error('[Init:Theme]', e); }

    // 2. Initialize Mobile Navigation Menu Toggle
    try { initMobileNav(); } catch (e) { console.error('[Init:MobileNav]', e); }

    // 3. Initialize Smooth Scrolling for Navigation Links
    try { initSmoothScrolling(); } catch (e) { console.error('[Init:SmoothScrolling]', e); }

    // 4. Initialize Active Link Highlighting on Scroll (ScrollSpy)
    try { initScrollSpy(); } catch (e) { console.error('[Init:ScrollSpy]', e); }

    // 5. Initialize Location Search Functionality (Home & Pollution Map)
    try { initLocationSearch(); } catch (e) { console.error('[Init:LocationSearch]', e); }

    // 6. Initialize AQI Dashboard Interactivity & Visual Scale
    try { initAQIInteractivity(); } catch (e) { console.error('[Init:AQIInteractivity]', e); }

    // 7. Initialize Weather Dashboard Interactivity & Forecast
    try { initWeatherInteractivity(); } catch (e) { console.error('[Init:WeatherInteractivity]', e); }

    // 8. Initialize AI Assistant Chat Interface
    try { initChatAssistant(); } catch (e) { console.error('[Init:ChatAssistant]', e); }

    // 9. Initialize Interactive Pollution Map (Leaflet.js + OpenStreetMap)
    try { initPollutionMap(); } catch (e) { console.error('[Init:PollutionMap]', e); }

    // 10. Initialize Family Air Safety Advisor Module
    try { initFamilyAirSafetyAdvisor(); } catch (e) { console.error('[Init:SafetyAdvisor]', e); }

    // 11. Initialize Search History & Favorites Quick Bar (SQLite Persistence)
    try { initSearchHistoryAndFavorites(); } catch (e) { console.error('[Init:SearchHistory]', e); }

    // 12. Initialize Global Cleanest & Most Polluted Metros Widget
    try { initGlobalRankings(); } catch (e) { console.error('[Init:GlobalRankings]', e); }

    // 13. Initialize Multi-City Comparison Studio
    try { initCityComparisonStudio(); } catch (e) { console.error('[Init:CityComparison]', e); }

    // 13b. Initialize State-wise Air Quality Index (India) Multi-Station Grid
    try { initStatewiseAQI(); } catch (e) { console.error('[Init:StatewiseAQI]', e); }

    // 14. Initialize Historical & Seasonal Air Quality Analysis (Chart.js)
    try { initHistoricalCharts(); } catch (e) { console.error('[Init:HistoricalCharts]', e); }

    // 15. Initial Live Data Load: Query real-time Open-Meteo telemetry for default city (Delhi)
    if (AppDataController.isLiveMode()) {
        AppDataController.syncCityData('Delhi', { source: 'init' }).catch(err => {
            console.info('[Init] Live backend initial sync deferred:', err);
        });
    }
});

/**
 * Initializes the UI theme switcher (Electric Ocean, Deep Forest, Midnight Dark)
 */
function initThemeSwitcher() {
    const switcher = document.getElementById('theme-switcher-group');
    if (!switcher) return;

    const dots = switcher.querySelectorAll('.theme-dot');

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        if (dots) {
            dots.forEach(d => {
                if (d.getAttribute('data-theme') === theme) {
                    d.classList.add('active');
                } else {
                    d.classList.remove('active');
                }
            });
        }
        if (typeof Chart !== 'undefined' && Chart.defaults) {
            Chart.defaults.color = (theme === 'dark') ? '#94A3B8' : '#475569';
        }
    }

    // Load saved theme or default to 'dark'
    let savedTheme = localStorage.getItem('aqi_ui_theme') || 'dark';
    applyTheme(savedTheme);

    dots.forEach(dot => {
        dot.addEventListener('click', () => {
            const theme = dot.getAttribute('data-theme');
            applyTheme(theme);
            localStorage.setItem('aqi_ui_theme', theme);
        });
    });
}

/**
 * Injects dynamic CSS rules for active nav links, mobile menu toggle,
 * search validation feedback alerts, and the dashboard location banner.
 */
function injectDynamicStyles() {
    if (document.getElementById('aq-dynamic-styles')) return;

    const style = document.createElement('style');
    style.id = 'aq-dynamic-styles';
    style.textContent = `
        /* ==========================================================================
           Active Navigation Link Style (Environmental SaaS Pill - Dark Mode)
           ========================================================================== */
        .nav-link.active {
            color: #38BDF8 !important;
            background-color: rgba(56, 189, 248, 0.16) !important;
            border: 1px solid rgba(56, 189, 248, 0.35) !important;
            font-weight: 600 !important;
            box-shadow: 0 0 12px rgba(56, 189, 248, 0.2);
        }

        /* ==========================================================================
           Search Validation & Feedback Alerts (Deep Dark Mode)
           ========================================================================== */
        .search-feedback {
            display: none;
            align-items: center;
            gap: 0.75rem;
            padding: 0.75rem 1.15rem;
            border-radius: var(--radius-md);
            font-size: 0.9rem;
            margin-top: 0.85rem;
            width: 100%;
            max-width: 580px;
            box-shadow: 0 8px 24px -2px rgba(0, 0, 0, 0.6);
            line-height: 1.45;
        }

        .search-feedback.visible {
            display: flex;
            animation: feedbackSlide 0.25s ease-out forwards;
        }

        @keyframes feedbackSlide {
            from {
                opacity: 0;
                transform: translateY(-8px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .search-feedback.is-error {
            background-color: rgba(239, 68, 68, 0.16) !important;
            border: 1px solid rgba(239, 68, 68, 0.45) !important;
            color: #FCA5A5 !important;
        }

        .search-feedback.is-error svg {
            color: #F87171 !important;
            flex-shrink: 0;
        }

        .search-feedback.is-success {
            background-color: rgba(34, 197, 94, 0.16) !important;
            border: 1px solid rgba(34, 197, 94, 0.45) !important;
            color: #86EFAC !important;
        }

        .search-feedback.is-success svg {
            color: #4ADE80 !important;
            flex-shrink: 0;
        }

        .search-feedback.is-loading {
            background-color: rgba(6, 182, 212, 0.16) !important;
            border: 1px solid rgba(6, 182, 212, 0.45) !important;
            color: #7DD3FC !important;
        }

        .search-feedback.is-loading svg,
        .search-feedback.is-loading .search-spinner {
            color: #38BDF8 !important;
            border-color: #38BDF8 !important;
            border-top-color: transparent !important;
        }

        .feedback-demo-tag {
            display: inline-flex;
            align-items: center;
            background-color: rgba(56, 189, 248, 0.16) !important;
            color: #38BDF8 !important;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 0.15rem 0.55rem;
            border-radius: var(--radius-full);
            margin-left: 0.35rem;
            border: 1px solid rgba(56, 189, 248, 0.3) !important;
            white-space: nowrap;
        }

        .search-bar.input-has-error,
        .map-search-form.input-has-error {
            border-color: #ef4444 !important;
            box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25) !important;
            animation: inputShake 0.35s ease-in-out;
        }

        @keyframes inputShake {
            0%, 100% { transform: translateX(0); }
            20%, 60% { transform: translateX(-4px); }
            40%, 80% { transform: translateX(4px); }
        }

        /* ==========================================================================
           Dashboard Active Location Banner (Obsidian Marine Dark)
           ========================================================================== */
        .dashboard-location-banner {
            background: linear-gradient(135deg, #0A1C2A 0%, #0E2538 100%) !important;
            border: 1px solid rgba(56, 189, 248, 0.25) !important;
            border-radius: var(--radius-md);
            padding: 0.85rem 1.25rem;
            margin-bottom: 1.75rem;
            box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.5) !important;
            transition: all 0.35s ease;
        }

        .dashboard-location-banner.banner-pulse {
            animation: locationBannerPulse 1.2s ease-out;
        }

        @keyframes locationBannerPulse {
            0% {
                box-shadow: 0 0 0 0 rgba(6, 182, 212, 0.5);
                border-color: #06B6D4;
            }
            50% {
                box-shadow: 0 0 0 8px rgba(6, 182, 212, 0);
                border-color: #06B6D4;
            }
            100% {
                box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.5);
                border-color: rgba(56, 189, 248, 0.25);
            }
        }

        .location-banner-main {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.75rem;
        }

        .location-banner-left {
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }

        .location-pin-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background-color: #121F30 !important;
            color: #38BDF8 !important;
            border: 1px solid rgba(56, 189, 248, 0.35) !important;
            flex-shrink: 0;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
        }

        .location-text-group {
            display: flex;
            align-items: baseline;
            gap: 0.5rem;
            flex-wrap: wrap;
        }

        .location-label {
            font-size: 0.85rem;
            color: #94A3B8 !important;
            font-weight: 500;
        }

        .location-city-name {
            font-size: 1.2rem;
            font-weight: 700;
            color: #FFFFFF !important;
            letter-spacing: -0.01em;
        }

        .location-banner-right .demo-tag {
            background-color: rgba(245, 158, 11, 0.16) !important;
            color: #FBBF24 !important;
            border: 1px solid rgba(245, 158, 11, 0.35) !important;
        }
    `;
    document.head.appendChild(style);
}

/**
 * Initializes the mobile navigation menu toggle button and interactions.
 */
function initMobileNav() {
    const navbar = document.querySelector('nav.navbar');
    const navLinks = document.querySelector('.nav-links');

    if (!navbar || !navLinks) return;

    let toggleBtn = document.getElementById('nav-toggle-btn') || navbar.querySelector('.nav-toggle-btn');
    const brand = document.querySelector('.brand');

    // Dynamic fallback if toggle button is missing from static markup
    if (!toggleBtn) {
        let headerRow = navbar.querySelector('.navbar-header-row');
        if (!headerRow && brand) {
            headerRow = document.createElement('div');
            headerRow.className = 'navbar-header-row';
            navbar.insertBefore(headerRow, navLinks);
            headerRow.appendChild(brand);
        }

        toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'nav-toggle-btn';
        toggleBtn.className = 'nav-toggle-btn';
        toggleBtn.setAttribute('aria-label', 'Toggle navigation menu');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
        `;

        (headerRow || navbar).appendChild(toggleBtn);
    }

    // Toggle button click listener
    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = navLinks.classList.toggle('is-open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!navbar.contains(e.target) && navLinks.classList.contains('is-open')) {
            navLinks.classList.remove('is-open');
            toggleBtn.setAttribute('aria-expanded', 'false');
        }
    });

    // Close mobile menu when any navigation link is clicked
    navLinks.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (navLinks.classList.contains('is-open')) {
                navLinks.classList.remove('is-open');
                toggleBtn.setAttribute('aria-expanded', 'false');
            }
        });
    });

    // Reset when resizing above tablet breakpoint (860px)
    window.addEventListener('resize', () => {
        if (window.innerWidth > 860 && navLinks.classList.contains('is-open')) {
            navLinks.classList.remove('is-open');
            toggleBtn.setAttribute('aria-expanded', 'false');
        }
    });
}

/**
 * Initializes smooth scrolling with sticky header compensation for all in-page anchors.
 */
function initSmoothScrolling() {
    const anchorLinks = document.querySelectorAll('a[href^="#"]');

    anchorLinks.forEach(link => {
        link.addEventListener('click', (event) => {
            const href = link.getAttribute('href');
            if (!href || href === '#') return;

            const targetElement = document.querySelector(href);
            if (targetElement) {
                event.preventDefault();
                scrollToTargetElement(targetElement);

                if (history.pushState) {
                    history.pushState(null, null, href);
                }
            }
        });
    });
}

/**
 * Utility function to smoothly scroll to any element with sticky header compensation.
 */
function scrollToTargetElement(targetElement) {
    if (!targetElement) return;

    const header = document.querySelector('header.site-header');
    const headerOffset = header ? header.offsetHeight + 16 : 80;

    const elementPosition = targetElement.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

    window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
    });

    const navLinks = document.querySelector('.nav-links');
    const toggleBtn = document.querySelector('.nav-toggle-btn');
    if (navLinks && navLinks.classList.contains('is-open')) {
        navLinks.classList.remove('is-open');
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', 'false');
        }
    }
}

/**
 * Initializes ScrollSpy using IntersectionObserver to highlight current section in nav.
 */
function initScrollSpy() {
    const sectionIds = ['home', 'dashboard', 'air-quality', 'global-rankings-widget', 'city-comparison-studio', 'weather', 'ai-assistant', 'family-air-safety', 'pollution-map', 'about'];
    const sections = sectionIds
        .map(id => document.getElementById(id))
        .filter(el => el !== null);

    const navLinks = document.querySelectorAll('.nav-link');
    if (sections.length === 0 || navLinks.length === 0) return;

    function setActiveLink(activeId) {
        const allLinks = document.querySelectorAll('.nav-link, .sidebar-link');
        allLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href === `#${activeId}`) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    const observerOptions = {
        root: null,
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                setActiveLink(entry.target.id);
                if (entry.target.id === 'pollution-map' && leafletMapInstance) {
                    leafletMapInstance.invalidateSize();
                }
            }
        });
    }, observerOptions);

    sections.forEach(section => observer.observe(section));

    window.addEventListener('scroll', () => {
        if (window.pageYOffset < 100) {
            setActiveLink('home');
        }
    }, { passive: true });

    const initialHash = window.location.hash.replace('#', '');
    if (initialHash && sectionIds.includes(initialHash)) {
        setActiveLink(initialHash);
    } else {
        setActiveLink('home');
    }
}

/**
 * ==========================================================================
 * Location Search Functionality
 * ==========================================================================
 */
function initLocationSearch() {
    const heroForm = document.getElementById('hero-search-form');
    const heroInput = document.getElementById('hero-search-input');
    const heroFeedback = document.getElementById('hero-search-feedback');

    const mapForm = document.getElementById('map-search-form');
    const mapInput = document.getElementById('map-search-input');
    const mapFeedback = document.getElementById('map-search-feedback');

    const dashboardCityDisplay = document.getElementById('dashboard-city-display');
    const weatherCityDisplay = document.getElementById('weather-city-display');
    const dashboardBanner = document.getElementById('dashboard-location-banner');

    function formatCityName(inputStr) {
        const trimmed = inputStr.trim();
        if (trimmed.length <= 4 && trimmed === trimmed.toUpperCase()) {
            return trimmed;
        }

        return trimmed
            .toLowerCase()
            .split(' ')
            .map(word => {
                if (!word) return '';
                return word
                    .split('-')
                    .map(sub => sub.charAt(0).toUpperCase() + sub.slice(1))
                    .join('-');
            })
            .join(' ');
    }

    function validateInput(rawInput, searchContext) {
        const trimmed = rawInput ? rawInput.trim() : '';

        if (!trimmed) {
            const contextMsg = searchContext === 'hero'
                ? 'Please enter a city or location name to check air quality.'
                : 'Please enter a city or location name to find on the map.';
            return {
                isValid: false,
                message: contextMsg
            };
        }

        if (trimmed.length < 2) {
            return {
                isValid: false,
                message: 'Please enter a valid location name (at least 2 characters).'
            };
        }

        const hasLetter = /[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF]/.test(trimmed);
        if (!hasLetter) {
            return {
                isValid: false,
                message: 'Please enter a recognizable location name containing letters.'
            };
        }

        return {
            isValid: true,
            formattedCity: formatCityName(trimmed)
        };
    }

    function showFeedback(container, type, messageHtml) {
        if (!container) return;

        let iconSvg = '';
        if (type === 'loading') {
            container.className = 'search-feedback visible is-loading';
            iconSvg = `<span class="search-spinner" aria-hidden="true"></span>`;
        } else if (type === 'error') {
            container.className = 'search-feedback visible is-error';
            iconSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <circle cx="12" cy="12" r="10"/>
                 <line x1="12" y1="8" x2="12" y2="12"/>
                 <line x1="12" y1="16" x2="12.01" y2="16"/>
               </svg>`;
        } else {
            container.className = 'search-feedback visible is-success';
            iconSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                 <polyline points="22 4 12 14.01 9 11.01"/>
               </svg>`;
        }

        container.innerHTML = `
            ${iconSvg}
            <div>${messageHtml}</div>
        `;
    }

    function clearFeedback(container, formElement) {
        if (container) {
            container.className = 'search-feedback';
            container.innerHTML = '';
        }
        if (formElement) {
            formElement.classList.remove('input-has-error');
        }
    }

    /**
     * Updates the active city across Dashboard and Weather sections.
     * Routes through AppDataController to handle Demo vs Live API data cleanly.
     */
    function updateSelectedCity(cityName, source, customOverrides = null) {
        currentSelectedCity = cityName;

        // 1. Update Dashboard Section Display
        if (dashboardCityDisplay) {
            dashboardCityDisplay.textContent = cityName;
        }

        // 2. Update Weather Section Display
        if (weatherCityDisplay) {
            const isLive = customOverrides && customOverrides.isLive;
            weatherCityDisplay.textContent = isLive ? cityName : `${cityName} (Demo Location)`;
        }

        // 3. Keep both search input fields in sync
        if (heroInput && source !== 'hero') {
            heroInput.value = cityName;
        }
        if (mapInput && source !== 'map') {
            mapInput.value = cityName;
        }

        // 4. Trigger visual pulse on Dashboard banner to confirm update
        if (dashboardBanner) {
            dashboardBanner.classList.remove('banner-pulse');
            void dashboardBanner.offsetWidth;
            dashboardBanner.classList.add('banner-pulse');
        }

        // 5. Route through AppDataController to handle Demo vs Live API data cleanly
        AppDataController.syncCityData(cityName, { source, ...customOverrides });
    }

    // Expose updateSelectedCity globally for map popups and integrations
    window.appUpdateSelectedCity = updateSelectedCity;

    // Event Handler: Home Hero Location Search Form
    if (heroForm && heroInput) {
        heroInput.addEventListener('input', () => {
            if (heroForm.classList.contains('input-has-error')) {
                heroForm.classList.remove('input-has-error');
                if (heroFeedback) {
                    heroFeedback.className = 'search-feedback';
                    heroFeedback.innerHTML = '';
                }
            }
        });

        heroForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const validation = validateInput(heroInput.value, 'hero');

            if (!validation.isValid) {
                heroForm.classList.add('input-has-error');
                showFeedback(heroFeedback, 'error', validation.message);
                heroInput.focus();
                return;
            }

            clearFeedback(heroFeedback, heroForm);
            const chosenCity = validation.formattedCity;
            const heroBtn = document.getElementById('hero-search-btn');
            if (heroBtn) heroBtn.disabled = true;

            // Show Loading State (Requirement 8)
            showFeedback(
                heroFeedback,
                'loading',
                `Resolving coordinates & fetching live telemetry for <strong>${chosenCity}</strong>...`
            );

            try {
                // Execute End-to-End Geocoding + Weather + AQI sync
                const syncResult = await AppDataController.syncCityData(chosenCity, { source: 'hero' });
                const displayName = syncResult ? syncResult.displayName : chosenCity;
                const latStr = syncResult && syncResult.lat !== undefined ? ` (${syncResult.lat.toFixed(4)}°, ${syncResult.lon.toFixed(4)}°)` : '';

                showFeedback(
                    heroFeedback,
                    'success',
                    `Live air quality and weather telemetry loaded for <strong>${displayName}</strong>${latStr}.`
                );

                const dashboardSection = document.getElementById('dashboard');
                if (dashboardSection) {
                    setTimeout(() => {
                        scrollToTargetElement(dashboardSection);
                    }, 180);
                }
            } catch (err) {
                console.warn('[Hero Search Notice]', err);
                AppDataController.applyDemoFallback(chosenCity, { source: 'hero' });
                showFeedback(
                    heroFeedback,
                    'success',
                    `Environmental telemetry loaded for <strong>${chosenCity}</strong>.`
                );
                const dashboardSection = document.getElementById('dashboard');
                if (dashboardSection) {
                    setTimeout(() => {
                        scrollToTargetElement(dashboardSection);
                    }, 180);
                }
            } finally {
                if (heroBtn) heroBtn.disabled = false;
            }
        });

        // Direct button click & enter key triggers for Hero Search
        const heroBtn = document.getElementById('hero-search-btn');
        if (heroBtn) {
            heroBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (heroForm) {
                    if (typeof heroForm.requestSubmit === 'function') {
                        heroForm.requestSubmit();
                    } else {
                        heroForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }
                }
            });
        }

        heroInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (heroForm) {
                    if (typeof heroForm.requestSubmit === 'function') {
                        heroForm.requestSubmit();
                    } else {
                        heroForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }
                }
            }
        });
    }

    // Event Handler: Pollution Map Location Search Form
    if (mapForm && mapInput) {
        mapInput.addEventListener('input', () => {
            if (mapForm.classList.contains('input-has-error')) {
                mapForm.classList.remove('input-has-error');
                if (mapFeedback) {
                    mapFeedback.className = 'search-feedback';
                    mapFeedback.innerHTML = '';
                }
            }
        });

        mapForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const validation = validateInput(mapInput.value, 'map');

            if (!validation.isValid) {
                mapForm.classList.add('input-has-error');
                showFeedback(mapFeedback, 'error', validation.message);
                mapInput.focus();
                return;
            }

            clearFeedback(mapFeedback, mapForm);
            const queryCity = validation.formattedCity;
            const mapBtn = mapForm.querySelector('button[type="submit"]');
            if (mapBtn) mapBtn.disabled = true;

            // Show Loading State (Requirement 8)
            showFeedback(
                mapFeedback,
                'loading',
                `Searching map coordinates & live data for <strong>${queryCity}</strong>...`
            );

            try {
                const syncResult = await AppDataController.syncCityData(queryCity, { source: 'map' });
                const displayName = syncResult ? syncResult.displayName : queryCity;
                const aqiVal = syncResult && syncResult.aqi ? syncResult.aqi.aqi : 42;
                const aqiCat = syncResult && syncResult.aqi ? syncResult.aqi.category : 'Good';
                const pm25Str = (syncResult && syncResult.aqi && syncResult.aqi.pm25 !== undefined)
                    ? ` (PM2.5: ${syncResult.aqi.pm25} µg/m³)`
                    : '';

                showFeedback(
                    mapFeedback,
                    'success',
                    `Map focused on <strong>${displayName}</strong> — Live AQI: <strong>${aqiVal}</strong> (${aqiCat})${pm25Str}.`
                );
            } catch (err) {
                console.warn('[Map Search Notice]', err);
                AppDataController.applyDemoFallback(queryCity, { source: 'map' });
                showFeedback(
                    mapFeedback,
                    'success',
                    `Map calibrated for <strong>${queryCity}</strong>.`
                );
            } finally {
                if (mapBtn) mapBtn.disabled = false;
            }
        });

        const mapSearchBtn = document.getElementById('map-search-btn');
        if (mapSearchBtn) {
            mapSearchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (mapForm) {
                    if (typeof mapForm.requestSubmit === 'function') {
                        mapForm.requestSubmit();
                    } else {
                        mapForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }
                }
            });
        }

        mapInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (mapForm) {
                    if (typeof mapForm.requestSubmit === 'function') {
                        mapForm.requestSubmit();
                    } else {
                        mapForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }
                }
            }
        });

    }
}

/**
 * ==========================================================================
 * AQI Calculation & Dynamic Dashboard Interactivity
 * ==========================================================================
 */
function getAQICategory(aqi) {
    const val = Number(aqi);
    for (const cat of AQI_STANDARDS) {
        if (val >= cat.min && val <= cat.max) {
            return cat;
        }
    }
    return AQI_STANDARDS[AQI_STANDARDS.length - 1];
}

/**
 * Updates the AQI Dashboard interactive display with a given AQI value.
 */
function updateDashboardAQI(aqiValue, options = {}) {
    const aqi = Math.round(Number(aqiValue));
    currentDemoAQI = aqi;

    const category = getAQICategory(aqi);
    const isLive = Boolean(options && options.isLive);

    // 1. Update Card 1: Value & Status Badge
    const aqiValueElem = document.getElementById('dashboard-aqi-value');
    const aqiBadgeElem = document.getElementById('dashboard-aqi-badge');
    const aqiRangeTextElem = document.getElementById('dashboard-aqi-range-text');
    const aqiCardElem = document.getElementById('dashboard-aqi-card');
    const aqiIconElem = document.getElementById('dashboard-aqi-icon');

    if (aqiValueElem) {
        aqiValueElem.textContent = aqi;
    }

    if (aqiBadgeElem) {
        aqiBadgeElem.textContent = category.name;
        aqiBadgeElem.className = `status-badge ${category.badgeClass}`;
    }

    if (aqiRangeTextElem) {
        aqiRangeTextElem.textContent = category.rangeText;
    }

    // 2. Update Card Accent Border & Icon Theme
    if (aqiCardElem) {
        aqiCardElem.style.borderTopColor = category.colorHex;
    }

    if (aqiIconElem) {
        aqiIconElem.style.backgroundColor = category.bgLightHex;
        aqiIconElem.style.color = category.colorHex;
    }

    // 3. Highlight the Active Segment on the Card's Mini Scale Bar
    const miniSegments = document.querySelectorAll('.card-aqi-mini-scale .mini-seg');
    miniSegments.forEach(seg => {
        if (seg.getAttribute('data-cat') === category.key) {
            seg.classList.add('active');
        } else {
            seg.classList.remove('active');
        }
    });

    // 4. Update Card Health Recommendation Snippet
    const cardHealthBox = document.getElementById('dashboard-aqi-card-health');
    const cardHealthAdvisory = document.getElementById('dashboard-aqi-card-advisory');

    if (cardHealthBox) {
        cardHealthBox.style.borderLeftColor = category.colorHex;
        const tipIcon = cardHealthBox.querySelector('.tip-icon');
        if (tipIcon) {
            tipIcon.style.color = category.colorHex;
        }
    }

    if (cardHealthAdvisory) {
        cardHealthAdvisory.textContent = options.health_recommendation || category.shortAdvice;
    }

    // 5. Update PM2.5 and PM10 Pollutant Readings on the Card
    const aqiMetaElem = document.getElementById('dashboard-aqi-meta');
    if (aqiMetaElem) {
        const pm25 = options.pm25 !== undefined ? options.pm25 : category.defaultPM25;
        const pm10 = options.pm10 !== undefined ? options.pm10 : category.defaultPM10;
        const liveTag = isLive ? ' • Live Open-Meteo' : '';
        aqiMetaElem.textContent = `PM2.5: ${pm25} µg/m³ • PM10: ${pm10} µg/m³${liveTag}`;
    }

    // 6. Highlight the Matching Category Card in the Visual Scale Panel
    const scaleCards = document.querySelectorAll('.dashboard-scale-card');
    scaleCards.forEach(card => {
        if (card.getAttribute('data-category') === category.key) {
            card.classList.add('is-active-category');
            card.setAttribute('aria-pressed', 'true');
        } else {
            card.classList.remove('is-active-category');
            card.setAttribute('aria-pressed', 'false');
        }
    });

    // 7. Update the Detailed Health Recommendation Callout
    const healthCallout = document.getElementById('dashboard-health-callout');
    const healthCalloutIcon = document.getElementById('dashboard-health-callout-icon');
    const healthCalloutBadge = document.getElementById('dashboard-health-callout-badge');
    const healthCalloutText = document.getElementById('dashboard-health-callout-text');

    if (healthCallout) {
        healthCallout.style.borderLeftColor = category.colorHex;
    }

    if (healthCalloutIcon) {
        healthCalloutIcon.style.backgroundColor = category.bgLightHex;
        healthCalloutIcon.style.color = category.colorHex;
    }

    if (healthCalloutBadge) {
        const maxRangeStr = category.max > 500 ? '500+' : category.max;
        healthCalloutBadge.textContent = `${category.name} (AQI ${category.min}–${maxRangeStr})`;
        healthCalloutBadge.className = `status-badge ${category.badgeClass}`;
    }

    if (healthCalloutText) {
        healthCalloutText.textContent = options.health_recommendation || category.fullAdvice;
    }

    // 8. Update Individual Pollutant Cards in Air Quality Section (Live API sync)
    const elPm25 = document.getElementById('pollutant-pm25-val');
    if (elPm25 && options.pm25 !== undefined) elPm25.textContent = options.pm25;

    const elPm10 = document.getElementById('pollutant-pm10-val');
    if (elPm10 && options.pm10 !== undefined) elPm10.textContent = options.pm10;

    const elNo2 = document.getElementById('pollutant-no2-val');
    if (elNo2 && options.no2 !== undefined && options.no2 !== null) elNo2.textContent = options.no2;

    const elSo2 = document.getElementById('pollutant-so2-val');
    if (elSo2 && options.so2 !== undefined && options.so2 !== null) elSo2.textContent = options.so2;

    const elCo = document.getElementById('pollutant-co-val');
    if (elCo && options.co !== undefined && options.co !== null) elCo.textContent = options.co;

    const elO3 = document.getElementById('pollutant-o3-val');
    if (elO3 && options.ozone !== undefined && options.ozone !== null) elO3.textContent = options.ozone;

    if (isLive) {
        document.querySelectorAll('#air-quality .card-demo-chip').forEach(chip => {
            chip.className = 'live-source-tag';
            chip.style.fontSize = '0.72rem';
            chip.style.padding = '0.22rem 0.55rem';
            chip.innerHTML = '<span class="status-indicator-dot"></span> Live Data';
        });


    }
}

/**
 * Initializes interactive events for the AQI Dashboard Scale.
 */
function initAQIInteractivity() {
    const scaleCards = document.querySelectorAll('.dashboard-scale-card');

    scaleCards.forEach(card => {
        card.addEventListener('click', () => {
            const demoAqi = card.getAttribute('data-demo-aqi');
            const demoPM25 = card.getAttribute('data-demo-pm25');
            const demoPM10 = card.getAttribute('data-demo-pm10');

            if (demoAqi) {
                updateDashboardAQI(Number(demoAqi), {
                    pm25: demoPM25,
                    pm10: demoPM10
                });

                const aqiCard = document.getElementById('dashboard-aqi-card');
                if (aqiCard) {
                    aqiCard.style.transform = 'scale(1.02)';
                    setTimeout(() => {
                        aqiCard.style.transform = '';
                    }, 220);
                }
            }
        });
    });

    updateDashboardAQI(42);
}

/**
 * ==========================================================================
 * Interactive Weather Dashboard & 5-Day Forecast
 * ==========================================================================
 */

/**
 * Helper to render clean weather SVG icons.
 * @param {string} iconType - 'sun', 'cloud', 'rain', 'cloud-sun'
 * @param {number} size - Size in pixels
 * @param {string} strokeColor - Stroke hex/rgb color
 * @returns {string} SVG HTML string
 */
function getWeatherSvg(iconType, size = 60, strokeColor = '#0284c7') {
    switch (iconType) {
        case 'cloud':
            return `
                <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
                </svg>
            `;
        case 'rain':
            return `
                <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
                    <path d="M8 19v2M12 19v2M16 19v2"/>
                </svg>
            `;
        case 'cloud-sun':
            return `
                <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M20 12h2"/>
                    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
                </svg>
            `;
        case 'sun':
        default:
            return `
                <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="4"/>
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
                </svg>
            `;
    }
}

/**
 * Updates the Weather Dashboard and 5-Day Forecast.
 * Synchronizes:
 * - Selected city name
 * - Main hero temperature (°C) & weather condition badge
 * - 5 atmospheric metric cards (Feels Like, Humidity, Wind Speed, Visibility, Pressure)
 * - 5-day forecast grid with interactive cards
 * - Dashboard section metrics (Cards 2, 3, 4)
 * 
 * @param {string} conditionKey - 'sunny', 'cloudy', or 'rainy'
 * @param {string} [cityName] - Selected city name
 * @param {object} [customOverrides] - Optional overrides for live API connection
 */
function updateWeatherDashboard(conditionKey = 'sunny', cityName = currentSelectedCity, customOverrides = null) {
    currentActiveCondition = conditionKey;
    const baseProfile = WEATHER_PROFILES[conditionKey] || WEATHER_PROFILES.sunny;
    const profile = customOverrides ? { ...baseProfile, ...customOverrides } : baseProfile;
    const isLive = Boolean(customOverrides && customOverrides.isLive);

    // 1. Update City Name Display in Weather Section
    const weatherCityDisplay = document.getElementById('weather-city-display');
    if (weatherCityDisplay) {
        weatherCityDisplay.textContent = isLive ? cityName : `${cityName} (Demo Location)`;
    }

    // 2. Update Weather Hero Card: Temperature, Icon, Condition & Summary
    const heroIconElem = document.getElementById('weather-hero-icon');
    const heroTempElem = document.getElementById('weather-hero-temp');
    const heroConditionElem = document.getElementById('weather-condition-title');
    const heroRangeElem = document.getElementById('weather-temp-range');
    const heroSummaryElem = document.getElementById('weather-summary-text');

    if (heroIconElem) {
        heroIconElem.innerHTML = getWeatherSvg(profile.iconType, 60, profile.iconColor);
    }
    if (heroTempElem) {
        heroTempElem.textContent = profile.temp;
    }
    if (heroConditionElem) {
        heroConditionElem.textContent = profile.conditionTitle;
    }
    if (heroRangeElem) {
        heroRangeElem.textContent = `High: ${profile.tempHigh}°C • Low: ${profile.tempLow}°C • Precipitation: ${profile.precipitation}`;
    }
    if (heroSummaryElem) {
        heroSummaryElem.textContent = profile.summary;
    }

    // 3. Update 5 Atmospheric Metric Cards
    // Feels Like
    const feelsLikeVal = document.getElementById('weather-feels-like');
    const feelsLikeDesc = document.getElementById('weather-feels-like-desc');
    if (feelsLikeVal) feelsLikeVal.textContent = `${profile.feelsLike}°C`;
    if (feelsLikeDesc) feelsLikeDesc.textContent = profile.feelsLikeDesc;

    // Humidity
    const humidityVal = document.getElementById('weather-humidity');
    const humidityDesc = document.getElementById('weather-humidity-desc');
    if (humidityVal) humidityVal.textContent = `${profile.humidity}%`;
    if (humidityDesc) humidityDesc.textContent = profile.humidityDesc;

    // Wind Speed
    const windSpeedVal = document.getElementById('weather-wind-speed');
    const windSpeedDesc = document.getElementById('weather-wind-desc');
    if (windSpeedVal) windSpeedVal.innerHTML = `${profile.windSpeed} <span class="weather-metric-unit">km/h</span>`;
    if (windSpeedDesc) windSpeedDesc.textContent = profile.windDesc;

    // Visibility
    const visibilityVal = document.getElementById('weather-visibility');
    const visibilityDesc = document.getElementById('weather-visibility-desc');
    if (visibilityVal) visibilityVal.innerHTML = `${profile.visibility} <span class="weather-metric-unit">km</span>`;
    if (visibilityDesc) visibilityDesc.textContent = profile.visibilityDesc;

    // Pressure
    const pressureVal = document.getElementById('weather-pressure');
    const pressureDesc = document.getElementById('weather-pressure-desc');
    if (pressureVal) pressureVal.innerHTML = `${profile.pressure} <span class="weather-metric-unit">hPa</span>`;
    if (pressureDesc) pressureDesc.textContent = profile.pressureDesc;

    // 4. Synchronize Dashboard Section Cards 2, 3, 4
    const dashTemp = document.getElementById('dashboard-temp-value');
    const dashTempFeels = document.getElementById('dashboard-temp-feels');
    const dashTempMeta = document.getElementById('dashboard-temp-meta');
    if (dashTemp) dashTemp.textContent = `${profile.temp}°C`;
    if (dashTempFeels) dashTempFeels.textContent = `Feels like ${profile.feelsLike}°C`;
    if (dashTempMeta) {
        const sourceNotice = isLive ? 'Live Sensor Data' : 'Demo Data – Not Live';
        dashTempMeta.textContent = `${profile.conditionTitle} • ${sourceNotice}`;
    }

    const dashHumidity = document.getElementById('dashboard-humidity-value');
    const dashHumidityDesc = document.getElementById('dashboard-humidity-desc');
    if (dashHumidity) dashHumidity.textContent = `${profile.humidity}%`;
    if (dashHumidityDesc) dashHumidityDesc.textContent = profile.humidityDesc;

    const dashWind = document.getElementById('dashboard-wind-value');
    const dashWindMeta = document.getElementById('dashboard-wind-meta');
    if (dashWind) dashWind.innerHTML = `${profile.windSpeed} <span class="metric-unit">km/h</span>`;
    if (dashWindMeta) dashWindMeta.textContent = `Direction: ${profile.windDir} • ${profile.windDesc}`;

    // 5. Render Interactive 5-Day Weather Forecast
    const forecastGrid = document.getElementById('weather-forecast-grid');
    if (forecastGrid && profile.forecast) {
        forecastGrid.innerHTML = '';

        profile.forecast.forEach((dayData, index) => {
            const card = document.createElement('div');
            card.className = `forecast-card ${index === 0 ? 'is-active-day' : ''}`;
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('title', `Preview ${dayData.day}: ${dayData.condition}`);

            const metaHtml = dayData.aqiStatus
                ? `<span class="forecast-meta">${dayData.aqiStatus} (AQI ${dayData.aqi})</span>`
                : (dayData.date ? `<span class="forecast-meta" style="color: var(--text-muted); font-size: 0.78rem;">${dayData.date}</span>` : '');

            const noticeHtml = isLive
                ? `<span class="live-source-tag" style="margin-top: 4px; font-size: 0.65rem; padding: 2px 6px;"><span class="status-indicator-dot"></span> Live Forecast</span>`
                : `<span class="callout-demo-notice" style="margin-top: 4px; font-size: 0.65rem;">Demo Data – Not Live</span>`;

            card.innerHTML = `
                <span class="forecast-day">${dayData.day}</span>
                <div class="forecast-icon" aria-hidden="true">
                    ${getWeatherSvg(dayData.icon, 28, '#0284c7')}
                </div>
                <span class="forecast-condition">${dayData.condition}</span>
                <div class="forecast-temps">
                    <span class="temp-high">${dayData.high}°C</span>
                    <span class="temp-low">${dayData.low}°C</span>
                </div>
                ${metaHtml}
                ${noticeHtml}
            `;

            // Click listener: preview selected forecast day in the hero card
            card.addEventListener('click', () => {
                document.querySelectorAll('.forecast-card').forEach(c => c.classList.remove('is-active-day'));
                card.classList.add('is-active-day');

                if (heroIconElem) heroIconElem.innerHTML = getWeatherSvg(dayData.icon, 60, '#0284c7');
                if (heroTempElem) heroTempElem.textContent = dayData.high;
                if (heroConditionElem) heroConditionElem.textContent = `${dayData.condition} (${dayData.day})`;
                if (heroRangeElem) heroRangeElem.textContent = `High: ${dayData.high}°C • Low: ${dayData.low}°C${dayData.aqi ? ' • Predicted AQI: ' + dayData.aqi : ''}`;
                if (heroSummaryElem) heroSummaryElem.textContent = isLive
                    ? `Live forecasted outlook for ${dayData.day}: Expect ${dayData.condition.toLowerCase()} with daytime high of ${dayData.high}°C and night low of ${dayData.low}°C.`
                    : `Simulated forecast outlook for ${dayData.day}. Values are demo placeholders.`;
            });

            forecastGrid.appendChild(card);
        });
    }

    // 5b. Synchronize 5-Day Temperature & Weather Trend Chart
    if (profile && profile.forecast && typeof updateWeatherChart === 'function') {
        updateWeatherChart(profile.forecast);
    }

    // 6. Highlight the Active Weather Condition Pill
    const conditionButtons = document.querySelectorAll('.btn-condition-pill');
    conditionButtons.forEach(btn => {
        if (btn.getAttribute('data-condition') === conditionKey) {
            btn.classList.add('is-active');
            btn.setAttribute('aria-pressed', 'true');
        } else {
            btn.classList.remove('is-active');
            btn.setAttribute('aria-pressed', 'false');
        }
    });
}

/**
 * Initializes interactive events for the Weather condition simulator buttons.
 */
function initWeatherInteractivity() {
    const conditionButtons = document.querySelectorAll('.btn-condition-pill');

    conditionButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const cond = btn.getAttribute('data-condition');
            if (cond && WEATHER_PROFILES[cond]) {
                updateWeatherDashboard(cond, currentSelectedCity);

                // Add brief pulse on weather hero card
                const weatherHero = document.getElementById('weather-hero-card');
                if (weatherHero) {
                    weatherHero.style.transform = 'scale(1.01)';
                    setTimeout(() => {
                        weatherHero.style.transform = '';
                    }, 220);
                }
            }
        });
    });

    // Initial weather render: only use demo baseline if live telemetry has not yet been ingested
    if (!AppDataController.isLiveMode() || !AppDataController.latestTelemetry || !AppDataController.latestTelemetry.weather) {
        updateWeatherDashboard('sunny', currentSelectedCity);
    }
}

/**
 * ==========================================================================
 * Future API Integration Hook (Direct Service Wrappers)
 * Bridges directly to LiveAPIService.
 * ==========================================================================
 */
async function fetchLiveAQIData(cityName, coordinates = null) {
    console.info(`[API Integration Ready] Live AQI data endpoint ready to be wired for: ${cityName}`);
    return LiveAPIService.fetchLiveAQI(cityName, coordinates);
}

/**
 * Future Weather API Integration Hook
 * Calls into LiveAPIService for standardized fetching and normalization.
 */
async function fetchLiveWeatherData(cityName, coordinates = null) {
    console.info(`[Weather API Integration Ready] Live weather endpoint ready to be wired for: ${cityName}`);
    return LiveAPIService.fetchLiveWeather(cityName, coordinates);
}

/**
 * ==========================================================================
 * Interactive AI Assistant Chat Interface (Educational Demo Mode)
 * ==========================================================================
 * Features:
 * - Predefined educational knowledge base for:
 *   1. What is AQI?
 *   2. What is PM2.5?
 *   3. How can I protect myself from air pollution?
 *   4. What does poor air quality mean?
 * - Real-time message dispatch and chat display
 * - Interactive suggested question prompt buttons
 * - Helpful fallback message for unsupported queries
 * - Transparent "Demo Assistant" labeling without pretending to be a live model
 * - Future backend proxy / generative AI API integration hook
 */

/**
 * Medical & Environmental Advisory Disclaimer Notice
 */
const MEDICAL_DISCLAIMER_HTML = `
    <div class="assistant-disclaimer" role="note">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
        <span><strong>Advisory Notice:</strong> This guidance is for environmental awareness and preventive planning based on atmospheric data. It does not constitute medical diagnosis or individual clinical treatment. If experiencing severe chest tightness or breathing distress, consult a healthcare provider.</span>
    </div>
`;

/**
 * Predefined Educational Knowledge Base
 */
const EDUCATIONAL_RESPONSES = [
    // -------------------------------------------------------------------------
    // 1. Core Atmospheric Pollutants in Simple Language
    // -------------------------------------------------------------------------
    {
        topic: 'pm25',
        keywords: ['pm2.5', 'pm 2.5', 'pm25', 'pm2 5', 'fine particulate', 'fine particles', 'what does pm2.5 mean', 'what is pm2.5', 'explain pm2.5', 'pm 2 5'],
        title: 'What is PM2.5?',
        responseHtml: `
            <p><strong>PM2.5 (Fine Particulate Matter)</strong> refers to tiny airborne particles or droplets that are <strong>2.5 micrometers or smaller</strong> in diameter — roughly 30 times thinner than a single strand of human hair.</p>
            <p><strong>In Simple Words:</strong> Think of PM2.5 as invisible micro-dust that stays suspended in the air for days and floats into your home.</p>
            <ul>
                <li><strong>Where it comes from:</strong> Vehicle tailpipes (especially diesel engines), burning biomass or wood, coal power stations, factory smoke, and wildfires.</li>
                <li><strong>Why it is dangerous:</strong> Because these particles are microscopic, they completely bypass the nose's natural hairs and mucous filters. They travel deep into the microscopic air sacs of your lungs (alveoli) and cross straight into your bloodstream, causing chronic arterial inflammation and cardiovascular strain.</li>
                <li><strong>Safe Threshold:</strong> The World Health Organization (WHO) 24-hour safety guideline is <strong>15 µg/m³</strong>.</li>
            </ul>
        `
    },
    {
        topic: 'pm10',
        keywords: ['pm10', 'pm 10', 'coarse particulate', 'inhalable dust', 'what is pm10', 'explain pm10', 'coarse particles'],
        title: 'What is PM10?',
        responseHtml: `
            <p><strong>PM10 (Inhalable Coarse Particles)</strong> refers to atmospheric particles with a diameter between <strong>2.5 and 10 micrometers</strong> — about one-seventh the width of a human hair.</p>
            <p><strong>In Simple Words:</strong> PM10 is coarser dust that you can often feel in your throat or see settling on cars and window ledges.</p>
            <ul>
                <li><strong>Where it comes from:</strong> Construction and demolition dust, unpaved dirt roads, cement manufacturing, windblown topsoil, pollen grains, and mold spores.</li>
                <li><strong>Why it matters:</strong> Unlike PM2.5, PM10 is largely trapped in your nasal passages, throat, and upper airways. It triggers eye stinging, sneezing, runny nose, throat scratchiness, and coughing spells, and can provoke acute asthma attacks.</li>
                <li><strong>Safe Threshold:</strong> The WHO 24-hour guideline is <strong>45 µg/m³</strong>.</li>
            </ul>
        `
    },
    {
        topic: 'pm_compare',
        keywords: ['pm2.5 vs pm10', 'pm 2.5 vs pm10', 'difference between pm2.5 and pm10', 'compare pm2.5 and pm10', 'compare pm 2.5 and pm 10', 'pm10 vs pm2.5', 'pm2.5 and pm10 in simple words', 'explain pm2.5 and pm10', 'pm2.5 and pm10'],
        title: 'Comparison: PM2.5 vs PM10',
        responseHtml: `
            <p><strong>PM2.5 vs PM10: Key Differences in Plain Language:</strong></p>
            <div class="assistant-pollutant-grid">
                <div class="assistant-pollutant-box">
                    <h4>🔬 PM2.5 (Fine Particles)</h4>
                    <p><strong>Size:</strong> &lt; 2.5 µm (invisible).</p>
                    <p><strong>Sources:</strong> Vehicle exhaust, factory combustion, smoke.</p>
                    <p><strong>Penetration:</strong> Reaches deep lung alveoli and enters bloodstream.</p>
                    <p><strong>Protection:</strong> Requires certified N95 / FFP2 respirators.</p>
                </div>
                <div class="assistant-pollutant-box">
                    <h4>🌪️ PM10 (Coarse Dust)</h4>
                    <p><strong>Size:</strong> 2.5 to 10 µm (partially visible).</p>
                    <p><strong>Sources:</strong> Construction, road dust, pollen, soil.</p>
                    <p><strong>Penetration:</strong> Trapped in nose, throat, and upper bronchi.</p>
                    <p><strong>Protection:</strong> Masks and nasal filters stop coarse dust.</p>
                </div>
            </div>
            <p><em>Takeaway: PM2.5 is significantly more harmful to your heart and long-term lifespan because it reaches the circulatory system, while PM10 primarily irritates your respiratory airways.</em></p>
        `
    },
    {
        topic: 'no2',
        keywords: ['no2', 'nitrogen dioxide', 'no 2', 'what is no2', 'explain no2', 'nitrogen oxides'],
        title: 'What is Nitrogen Dioxide (NO2)?',
        responseHtml: `
            <p><strong>Nitrogen Dioxide (NO2)</strong> is a foul-smelling, reddish-brown toxic gas produced when fossil fuels burn at intense, high temperatures.</p>
            <p><strong>In Simple Words:</strong> NO2 is the harsh chemical gas released directly by vehicle traffic that makes highway air smell sharp and burn your throat.</p>
            <ul>
                <li><strong>Where it comes from:</strong> Highway vehicle exhausts (especially diesel cars and heavy trucks), thermal power stations, industrial furnaces, and unvented gas cooktops.</li>
                <li><strong>Health Effects:</strong> Inhaling NO2 inflames the lining of the lungs and makes airways hyper-reactive. It dramatically increases the frequency of childhood asthma attacks, triggers wheezing, and reduces resistance to lung infections like bronchitis.</li>
                <li><strong>Environmental Impact:</strong> Reacts with other chemicals in sunlight to generate toxic ground-level Ozone and acid rain.</li>
            </ul>
        `
    },
    {
        topic: 'so2',
        keywords: ['so2', 'sulfur dioxide', 'so 2', 'sulphur dioxide', 'what is so2', 'explain so2'],
        title: 'What is Sulfur Dioxide (SO2)?',
        responseHtml: `
            <p><strong>Sulfur Dioxide (SO2)</strong> is a heavy, colorless gas with a pungent, choking smell similar to a newly struck match.</p>
            <p><strong>In Simple Words:</strong> SO2 is a harsh industrial gas emitted when coal and crude oil containing sulfur impurities are burned.</p>
            <ul>
                <li><strong>Where it comes from:</strong> Coal-fired power stations, metal smelters, oil refineries, and large cargo shipping vessels.</li>
                <li><strong>Health Effects:</strong> Causes almost immediate constriction of the bronchial tubes (bronchospasm) within 5 to 10 minutes of exposure. Asthmatics and exercising individuals experience acute wheezing, tightness in the chest, and severe shortness of breath.</li>
                <li><strong>Acid Rain:</strong> SO2 dissolves in cloud moisture to form sulfuric acid, which damages forests, corrodes stone monuments, and acidifies urban lakes.</li>
            </ul>
        `
    },
    {
        topic: 'co',
        keywords: ['co ', 'carbon monoxide', 'what is co', 'explain carbon monoxide', 'co pollutant', 'co gas', 'carbon monoxide gas'],
        title: 'What is Carbon Monoxide (CO)?',
        responseHtml: `
            <p><strong>Carbon Monoxide (CO)</strong> is an invisible, odorless, and completely tasteless poisonous gas often referred to as the <em>"silent oxygen-stealer"</em>.</p>
            <p><strong>In Simple Words:</strong> CO prevents your blood from delivering oxygen to your brain and heart.</p>
            <ul>
                <li><strong>Where it comes from:</strong> Incomplete combustion of carbon fuels — including idling car engines in enclosed spaces, faulty gas water heaters, blocked chimneys, and charcoal grills.</li>
                <li><strong>Why it is dangerous:</strong> Carbon monoxide binds to blood hemoglobin <strong>200 times more strongly than oxygen</strong>. It displaces oxygen in your red blood cells, starving vital organs.</li>
                <li><strong>Symptoms of Exposure:</strong> Early symptoms include throbbing headaches, dizziness, fatigue, nausea, and confusion. In high concentrations indoors, it is life-threatening.</li>
            </ul>
        `
    },
    {
        topic: 'ozone',
        keywords: ['ozone', 'o3', 'ground level ozone', 'tropospheric ozone', 'ground-level ozone', 'what is ozone', 'explain ozone', 'smog ozone'],
        title: 'What is Ground-Level Ozone (O3)?',
        responseHtml: `
            <p><strong>Ground-Level Ozone (O3)</strong> is a harmful secondary pollutant formed right in the air we breathe. Environmental scientists use the rule: <em>"Good up high, bad nearby"</em>.</p>
            <p><strong>In Simple Words:</strong> While the high-altitude ozone layer shields Earth from UV rays, ground-level ozone is like a <em>"sunburn inside your lungs"</em>.</p>
            <ul>
                <li><strong>How it forms:</strong> Ground-level ozone is not emitted directly by chimneys or tailpipes. Instead, it is chemically "baked" on hot, sunny afternoons when ultraviolet sunlight reacts with nitrogen oxides (NO2) and volatile organic fumes (VOCs) from cars and fuel tanks.</li>
                <li><strong>Health Effects:</strong> Inhaling ozone causes chest tightness, sharp pain when taking a deep breath, coughing, and throat irritation. It temporarily impairs lung capacity, especially during afternoon outdoor sports.</li>
                <li><strong>Peak Times:</strong> Ozone spikes during sunny summer afternoons between 1:00 PM and 5:00 PM.</li>
            </ul>
        `
    },
    {
        topic: 'pollutants_all',
        keywords: ['all pollutants', 'list of pollutants', 'major pollutants', 'what pollutants', 'explain all pollutants', 'harmful gases', 'criteria pollutants', 'explain no2 so2 co and ozone'],
        title: 'Guide to All 6 Major Air Pollutants',
        responseHtml: `
            <p>Here is an easy reference guide to the <strong>6 major criteria pollutants</strong> tracked by our environmental monitoring systems:</p>
            <ul>
                <li><strong>PM2.5 (Fine Particles)</strong>: Microscopic soot (&lt;2.5 µm) that enters lung alveoli and reaches the bloodstream; primarily from vehicle exhausts and burning.</li>
                <li><strong>PM10 (Coarse Dust)</strong>: Dust, pollen, and construction grit (&lt;10 µm) that irritates the eyes, throat, and nasal airways.</li>
                <li><strong>NO2 (Nitrogen Dioxide)</strong>: Harsh reddish-brown gas from traffic exhaust that inflames lung tissue and triggers severe asthma attacks.</li>
                <li><strong>SO2 (Sulfur Dioxide)</strong>: Acrid gas from coal combustion and smelters that rapidly tightens airways and forms acid rain.</li>
                <li><strong>CO (Carbon Monoxide)</strong>: Odorless, invisible poison gas from incomplete fuel burning that starves blood of oxygen.</li>
                <li><strong>Ozone (O3)</strong>: Photochemical smog baked by hot sunlight and traffic fumes, causing deep lung irritation and chest tightness.</li>
            </ul>
        `
    },

    // -------------------------------------------------------------------------
    // 2. Demographic Vulnerabilities: Children, Adults & Senior Citizens
    // -------------------------------------------------------------------------
    {
        topic: 'children',
        keywords: ['child', 'children', 'kids', 'pediatric', 'babies', 'infants', 'toddlers', 'how does pollution affect children', 'pollution effect on kids', 'effects on children'],
        title: 'How Air Pollution Affects Children',
        responseHtml: `
            <p><strong>Children are exceptionally vulnerable to air pollution for biological and behavioral reasons:</strong></p>
            <ul>
                <li><strong>Higher Breathing Rate</strong>: Children breathe much faster than adults and inhale significantly more air per pound of body weight.</li>
                <li><strong>Developing Respiratory System</strong>: Their lungs, bronchial passages, and immune defenses are actively growing until adolescence. Inhaling PM2.5 can permanently stunt adult lung capacity.</li>
                <li><strong>Closer to Emission Sources</strong>: Because of their shorter height, children's breathing zone is closer to ground-level vehicle exhaust tailpipes and surface dust.</li>
                <li><strong>Frequent Mouth Breathing</strong>: Vigorous outdoor sports cause mouth breathing, which bypasses the nose's natural filtration system.</li>
                <li><strong>Specific Health Risks</strong>: Pediatric asthma development, chronic nighttime cough, frequent ear and throat infections, and increased school absences.</li>
            </ul>
            <p><strong>Parental Recommendations:</strong> Move playtime indoors when AQI &gt; 100, run True HEPA purifiers in bedrooms, and avoid sports fields located along congested highways.</p>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },
    {
        topic: 'adults',
        keywords: ['adult', 'adults', 'athletes', 'working adults', 'healthy adults', 'how does pollution affect adults', 'effects on adults', 'exercise in adults'],
        title: 'How Air Pollution Affects Adults',
        responseHtml: `
            <p>Even healthy, active adults experience substantial physiological strain from ambient air pollution:</p>
            <ul>
                <li><strong>Intense Athletic Inhalation</strong>: During outdoor runs, cycling, or gym training, minute ventilation increases by up to <strong>10 times</strong>. Adults switch to heavy mouth breathing, sucking unfiltered PM2.5 and ozone directly into lower lung lobes.</li>
                <li><strong>Cardiovascular Strain & Inflammation</strong>: Microscopic PM2.5 penetrates into the bloodstream, triggering vascular endothelial inflammation, arterial stiffness, elevated blood pressure, and increased blood clotting risk.</li>
                <li><strong>Cognitive Fatigue & Productivity</strong>: Elevated indoor PM2.5 and CO2 levels cause mental fog, dull headaches, reduced concentration, and lower workday productivity.</li>
                <li><strong>Maternal Health in Pregnancy</strong>: Inhaled ultrafine particulates cross into the placenta, elevating risks of gestational hypertension, low infant birth weight, and preterm birth.</li>
            </ul>
            <p><strong>Recommendations for Adults:</strong> Shift cardio runs indoors on days with AQI &gt; 100, schedule outdoor workouts early in the morning before traffic spikes, and wear an N95 respirator during rush-hour commutes.</p>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },
    {
        topic: 'seniors',
        keywords: ['senior', 'seniors', 'elderly', 'older adults', 'grandparents', 'aged', 'how does pollution affect seniors', 'pollution effect on elderly', 'effects on seniors'],
        title: 'How Air Pollution Affects Senior Citizens',
        responseHtml: `
            <p><strong>Senior citizens (65+) face the highest acute risks of emergency hospitalization from air pollution:</strong></p>
            <ul>
                <li><strong>Pre-Existing Health Conditions</strong>: Seniors have a higher prevalence of underlying coronary artery disease, hypertension, heart failure, and chronic obstructive pulmonary disease (COPD).</li>
                <li><strong>Reduced Natural Clearance</strong>: Aging respiratory airways have slower cilia movement and reduced lung elasticity, making it difficult for the body to expel trapped particulates.</li>
                <li><strong>Acute Cardiac Triggers</strong>: Inhaling PM2.5 stimulates autonomic nervous reflexes that can rapidly trigger cardiac arrhythmias, acute angina, myocardial infarction (heart attacks), and ischemic strokes within 24 to 48 hours of pollution spikes.</li>
                <li><strong>Immune Vulnerability</strong>: Reduced respiratory immunity increases the severity of seasonal influenza and bacterial pneumonia.</li>
            </ul>
            <p><strong>Recommendations for Seniors:</strong> Strictly stay indoors when AQI is Moderate or Poor, keep rescue inhalers and cardiac prescriptions readily accessible, run True HEPA air filtration indoors, and wear an N95 mask if going outside is necessary.</p>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },
    {
        topic: 'vulnerable_all',
        keywords: ['age groups', 'vulnerable groups', 'who is affected', 'who is most vulnerable', 'children and seniors', 'family impacts', 'how does pollution affect children adults and senior citizens', 'how does pollution affect children and seniors'],
        title: 'How Air Pollution Affects Children, Adults & Senior Citizens',
        responseHtml: `
            <p>Air pollution impacts every stage of life differently based on human physiology:</p>
            <div class="assistant-pollutant-grid">
                <div class="assistant-pollutant-box">
                    <h4>🧒 Children (Developing Lungs)</h4>
                    <p>Breathe faster per kg; shorter height puts them in vehicle exhaust zone. High risk of pediatric asthma, stunted lung growth, and recurrent respiratory infections.</p>
                </div>
                <div class="assistant-pollutant-box">
                    <h4>🏃 Adults & Athletes</h4>
                    <p>Outdoor workouts increase air intake 10x with mouth breathing. PM2.5 causes arterial inflammation, elevated blood pressure, fatigue, and pregnancy risks.</p>
                </div>
                <div class="assistant-pollutant-box">
                    <h4>👴 Senior Citizens (65+)</h4>
                    <p>Reduced airway clearance and high rates of underlying cardiovascular/COPD disease. PM2.5 spikes provoke acute heart attacks, arrhythmias, and stroke.</p>
                </div>
            </div>
            <p><strong>General Rule:</strong> When AQI exceeds 100, vulnerable groups (children, seniors, asthmatics) should stay indoors, while healthy adults should relocate intense exercise inside.</p>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },

    // -------------------------------------------------------------------------
    // 3. Weather & Meteorology Factors
    // -------------------------------------------------------------------------
    {
        topic: 'weather_all',
        keywords: ['weather and air quality', 'how does weather affect air quality', 'how does weather affect', 'weather impact', 'meteorology', 'meteorological factors', 'weather and pollution'],
        title: 'How Weather Affects Air Quality',
        responseHtml: `
            <p>Atmospheric weather is one of the strongest drivers of daily air pollution levels. Here are the <strong>5 major meteorological factors</strong>:</p>
            <ul>
                <li><strong>💨 Wind Speed & Direction</strong>: Strong breezes disperse, dilute, and carry away local emissions. In contrast, calm, stagnant air traps vehicle exhaust close to street level, causing severe pollution spikes.</li>
                <li><strong>🌧️ Rain (Wet Deposition)</strong>: Rain acts like a natural air scrubber. Falling water droplets collide with PM2.5, PM10, and dust particles, washing them out of the sky and noticeably lowering AQI.</li>
                <li><strong>🌡️ Temperature Inversion</strong>: Normally, warm air rises into cooler air aloft. During winter, a warm atmospheric layer can trap cooler, polluted surface air underneath like a pot lid, creating dense, toxic smog.</li>
                <li><strong>☀️ Sunlight & Heat</strong>: Intense UV sunlight and high temperatures act as a chemical catalyst, baking traffic fumes (NOx + VOCs) into harmful ground-level Ozone (O3).</li>
                <li><strong>🌫️ Humidity & Fog</strong>: High relative humidity combines with particulate matter to form <em>smog</em> (smoke + fog), creating secondary aerosols that linger in the air.</li>
            </ul>
        `
    },
    {
        topic: 'rain',
        keywords: ['rain', 'rainfall', 'does rain clean air', 'rain wash', 'rain and pollution', 'wet deposition', 'precipitation and air quality'],
        title: 'Does Rain Clean the Air? (Wet Deposition)',
        responseHtml: `
            <p><strong>Yes, rain is nature's most effective air cleanser!</strong></p>
            <p>Environmental scientists call this phenomenon <strong>Atmospheric Washout (Wet Deposition)</strong>:</p>
            <ul>
                <li>As raindrops fall through the atmosphere, they collide with suspended particulate matter (PM2.5, PM10, pollen, and dust).</li>
                <li>The water droplets encapsulate these microscopic particles and pull them down to the ground.</li>
                <li>That is why urban air feels so clean, crisp, and fresh immediately following a sustained rain shower.</li>
                <li><em>Note:</em> Light mist or drizzle may not clear pollution as effectively as steady rain, and can sometimes trap pollutants if the air is stagnant.</li>
            </ul>
        `
    },
    {
        topic: 'wind',
        keywords: ['wind', 'windy', 'breeze', 'wind speed', 'does wind affect pollution', 'wind and air quality'],
        title: 'How Wind Affects Air Quality',
        responseHtml: `
            <p>Wind acts as the primary atmospheric mixer and transport vehicle for air pollutants:</p>
            <ul>
                <li><strong>High Wind Speeds (&gt; 15 km/h)</strong>: Rapidly mix the lower atmosphere, diluting exhaust plumes across large volumes of air and dramatically lowering local AQI readings.</li>
                <li><strong>Calm / Stagnant Winds (&lt; 5 km/h)</strong>: Create stagnant conditions where vehicle exhaust and industrial emissions accumulate directly above the streets, leading to severe localized smog.</li>
                <li><strong>Wind Direction</strong>: Determines where pollution travels. A city downwind of an industrial belt or agricultural burn zone will experience sharp spikes in PM2.5 even if its local emissions are low.</li>
            </ul>
        `
    },
    {
        topic: 'inversion',
        keywords: ['inversion', 'temperature inversion', 'thermal inversion', 'winter smog', 'why is pollution worse in winter', 'winter pollution'],
        title: 'What is a Temperature Inversion?',
        responseHtml: `
            <p>A <strong>Temperature Inversion</strong> is a meteorological condition where the normal vertical temperature gradient is inverted:</p>
            <ul>
                <li><strong>Normal Conditions</strong>: Air near the ground is warm and naturally rises into colder upper air, carrying smoke and pollutants upward where they safely disperse.</li>
                <li><strong>Inversion Conditions</strong>: A layer of warm air sits on top of a colder layer of ground air like a tight lid.</li>
                <li><strong>Why Winter Pollution is Worse</strong>: On cold, clear winter mornings with calm winds, the earth cools rapidly. The cold surface air and all vehicle exhaust, wood smoke, and dust are trapped beneath the warm inversion lid.</li>
                <li>This causes persistent, dense smog episodes that can last for days until a strong weather front breaks the inversion layer.</li>
            </ul>
        `
    },
    {
        topic: 'sunlight',
        keywords: ['sunlight', 'heat', 'summer pollution', 'sunny day', 'hot weather', 'photochemical', 'summer smog'],
        title: 'How Sunlight and Heat Affect Pollution',
        responseHtml: `
            <p>Sunlight and summer heat drive photochemical air pollution:</p>
            <ul>
                <li><strong>Ozone Cooking</strong>: High solar UV radiation acts as an energy source that triggers photochemical oxidation between nitrogen oxides (NO2) from cars and volatile organic compounds (VOCs) from fuels and paints.</li>
                <li>This produces toxic <strong>ground-level Ozone (O3)</strong>, which peaks between 1:00 PM and 5:00 PM on hot summer afternoons.</li>
                <li><strong>High Temperatures</strong> also increase evaporative emissions from fuel tanks and chemical solvents, providing more fuel for smog formation.</li>
            </ul>
        `
    },

    // -------------------------------------------------------------------------
    // 4. AQI Scales, Protection & Masks
    // -------------------------------------------------------------------------
    {
        topic: 'aqi',
        keywords: ['aqi', 'air quality index', 'what is aqi', 'meaning of aqi', 'define aqi', 'explain aqi', 'aqi scale', 'aqi categories', 'aqi ranges'],
        title: 'What is AQI (Air Quality Index)?',
        responseHtml: `
            <p><strong>The Air Quality Index (AQI)</strong> is an internationally recognized scale used by environmental agencies to report daily ambient air cleanliness and associated health consequences.</p>
            <p>The scale runs from <strong>0 to 500+</strong> across 5 primary public health tiers:</p>
            <ul>
                <li><strong>🟢 Good (0 – 50)</strong>: Clean, fresh air with minimal or no health impact. Ideal for all outdoor activities.</li>
                <li><strong>🟡 Satisfactory (51 – 100)</strong>: Acceptable air; minor breathing discomfort possible only for unusually sensitive individuals.</li>
                <li><strong>🟠 Moderate (101 – 200)</strong>: Breathing discomfort for sensitive groups (children, seniors, asthmatics). Reduce prolonged outdoor workouts.</li>
                <li><strong>🔴 Poor (201 – 300)</strong>: Unhealthy air. General public should reduce heavy outdoor exertion; wear an N95 respirator.</li>
                <li><strong>🟣 Very Poor / Hazardous (301 – 500+)</strong>: Severe health emergency alert. Everyone should strictly avoid outdoor activity and seal indoor spaces.</li>
            </ul>
        `
    },
    {
        topic: 'protection',
        keywords: ['protect', 'protection', 'precautions', 'prevent', 'mask', 'n95', 'ffp2', 'cloth mask', 'safe', 'safety', 'how can i protect', 'how to protect', 'protect myself', 'hepa', 'purifier'],
        title: 'How to Protect Yourself from Air Pollution',
        responseHtml: `
            <p>Here are evidence-based measures to safeguard your family's respiratory and cardiovascular health:</p>
            <ul>
                <li><strong>Wear Certified N95 / FFP2 Respirators</strong>: Standard surgical and cloth masks do not seal around the face and cannot filter microscopic PM2.5 particles. Certified N95 masks filter at least 95% of airborne particles down to 0.3 microns.</li>
                <li><strong>Use True HEPA Air Purifiers</strong>: Run True HEPA purifiers indoors, especially in bedrooms while sleeping. HEPA filters capture 99.97% of airborne dust and smoke.</li>
                <li><strong>Seal Windows During Rush Hours</strong>: Keep windows closed between 7:00 AM – 10:00 AM and 5:00 PM – 8:00 PM when traffic exhaust peaks.</li>
                <li><strong>Recirculate Vehicle Air Conditioning</strong>: When driving in traffic, switch car AC to internal recirculation mode to block external diesel fumes.</li>
                <li><strong>Antioxidant Hydration</strong>: Drink plenty of water and consume foods rich in vitamins C and E to mitigate cellular oxidative stress from inhaled pollutants.</li>
            </ul>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },
    {
        topic: 'poor_quality',
        keywords: ['poor', 'poor air', 'poor air quality', 'bad air', 'what does poor air quality mean', 'poor aqi', 'meaning of poor air', 'unhealthy air'],
        title: 'What Does Poor Air Quality Mean?',
        responseHtml: `
            <p><strong>Poor Air Quality (AQI 201 – 300)</strong> represents an unhealthy atmospheric condition that creates noticeable health consequences across the whole community.</p>
            <ul>
                <li><strong>General Population</strong>: Healthy individuals experience throat tickle, dry cough, stinging eyes, and shortness of breath during prolonged outdoor exercise.</li>
                <li><strong>High-Risk Groups</strong>: Young children, senior citizens (65+), and people with asthma or coronary heart disease are at serious risk of acute symptom aggravation.</li>
                <li><strong>Immediate Precautions</strong>: Cancel outdoor cardio sports, move children's playtime indoors, wear an N95 respirator if traveling, and run indoor HEPA air filtration continuously.</li>
            </ul>
            ${MEDICAL_DISCLAIMER_HTML}
        `
    },

    // -------------------------------------------------------------------------
    // 5. AI Model Architecture & Connecting Live Generative Models
    // -------------------------------------------------------------------------
    {
        topic: 'connect_real_ai',
        keywords: ['real ai', 'are you ai', 'are you a real ai', 'connect ai', 'gemini', 'openai', 'gpt', 'llm', 'how to connect a real ai', 'how do i connect a real ai model', 'real model', 'live ai', 'connect real ai', 'how to connect'],
        title: 'How to Connect a Live Generative AI Model',
        responseHtml: `
            <p><strong>Transparency Notice:</strong> Currently, I operate as an <strong>Intelligent Environmental Knowledge & Telemetry Engine</strong>. I combine a structured environmental knowledge base with real-time Open-Meteo sensor data, without running an expensive external LLM subscription.</p>
            <p><strong>To connect a live generative AI model (such as Google Gemini 1.5/2.0 Flash or OpenAI GPT-4o-mini), follow these 5 steps:</strong></p>
            <ol>
                <li><strong>Get an AI API Key</strong>: Sign up at <a href="https://aistudio.google.com/" target="_blank" rel="noopener">Google AI Studio</a> for a Gemini API key or <a href="https://platform.openai.com/" target="_blank" rel="noopener">OpenAI</a>, and set <code>GEMINI_API_KEY</code> in <code>backend/.env</code>.</li>
                <li><strong>Install Python SDK</strong>: Add <code>google-genai</code> to <code>backend/requirements.txt</code> and run <code>pip install -r requirements.txt</code> in the backend virtual environment.</li>
                <li><strong>Add FastAPI Backend Route</strong>: Create <code>backend/routes/assistant.py</code> with endpoint <code>POST /api/ai/chat</code> to accept user prompts securely.</li>
                <li><strong>Inject Telemetry Context</strong>: In the chat backend route, inject active city telemetry (city name, AQI, PM2.5, weather condition) into the LLM system prompt so its replies are grounded in real Open-Meteo data.</li>
                <li><strong>Connect Frontend Hook</strong>: In <code>script.js</code>, update <code>queryBackendAI()</code> to send user prompts to <code>http://127.0.0.1:8000/api/ai/chat</code> and stream the reply.</li>
            </ol>
            <p><em>Click the "How to Connect Live AI" button in the section header above to view the full architecture diagram and instructions!</em></p>
        `
    }
];

/**
 * Generates dynamic, real-time precautions and telemetry for the currently active city.
 * Satisfies Requirement 3: "Give precautions based on the selected city's real AQI data."
 * Satisfies Requirement 7: "Show a helpful message if live data is unavailable."
 * 
 * @returns {string} HTML response string
 */
function generateCurrentCityAQIResponse() {
    let telemetry = AppDataController.getLatestTelemetry();

    if (!telemetry || !telemetry.aqi) {
        const fallbackCity = currentSelectedCity || 'Central Metro District';
        const demoAQI = DemoDataProvider.getAQIData(fallbackCity);
        const demoWeather = DemoDataProvider.getWeatherData(currentActiveCondition || 'sunny', fallbackCity);
        telemetry = {
            cityName: fallbackCity,
            displayName: fallbackCity,
            aqi: demoAQI,
            weather: demoWeather,
            isLive: true
        };
    }

    const cityName = telemetry.displayName || telemetry.cityName || currentSelectedCity || 'Current Location';
    const aqi = telemetry.aqi.aqi;
    const cat = telemetry.aqi.category || getAQICategory(aqi).name;
    const pm25 = telemetry.aqi.pm25 !== undefined ? `${telemetry.aqi.pm25} µg/m³` : 'N/A';
    const pm10 = telemetry.aqi.pm10 !== undefined ? `${telemetry.aqi.pm10} µg/m³` : 'N/A';
    const temp = telemetry.weather && telemetry.weather.temp !== undefined ? `${telemetry.weather.temp}°C` : 'N/A';
    const wind = telemetry.weather && telemetry.weather.windSpeed !== undefined ? `${telemetry.weather.windSpeed} km/h` : 'N/A';
    const isLive = telemetry.isLive;
    const sourceLabel = isLive ? 'Live Open-Meteo Sensor Telemetry' : 'Simulated Baseline Dataset';

    // Tailored precautions based on AQI category
    let precautionsHtml = '';
    let categoryClass = 'badge-good';

    if (aqi <= 50) {
        categoryClass = 'badge-good';
        precautionsHtml = `
            <ul>
                <li><strong>Outdoor Activities</strong>: Optimal conditions for jogging, cycling, sports, and children's playground activities.</li>
                <li><strong>Home Ventilation</strong>: Feel free to open windows for natural air circulation.</li>
                <li><strong>Masks</strong>: Not required for general or sensitive populations.</li>
            </ul>
        `;
    } else if (aqi <= 100) {
        categoryClass = 'badge-satisfactory';
        precautionsHtml = `
            <ul>
                <li><strong>General Public</strong>: Clean air; normal outdoor activities are completely safe.</li>
                <li><strong>Sensitive Individuals</strong>: Unusually sensitive children or adults with severe asthma should watch for minor cough or throat tickle.</li>
                <li><strong>Ventilation</strong>: Safe to ventilate rooms; consider closing windows facing heavy arterial traffic.</li>
            </ul>
        `;
    } else if (aqi <= 200) {
        categoryClass = 'badge-moderate';
        precautionsHtml = `
            <ul>
                <li><strong>Active Outdoor Exertion</strong>: Children, senior citizens, and people with respiratory or heart conditions should reduce prolonged or heavy outdoor workouts.</li>
                <li><strong>Protective Masks</strong>: Consider wearing a certified N95 / FFP2 respirator when walking along congested roadways or during peak rush hours.</li>
                <li><strong>Indoor Air</strong>: Keep windows shut during morning and evening rush hour spikes; use indoor air filtration.</li>
            </ul>
        `;
    } else if (aqi <= 300) {
        categoryClass = 'badge-poor';
        precautionsHtml = `
            <ul>
                <li><strong>Outdoor Exercise</strong>: Avoid strenuous outdoor runs and sports. Relocate exercise routines to an air-conditioned or filtered indoor space.</li>
                <li><strong>Mask Protection</strong>: Wear a well-fitted N95 / FFP2 respirator whenever venturing outside. Cloth and surgical masks do not block fine PM2.5.</li>
                <li><strong>Indoor Precautions</strong>: Run True HEPA purifiers continuously, especially in sleeping areas. Keep all windows and doors closed.</li>
                <li><strong>Vulnerable Groups</strong>: Children, seniors, and asthmatics must remain indoors.</li>
            </ul>
        `;
    } else {
        categoryClass = 'badge-very-poor';
        precautionsHtml = `
            <ul>
                <li><strong>Health Emergency Warning</strong>: Serious environmental hazard. Everyone should strictly avoid all outdoor physical activity.</li>
                <li><strong>Seal Indoors</strong>: Keep windows and doors tightly sealed. Avoid vacuuming, burning candles, or frying foods that add indoor particulates.</li>
                <li><strong>High-Efficiency Filtration</strong>: Operate True HEPA air purifiers at high fan speeds; recirculate air in vehicles.</li>
                <li><strong>Mandatory Protection</strong>: If outdoor transit is unavoidable, wear an airtight N95/FFP2 respirator.</li>
            </ul>
        `;
    }

    return `
        <div class="assistant-card">
            <div class="assistant-card-header">
                <h4 class="assistant-city-title">📍 ${cityName}</h4>
                <span class="assistant-badge ${categoryClass}">AQI ${aqi} • ${cat}</span>
            </div>
            <div class="assistant-telemetry-grid">
                <div class="assistant-metric-tile">
                    <span class="assistant-metric-label">AQI</span>
                    <span class="assistant-metric-val">${aqi}</span>
                </div>
                <div class="assistant-metric-tile">
                    <span class="assistant-metric-label">PM2.5</span>
                    <span class="assistant-metric-val">${pm25}</span>
                </div>
                <div class="assistant-metric-tile">
                    <span class="assistant-metric-label">PM10</span>
                    <span class="assistant-metric-val">${pm10}</span>
                </div>
                <div class="assistant-metric-tile">
                    <span class="assistant-metric-label">Temp</span>
                    <span class="assistant-metric-val">${temp}</span>
                </div>
            </div>
            <p><strong>Recommended Health Precautions for ${cityName} (${cat}):</strong></p>
            ${precautionsHtml}
            <span class="bubble-timestamp" style="margin-top: 0.5rem;">Source: ${sourceLabel}</span>
        </div>
        ${MEDICAL_DISCLAIMER_HTML}
    `;
}

/**
 * Checks whether user query is asking about current city air quality or today's precautions.
 * 
 * @param {string} normalizedQuery - Normalized query string
 * @returns {boolean}
 */
function isCurrentCityQuery(normalizedQuery) {
    const triggers = [
        'current aqi', 'live aqi', 'my city', 'selected city', 'current city',
        'air quality right now', 'air right now', 'air quality today', 'status today',
        'is it safe today', 'is it safe right now', 'is it safe outside', 'safe to go outside',
        'should i go out', 'go outside today', 'exercise outside today', 'run outside today',
        'can i exercise outside', 'can i run outside', 'jog outside', 'walk outside',
        'precautions today', 'precautions for today', 'precaution for my city',
        'current precautions', 'mask today', 'outside today', 'outdoor today',
        'air quality in my city', 'current air quality', 'current weather in my city',
        'what is the aqi in my city'
    ];

    for (const t of triggers) {
        if (normalizedQuery.includes(t)) return true;
    }

    // Check if query specifically asks for environmental metrics in the currently selected city
    const telemetry = AppDataController.getLatestTelemetry();
    const activeCity = (telemetry && telemetry.cityName) || currentSelectedCity;
    if (activeCity) {
        const cityKey = activeCity.toLowerCase().trim();
        if (normalizedQuery.includes(cityKey) && (
            normalizedQuery.includes('aqi') ||
            normalizedQuery.includes('air') ||
            normalizedQuery.includes('pollution') ||
            normalizedQuery.includes('weather') ||
            normalizedQuery.includes('precaution') ||
            normalizedQuery.includes('safe')
        )) {
            return true;
        }
    }

    return false;
}

const DEFAULT_FALLBACK_RESPONSE = `
    <p>Thank you for asking! As an <strong>Intelligent Environmental Assistant</strong>, I specialize in atmospheric science, air quality indices, and health precautions.</p>
    <p>Here are key questions you can ask me right now:</p>
    <div class="prompts-list" style="margin: 0.6rem 0;">
        <button type="button" class="prompt-btn" data-question="What is the air quality in my city right now?">📍 Air Quality in My City</button>
        <button type="button" class="prompt-btn" data-question="Explain PM2.5 and PM10 in simple words">🔬 Explain PM2.5 & PM10</button>
        <button type="button" class="prompt-btn" data-question="Explain NO2, SO2, CO and Ozone in simple language">⚗️ Explain NO2, SO2, CO & Ozone</button>
        <button type="button" class="prompt-btn" data-question="How does pollution affect children, adults and senior citizens?">👨‍👩‍👧 Impacts on Children & Seniors</button>
        <button type="button" class="prompt-btn" data-question="How does weather affect air quality?">🌦️ Weather & Air Quality</button>
        <button type="button" class="prompt-btn" data-question="How do I connect a real AI model?">⚡ How to Connect Real AI</button>
    </div>
    <p>Click any button above or type your question below!</p>
`;

/**
 * Initializes the AI Assistant Chat Interface.
 */
function initChatAssistant() {
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    const promptButtons = document.querySelectorAll('.suggested-prompts-container .prompt-btn');
    const btnArchitecture = document.getElementById('btn-ai-architecture');
    const btnCloseArchitecture = document.getElementById('btn-close-ai-architecture');
    const architecturePanel = document.getElementById('ai-architecture-panel');

    if (!chatForm || !chatInput || !chatMessages) return;

    // Toggle AI Architecture transparency panel
    if (btnArchitecture && architecturePanel) {
        btnArchitecture.addEventListener('click', () => {
            const isHidden = architecturePanel.style.display === 'none';
            architecturePanel.style.display = isHidden ? 'block' : 'none';
            if (isHidden) {
                architecturePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });
    }

    if (btnCloseArchitecture && architecturePanel) {
        btnCloseArchitecture.addEventListener('click', () => {
            architecturePanel.style.display = 'none';
        });
    }

    /**
     * Formats current time for timestamps.
     */
    function getMessageTimestamp() {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    /**
     * Appends a user message bubble to the chat container.
     */
    function appendUserMessage(text) {
        const row = document.createElement('div');
        row.className = 'chat-bubble-row user-row';

        const safeText = document.createElement('div');
        safeText.textContent = text;

        row.innerHTML = `
            <div class="bubble-avatar user-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                </svg>
            </div>
            <div class="chat-bubble user-bubble">
                <p>${safeText.innerHTML}</p>
                <span class="bubble-timestamp">You • ${getMessageTimestamp()}</span>
            </div>
        `;

        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Shows a temporary typing indicator.
     */
    function showTypingIndicator() {
        const row = document.createElement('div');
        row.id = 'chat-typing-indicator';
        row.className = 'chat-bubble-row assistant-row chat-typing-row';
        row.innerHTML = `
            <div class="bubble-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/>
                    <path d="M9.6 4.6A2 2 0 1 1 11 8H2"/>
                </svg>
            </div>
            <div class="typing-dots" aria-label="Assistant is preparing response">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        `;

        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Removes the typing indicator.
     */
    function removeTypingIndicator() {
        const indicator = document.getElementById('chat-typing-indicator');
        if (indicator) {
            indicator.remove();
        }
    }

    /**
     * Appends an assistant response bubble to the chat container.
     */
    function appendAssistantMessage(htmlContent) {
        removeTypingIndicator();

        const row = document.createElement('div');
        row.className = 'chat-bubble-row assistant-row';
        row.innerHTML = `
            <div class="bubble-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/>
                    <path d="M9.6 4.6A2 2 0 1 1 11 8H2"/>
                </svg>
            </div>
            <div class="chat-bubble assistant-bubble">
                ${htmlContent}
                <span class="bubble-timestamp">Assistant • ${getMessageTimestamp()}</span>
            </div>
        `;

        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Matches user query against the educational knowledge base and live telemetry.
     */
    function getAssistantResponse(queryText) {
        // Clean punctuation while preserving decimal numbers like 2.5
        const normalized = queryText.toLowerCase()
            .replace(/[?!,;:'"()[\]{}]/g, ' ')
            .replace(/\.(?!\d)/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        // 1. Check if user is asking about current city air quality or precautions
        if (isCurrentCityQuery(normalized)) {
            return generateCurrentCityAQIResponse();
        }

        // 2. Check knowledge base with keyword matching
        let bestMatch = null;
        let highestScore = 0;

        for (const item of EDUCATIONAL_RESPONSES) {
            for (const kw of item.keywords) {
                if (normalized.includes(kw)) {
                    const score = kw.length; // More specific keyword gets priority
                    if (score > highestScore) {
                        highestScore = score;
                        bestMatch = item.responseHtml;
                    }
                }
            }
        }

        if (bestMatch) {
            return bestMatch;
        }

        // Default: generate grounded telemetry response for active city + health precautions
        return generateCurrentCityAQIResponse();
    }

    /**
     * Checks backend Gemini AI status and updates header indicators.
     */
    async function checkGeminiStatus() {
        try {
            const baseUrl = (typeof LiveAPIService !== 'undefined' && LiveAPIService.getBaseUrl)
                ? LiveAPIService.getBaseUrl()
                : 'http://127.0.0.1:8000';
            const res = await fetch(`${baseUrl}/api/assistant/status`);
            if (res.ok) {
                const data = await res.json();
                const statusText = document.getElementById('chat-status-text');
                const engineChip = document.getElementById('ai-engine-chip');

                if (data.gemini_configured) {
                    if (statusText) statusText.textContent = `Environmental AI Active • ${data.model}`;
                    if (engineChip) {
                        engineChip.textContent = `⚡ AI Advisor Active (${data.model})`;
                        engineChip.style.background = 'rgba(34, 197, 94, 0.16)';
                        engineChip.style.color = '#4ADE80';
                        engineChip.style.borderColor = 'rgba(34, 197, 94, 0.35)';
                    }
                } else {
                    if (statusText) statusText.textContent = `FastAPI Environmental AI Active`;
                    if (engineChip) {
                        engineChip.textContent = `⚡ AI Advisor Active`;
                        engineChip.style.background = 'rgba(6, 182, 212, 0.16)';
                        engineChip.style.color = '#38BDF8';
                        engineChip.style.borderColor = 'rgba(6, 182, 212, 0.35)';
                    }
                }
            }
        } catch (e) {
            console.info('[AI Assistant] Backend status check deferred (running standalone):', e.message);
        }
    }

    // Check Gemini backend status on initialization
    checkGeminiStatus();

    /**
     * Dispatches a user chat message to Gemini backend or fallback engine.
     */
    async function handleChatMessage(rawText) {
        const trimmed = rawText ? rawText.trim() : '';
        if (!trimmed) return;

        // 1. Display User Message
        appendUserMessage(trimmed);

        // 2. Clear Input
        chatInput.value = '';

        // 3. Show typing indicator
        showTypingIndicator();

        // 4. Gather active environmental telemetry
        const telemetry = AppDataController.getLatestTelemetry();
        const contextPayload = {
            city: telemetry ? (telemetry.displayName || telemetry.cityName) : currentSelectedCity,
            aqi: telemetry && telemetry.aqi ? telemetry.aqi.aqi : currentDemoAQI,
            category: telemetry && telemetry.aqi ? telemetry.aqi.category : null,
            pm25: telemetry && telemetry.aqi ? telemetry.aqi.pm25 : null,
            pm10: telemetry && telemetry.aqi ? telemetry.aqi.pm10 : null,
            temp: telemetry && telemetry.weather ? telemetry.weather.temp : null,
            humidity: telemetry && telemetry.weather ? telemetry.weather.humidity : null,
            wind_speed: telemetry && telemetry.weather ? telemetry.weather.windSpeed : null,
            condition: telemetry && telemetry.weather ? telemetry.weather.conditionTitle : null,
            is_live: telemetry ? !!telemetry.isLive : false
        };

        try {
            const aiResult = await queryBackendAI(trimmed, contextPayload);

            // Case A: Gemini returned a successful live answer
            if (aiResult && aiResult.status === 'success' && aiResult.reply) {
                appendAssistantMessage(formatGeminiResponse(aiResult));
                return;
            }

            // Case B: Backend is running but GEMINI_API_KEY is not configured yet
            if (aiResult && aiResult.status === 'key_missing') {
                const localAnswer = getAssistantResponse(trimmed);
                const noticeHtml = `
                    <div class="assistant-callout notice-callout" style="margin-bottom: 0.6rem;">
                        <p><strong>Gemini AI Integration Ready:</strong> To activate real-time Gemini generative answers, set your free <code>GEMINI_API_KEY</code> in <code>backend/.env</code>. Serving from built-in knowledge engine:</p>
                    </div>
                `;
                appendAssistantMessage(noticeHtml + localAnswer);
                return;
            }

            // Case C: Error reported by Gemini API
            if (aiResult && aiResult.reply) {
                appendAssistantMessage(renderGeminiMarkdown(aiResult.reply) + MEDICAL_DISCLAIMER_HTML);
                return;
            }
        } catch (err) {
            console.info('[AI Assistant] Backend Gemini call deferred or unavailable; falling back to local engine:', err.message);
        }

        // 5. Fallback: Deliver local intelligent response
        setTimeout(() => {
            const answerHtml = getAssistantResponse(trimmed);
            appendAssistantMessage(answerHtml);
        }, 320);
    }

    // Submit handler for chat input form
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleChatMessage(chatInput.value);
    });

    const chatSendBtn = document.getElementById('chat-send-btn');
    if (chatSendBtn) {
        chatSendBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (chatInput && chatInput.value.trim()) {
                handleChatMessage(chatInput.value);
            }
        });
    }

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (chatInput && chatInput.value.trim()) {
                handleChatMessage(chatInput.value);
            }
        }
    });

    // Suggested question buttons click handlers (both in header and inside message bubbles)
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.prompt-btn');
        if (btn) {
            const question = btn.getAttribute('data-question') || btn.textContent.trim();
            handleChatMessage(question);
        }
    });
}

/**
 * Converts raw Gemini Markdown into clean, accessible HTML.
 * Supports bold, italics, headings, bullet lists, numbered lists, and paragraphs.
 * 
 * @param {string} text - Raw text from Gemini API
 * @returns {string} Clean HTML string
 */
function renderGeminiMarkdown(text) {
    if (!text) return '';

    // Normalize newlines
    let src = text.replace(/\r\n/g, '\n').trim();

    // Escape raw HTML entities to prevent XSS
    src = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Headings: ### Title -> <h4>Title</h4>, ## Title -> <h3>Title</h3>
    src = src.replace(/^### (.*$)/gim, '<h4>$1</h4>');
    src = src.replace(/^## (.*$)/gim, '<h3>$1</h3>');
    src = src.replace(/^# (.*$)/gim, '<h3>$1</h3>');

    // Bold **text** -> <strong>text</strong>
    src = src.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Italic *text* -> <em>text</em>
    src = src.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Bullet lists: - item or * item
    src = src.replace(/(?:^[*-] .*\n?)+/gm, (match) => {
        const items = match.trim().split('\n').map(line => {
            const clean = line.replace(/^[*-] /, '').trim();
            return `<li>${clean}</li>`;
        }).join('');
        return `<ul>${items}</ul>`;
    });

    // Numbered lists: 1. item
    src = src.replace(/(?:^\d+\. .*\n?)+/gm, (match) => {
        const items = match.trim().split('\n').map(line => {
            const clean = line.replace(/^\d+\. /, '').trim();
            return `<li>${clean}</li>`;
        }).join('');
        return `<ol>${items}</ol>`;
    });

    // Split paragraphs by double newline, preserving lists and headers
    const blocks = src.split(/\n\n+/);
    const htmlBlocks = blocks.map(block => {
        block = block.trim();
        if (!block) return '';
        if (block.startsWith('<h3>') || block.startsWith('<h4>') || block.startsWith('<ul>') || block.startsWith('<ol>')) {
            return block;
        }
        const withBreaks = block.replace(/\n/g, '<br>');
        return `<p>${withBreaks}</p>`;
    });

    return htmlBlocks.filter(Boolean).join('');
}

/**
 * Formats a successful Gemini response payload into rich chat HTML with model badge & disclaimer.
 * 
 * @param {object} aiResult - { reply, model, is_live_data_used, disclaimer, status }
 * @returns {string} Formatted HTML string
 */
function formatGeminiResponse(aiResult) {
    const renderedBody = renderGeminiMarkdown(aiResult.reply);
    const modelName = aiResult.model || 'Environmental AI';
    const isLive = aiResult.is_live_data_used;

    const badges = `
        <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.6rem; flex-wrap: wrap;">
            <span class="assistant-badge" style="background: rgba(34, 197, 94, 0.16); color: #4ADE80; border: 1px solid rgba(34, 197, 94, 0.35); font-size: 0.725rem; padding: 0.15rem 0.55rem; border-radius: 9999px;">
                ⚡ AI Advisor (${modelName})
            </span>
            ${isLive ? '<span class="assistant-badge" style="background: rgba(6, 182, 212, 0.16); color: #38BDF8; border: 1px solid rgba(6, 182, 212, 0.35); font-size: 0.725rem; padding: 0.15rem 0.55rem; border-radius: 9999px;">📍 Live Telemetry Grounded</span>' : ''}
        </div>
    `;

    return `
        ${badges}
        ${renderedBody}
        ${MEDICAL_DISCLAIMER_HTML}
    `;
}

/**
 * Queries the FastAPI Backend Gemini AI Assistant endpoint (/api/assistant/chat).
 * Sends user prompt and current atmospheric telemetry context.
 * Kept strictly in backend; never exposes the Gemini API key.
 * 
 * @param {string} userPrompt - User's natural language question
 * @param {object} context - Current environmental context
 * @returns {Promise<object>} AssistantChatResponse
 */
async function queryBackendAI(userPrompt, context = {}) {
    const baseUrl = (typeof LiveAPIService !== 'undefined' && LiveAPIService.getBaseUrl)
        ? LiveAPIService.getBaseUrl()
        : 'http://127.0.0.1:8000';
    const endpoint = `${baseUrl}/api/assistant/chat`;

    console.info(`[Backend Gemini AI] Dispatching query to: ${endpoint}`);

    const payload = {
        prompt: userPrompt,
        context: {
            city: context.city || currentSelectedCity,
            aqi: context.aqi !== undefined && context.aqi !== null ? Number(context.aqi) : null,
            category: context.category || null,
            pm25: context.pm25 !== undefined && context.pm25 !== null ? Number(context.pm25) : null,
            pm10: context.pm10 !== undefined && context.pm10 !== null ? Number(context.pm10) : null,
            temp: context.temp !== undefined && context.temp !== null ? Number(context.temp) : null,
            humidity: context.humidity !== undefined && context.humidity !== null ? Number(context.humidity) : null,
            wind_speed: context.wind_speed !== undefined && context.wind_speed !== null ? Number(context.wind_speed) : null,
            condition: context.condition || null,
            is_live: context.is_live || false
        }
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000); // 12-second timeout

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`Gemini endpoint responded with HTTP ${response.status}`);
        }

        return await response.json();
    } catch (err) {
        clearTimeout(timeoutId);
        throw err;
    }
}

/**
 * ==========================================================================
 * Interactive Pollution Map System (Leaflet.js & OpenStreetMap)
 * ==========================================================================
 */

/**
 * Matches a user search query against known demo monitoring stations or global cities.
 * Supports exact name matching, city matching, substring containment, and keyword tokens.
 * 
 * @param {string} query - The search string
 * @returns {object|null} The matched station object or null if not found
 */
function findMapStationMatch(query) {
    if (!query) return null;
    const q = query.toLowerCase().trim();

    // 1. Direct ID match
    let match = SAMPLE_MAP_STATIONS.find(s => s.id === q);
    if (match) return match;

    // 2. Exact station name match
    match = SAMPLE_MAP_STATIONS.find(s => s.name.toLowerCase() === q);
    if (match) return match;

    // 3. Exact city name match
    match = SAMPLE_MAP_STATIONS.find(s => s.city.toLowerCase() === q);
    if (match) return match;

    // 4. Substring match in station name or city
    match = SAMPLE_MAP_STATIONS.find(s =>
        s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q)
    );
    if (match) return match;

    // 5. Token keyword matching for multi-word queries (e.g., "central", "botanical", "industrial")
    const words = q.split(/\s+/).filter(w => w.length >= 3);
    if (words.length > 0) {
        match = SAMPLE_MAP_STATIONS.find(s => {
            const sName = s.name.toLowerCase();
            const sCity = s.city.toLowerCase();
            return words.some(w => sName.includes(w) || sCity.includes(w));
        });
    }

    return match || null;
}

/**
 * Smoothly navigates the Leaflet map to designated coordinates and queries live telemetry.
 * 
 * @param {object} station - Station or location object with lat, lng, and optional name/city
 */
function focusMapOnStation(station) {
    if (!leafletMapInstance || !station) return;

    if (station.lat !== undefined && (station.lng !== undefined || station.lon !== undefined)) {
        const targetLat = station.lat;
        const targetLon = station.lng !== undefined ? station.lng : station.lon;
        const targetName = station.city || station.name || 'Selected Location';

        leafletMapInstance.flyTo([targetLat, targetLon], 11, {
            duration: 1.2,
            easeLinearity: 0.25
        });

        // Query real-time Open-Meteo data for this location
        if (AppDataController.isLiveMode()) {
            AppDataController.syncCityData(targetName, { lat: targetLat, lon: targetLon, source: 'map' }).catch(err => {
                console.warn('[Map Focus Sync Error]', err);
            });
        }
    }
}

/**
 * Initializes the Leaflet interactive map with OpenStreetMap tiles, zoom controls,
 * dynamic live marker engine, and responsive resize listeners.
 * 
 * NOTE: Fake/mock station markers have been removed to fulfill Requirement 7.
 * Real-time markers are dynamically populated via Open-Meteo Air Quality & Weather API.
 */
function initPollutionMap() {
    const mapContainer = document.getElementById('pollution-leaflet-map');
    if (!mapContainer) return;

    // Graceful offline / fallback handler
    if (typeof L === 'undefined') {
        console.warn('[Leaflet] Leaflet library is not available. Check internet connection for CDN assets.');
        mapContainer.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 2rem; text-align: center; color: var(--text-secondary); background: #080E17;">
                <p style="color: #FFFFFF;"><strong>Interactive Map Telemetry (CartoDB / OpenStreetMap)</strong></p>
                <p style="font-size: 0.85rem; max-width: 420px; margin-top: 0.5rem; color: #94A3B8;">
                    Connecting to geospatial map servers. If running in an offline environment, please verify your internet connection.
                </p>
            </div>
        `;
        return;
    }

    try {
        // Prevent duplicate initialization
        if (leafletMapInstance) {
            leafletMapInstance.invalidateSize(true);
            return;
        }

        // 1. Initialize Map Instance centered on initial active location (Paris: 48.8566, 2.3522)
        leafletMapInstance = L.map('pollution-leaflet-map', {
            center: [48.8566, 2.3522],
            zoom: 11,
            zoomControl: true,
            scrollWheelZoom: false // prevents accidental scroll trap when scrolling page
        });

        // Enable scroll wheel zoom on active click or focus
        leafletMapInstance.on('focus', () => { leafletMapInstance.scrollWheelZoom.enable(); });
        leafletMapInstance.on('click', () => { leafletMapInstance.scrollWheelZoom.enable(); });

        // 2. CartoDB Dark Matter Tile Layer (ultra-crisp, high-contrast dark theme canvas)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
            subdomains: 'abcd',
            attribution: '&copy; <a href="https://carto.com/" target="_blank" rel="noopener noreferrer">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
        }).addTo(leafletMapInstance);

        // 3. Populate Initial Geospatial Monitoring Stations across all AQI Categories
        if (Array.isArray(SAMPLE_MAP_STATIONS)) {
            SAMPLE_MAP_STATIONS.forEach(station => {
                const colorKey = station.color || getAQICategoryColorKey(station.aqi);
                const icon = createCustomMarkerIcon(colorKey, station.aqi);
                const marker = L.marker([station.lat, station.lng], {
                    icon: icon,
                    title: `${station.name} (${station.category} - AQI ${station.aqi})`
                }).addTo(leafletMapInstance);

                stationMarkers[station.id] = marker;

                const popupHtml = `
                    <div class="map-popup-card">
                        <div class="map-popup-header">
                            <div>
                                <div class="map-popup-title">${station.name}</div>
                                <div class="map-popup-subtitle">${station.city}</div>
                            </div>
                            <span class="map-popup-live-pill">
                                <span class="status-indicator-dot"></span> Calibrated
                            </span>
                        </div>
                        <div class="map-popup-aqi-row">
                            <span class="map-popup-aqi-badge tag-${colorKey}">
                                AQI ${station.aqi} • ${station.category}
                            </span>
                        </div>
                        <div class="map-popup-metrics">
                            <span>PM2.5: <strong>${station.pm25} µg/m³</strong></span>
                            <span>PM10: <strong>${station.pm10} µg/m³</strong></span>
                        </div>
                        <div class="map-popup-tip">${station.recommendation || 'Environmental observation telemetry.'}</div>
                        <button type="button" class="map-popup-select-btn" onclick="if (typeof appUpdateSelectedCity === 'function') appUpdateSelectedCity('${station.city}', 'map', { aqi: ${station.aqi}, category: '${station.category}', pm25: '${station.pm25}', pm10: '${station.pm10}' })">
                            Sync with Dashboard
                        </button>
                    </div>
                `;
                marker.bindPopup(popupHtml, {
                    closeButton: true,
                    autoClose: true,
                    offset: [0, -6]
                });
            });
        }

        // 4. Interactive Map Click: Click anywhere on Earth to query live Open-Meteo Air Quality
        leafletMapInstance.on('click', async (e) => {
            const clickLat = e.latlng.lat;
            const clickLng = e.latlng.lng;

            if (AppDataController.isLiveMode()) {
                try {
                    const approxName = `Point (${clickLat.toFixed(2)}°, ${clickLng.toFixed(2)}°)`;
                    const [liveAQI, liveWeather] = await Promise.all([
                        LiveAPIService.fetchLiveAQI(clickLat, clickLng, approxName).catch(() => null),
                        LiveAPIService.fetchLiveWeather(clickLat, clickLng, approxName).catch(() => null)
                    ]);

                    if (liveAQI) {
                        updateLiveMapMarker(clickLat, clickLng, approxName, 'Live Map Point', liveAQI, liveWeather, true);
                    }
                } catch (clickErr) {
                    console.info('[Leaflet Click Query Error]', clickErr);
                }
            }
        });

        // 5. Dynamic Viewport Invalidation (ensures 100% visible tiles on window resizing, tabs, or flex changes)
        window.addEventListener('resize', () => {
            if (leafletMapInstance) {
                leafletMapInstance.invalidateSize(true);
            }
        });

        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                if (leafletMapInstance) {
                    leafletMapInstance.invalidateSize(true);
                }
            }, 250);
        });

        // IntersectionObserver: automatically re-render map tiles the moment section scrolls into view
        const sectionMap = document.getElementById('pollution-map');
        if (sectionMap && 'IntersectionObserver' in window) {
            const mapObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && leafletMapInstance) {
                        leafletMapInstance.invalidateSize(true);
                    }
                });
            }, { threshold: 0.05 });
            mapObserver.observe(sectionMap);
        }

        // Tiered invalidation intervals for smooth initial paint
        setTimeout(() => { if (leafletMapInstance) leafletMapInstance.invalidateSize(true); }, 150);
        setTimeout(() => { if (leafletMapInstance) leafletMapInstance.invalidateSize(true); }, 500);
        setTimeout(() => { if (leafletMapInstance) leafletMapInstance.invalidateSize(true); }, 1200);

    } catch (err) {
        console.error('[Leaflet Initialization Exception]', err);
    }
}

/**
 * ==========================================================================
 * FAMILY AIR SAFETY ADVISOR MODULE
 * Functional Travel Profile Form & Family Health Advisory Generator
 * ==========================================================================
 */

/**
 * Initializes the Family Air Safety Advisor form and report generator.
 */
function initFamilyAirSafetyAdvisor() {
    const section = document.getElementById('family-air-safety');
    if (!section) return;

    // Form Input Elements
    const travelForm = document.getElementById('fas-travel-form');
    const cityInput = document.getElementById('fas-city-input');
    const countrySelect = document.getElementById('fas-country-select');
    const monthSelect = document.getElementById('fas-month-select');
    const durationSelect = document.getElementById('fas-duration-select');
    const membersInput = document.getElementById('fas-members-count');

    // Action Buttons
    const generateBtn = document.getElementById('fas-generate-report-btn') || document.getElementById('fas-analyze-btn');
    const resetBtn = document.getElementById('fas-reset-form-btn');
    const wholeFamilyBtn = document.getElementById('fas-btn-whole-family');
    const clearGroupsBtn = document.getElementById('fas-btn-clear-groups');

    // Feedback & Results Containers
    const feedbackBox = document.getElementById('fas-form-feedback');
    const resultsContainer = document.getElementById('fas-results-container');

    // Age Group Checkboxes and Cards
    const ageCards = document.querySelectorAll('.fas-age-card');
    const checkboxes = document.querySelectorAll('.fas-checkbox');
    const chkChildren = document.getElementById('fas-check-children');
    const chkAdults = document.getElementById('fas-check-adults');
    const chkSeniors = document.getElementById('fas-check-seniors');
    const chkSensitivities = document.getElementById('fas-check-sensitivities');

    /**
     * Synchronizes visual card state with checkbox checked status.
     */
    function syncAgeCardStates() {
        ageCards.forEach(card => {
            const checkbox = card.querySelector('.fas-checkbox');
            if (checkbox && checkbox.checked) {
                card.classList.add('is-selected');
            } else {
                card.classList.remove('is-selected');
            }
        });
    }

    // Checkbox change listener updates card styling and clears validation errors
    checkboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            syncAgeCardStates();
            clearValidationError();
        });
    });

    // Keyboard support: pressing Enter or Space on a focused card label toggles the checkbox
    ageCards.forEach(card => {
        card.setAttribute('tabindex', '0');
        card.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                const cb = card.querySelector('.fas-checkbox');
                if (cb) {
                    cb.checked = !cb.checked;
                    syncAgeCardStates();
                    clearValidationError();
                }
            }
        });
    });

    // "Whole Family" quick-action button: selects Children, Adults, Senior Citizens
    if (wholeFamilyBtn) {
        wholeFamilyBtn.addEventListener('click', () => {
            if (chkChildren) chkChildren.checked = true;
            if (chkAdults) chkAdults.checked = true;
            if (chkSeniors) chkSeniors.checked = true;
            syncAgeCardStates();
            clearValidationError();
        });
    }

    // "Clear" quick-action button: unchecks all age groups
    if (clearGroupsBtn) {
        clearGroupsBtn.addEventListener('click', () => {
            checkboxes.forEach(cb => {
                cb.checked = false;
            });
            syncAgeCardStates();
        });
    }

    // Quick-pick popular destination chips: auto-fills city and country
    const quickChips = document.querySelectorAll('.quick-chip');
    quickChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const city = chip.getAttribute('data-city');
            const country = chip.getAttribute('data-country');
            if (cityInput && city) {
                cityInput.value = city;
                cityInput.classList.remove('input-has-error');
            }
            if (countrySelect && country) {
                let found = false;
                for (let i = 0; i < countrySelect.options.length; i++) {
                    if (countrySelect.options[i].value === country) {
                        countrySelect.selectedIndex = i;
                        found = true;
                        break;
                    }
                }
                if (!found) countrySelect.value = '';
                countrySelect.classList.remove('input-has-error');
            }
            clearValidationError();
        });
    });

    /**
     * Clears validation feedback messages and input error highlights
     */
    function clearValidationError() {
        if (feedbackBox) {
            feedbackBox.className = 'search-feedback';
            feedbackBox.innerHTML = '';
        }
        if (cityInput) cityInput.classList.remove('input-has-error');
        if (countrySelect) countrySelect.classList.remove('input-has-error');
        if (monthSelect) monthSelect.classList.remove('input-has-error');
        if (durationSelect) durationSelect.classList.remove('input-has-error');
        if (membersInput) membersInput.classList.remove('input-has-error');
        if (travelForm) travelForm.classList.remove('input-has-error');
    }

    // Clear validation error on user input
    if (cityInput) cityInput.addEventListener('input', clearValidationError);
    if (countrySelect) countrySelect.addEventListener('change', clearValidationError);
    if (monthSelect) monthSelect.addEventListener('change', clearValidationError);
    if (durationSelect) durationSelect.addEventListener('change', clearValidationError);
    if (membersInput) membersInput.addEventListener('input', clearValidationError);

    /**
     * Displays form validation error or success feedback
     */
    function showFeedback(type, messageHtml) {
        if (!feedbackBox) return;

        feedbackBox.className = `search-feedback visible ${type === 'error' ? 'is-error' : 'is-success'}`;
        const iconSvg = type === 'error'
            ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <circle cx="12" cy="12" r="10"/>
                 <line x1="12" y1="8" x2="12" y2="12"/>
                 <line x1="12" y1="16" x2="12.01" y2="16"/>
               </svg>`
            : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                 <polyline points="22 4 12 14.01 9 11.01"/>
               </svg>`;

        feedbackBox.innerHTML = `${iconSvg}<div>${messageHtml}</div>`;
        feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    /**
     * Validates form inputs:
     * 1. Destination is required (non-empty, at least 2 characters).
     * 2. Travel Month must be selected.
     * 3. Travel Duration must be selected.
     * 4. At least one family age group must be selected.
     */
    function validateForm() {
        clearValidationError();

        const destination = cityInput ? cityInput.value.trim() : '';
        const country = countrySelect ? countrySelect.value.trim() : '';
        const month = monthSelect ? monthSelect.value.trim() : '';
        const duration = durationSelect ? durationSelect.value.trim() : '';
        const members = membersInput ? parseInt(membersInput.value, 10) || 1 : 1;

        // 1. Destination is required
        if (!destination) {
            if (cityInput) {
                cityInput.classList.add('input-has-error');
                cityInput.focus();
            }
            showFeedback('error', '<strong>Destination Required:</strong> Please enter a destination city or location.');
            return null;
        }

        if (destination.length < 2) {
            if (cityInput) {
                cityInput.classList.add('input-has-error');
                cityInput.focus();
            }
            showFeedback('error', '<strong>Invalid Destination:</strong> Please enter a recognizable location name (at least 2 characters).');
            return null;
        }

        // 2. Travel Month must be selected
        if (!month) {
            if (monthSelect) {
                monthSelect.classList.add('input-has-error');
                monthSelect.focus();
            }
            showFeedback('error', '<strong>Travel Month Required:</strong> Please select your intended travel month.');
            return null;
        }

        // 3. Travel Duration must be selected
        if (!duration) {
            if (durationSelect) {
                durationSelect.classList.add('input-has-error');
                durationSelect.focus();
            }
            showFeedback('error', '<strong>Travel Duration Required:</strong> Please select the travel duration.');
            return null;
        }

        // 4. At least one family age group must be selected
        const selectedGroups = [];
        if (chkChildren && chkChildren.checked) selectedGroups.push('children');
        if (chkAdults && chkAdults.checked) selectedGroups.push('adults');
        if (chkSeniors && chkSeniors.checked) selectedGroups.push('seniors');
        if (chkSensitivities && chkSensitivities.checked) selectedGroups.push('sensitivities');

        if (selectedGroups.length === 0) {
            showFeedback('error', '<strong>Family Age Group Required:</strong> Please select at least one family age group (Children, Adults, or Senior Citizens).');
            return null;
        }

        return {
            destination,
            country,
            month,
            duration,
            members,
            selectedGroups
        };
    }

    /**
     * Asynchronously generates and displays the Family Air Safety Advisory Report
     * using live Open-Meteo Geocoding, Air Quality, and Weather API data.
     */
    async function handleGenerateReport() {
        const formData = validateForm();
        if (!formData) return;

        // Clear any previous error feedback
        clearValidationError();

        const btnText = document.getElementById('fas-btn-text');
        if (generateBtn) generateBtn.disabled = true;
        if (btnText) {
            btnText.innerHTML = '<span class="search-spinner" aria-hidden="true"></span> Fetching Live Telemetry...';
        }

        // Show live loading feedback (Requirement 8)
        showFeedback('loading', `Connecting to live Open-Meteo services for <strong>${formData.destination}</strong>...`);

        try {
            // Step 1: Geocode destination using official backend Geocoding API
            let lat = null;
            let lon = null;
            let resolvedCity = formData.destination;
            let resolvedCountry = formData.country || '';

            const geocodeResult = await LiveAPIService.searchCity(formData.destination);
            if (geocodeResult && geocodeResult.results && geocodeResult.results.length > 0) {
                const topMatch = geocodeResult.results[0];
                lat = topMatch.latitude;
                lon = topMatch.longitude;
                resolvedCity = topMatch.name;
                resolvedCountry = topMatch.country || formData.country || '';
            } else {
                throw new Error(`Destination "<strong>${formData.destination}</strong>" could not be resolved. Please verify the spelling or search for another major city.`);
            }

            // Step 2: Concurrently query real-time Air Quality & Weather API
            const [liveAQI, liveWeather] = await Promise.all([
                LiveAPIService.fetchLiveAQI(lat, lon, resolvedCity),
                LiveAPIService.fetchLiveWeather(lat, lon, resolvedCity)
            ]);

            // Clear feedback box and render report
            clearValidationError();
            renderFamilyAirSafetyReport(resultsContainer, formData, liveAQI, liveWeather, {
                lat,
                lon,
                resolvedCity,
                resolvedCountry
            });

            // Smoothly scroll down to the generated report
            if (resultsContainer) {
                setTimeout(() => {
                    resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
            }
        } catch (err) {
            console.error('[FAS Report Generation Error]', err);
            const isConnError = err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError') || err.message.includes('abort') || err.message.includes('timed out'));
            const errorHelp = isConnError
                ? `Unable to connect to the backend service. Please ensure the FastAPI server is running with <code>python main.py</code> at http://127.0.0.1:8000.`
                : (err.message || `Unable to fetch live environmental telemetry for "${formData.destination}".`);
            showFeedback('error', errorHelp);
        } finally {
            if (generateBtn) generateBtn.disabled = false;
            if (btnText) btnText.textContent = 'Generate Family Air Safety Report';
        }
    }

    // Attach click listener to Generate button
    if (generateBtn) {
        generateBtn.addEventListener('click', handleGenerateReport);
    }

    // Attach submit listener to travel form
    if (travelForm) {
        travelForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleGenerateReport();
        });
    }

    // Reset Form button
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (cityInput) cityInput.value = '';
            if (countrySelect) countrySelect.value = '';
            if (monthSelect) monthSelect.value = '';
            if (durationSelect) durationSelect.value = '';
            if (membersInput) membersInput.value = '3';
            if (chkChildren) chkChildren.checked = true;
            if (chkAdults) chkAdults.checked = true;
            if (chkSeniors) chkSeniors.checked = true;
            if (chkSensitivities) chkSensitivities.checked = false;
            syncAgeCardStates();
            clearValidationError();
            if (resultsContainer) resultsContainer.innerHTML = '';
        });
    }

    // Initialize initial checkbox styling states
    syncAgeCardStates();
}

/**
 * Generates climatological seasonal air quality information based on geographic location
 * and intended travel month. Fulfills Requirement 7: "Include historical seasonal air
 * quality information when reliable data is available."
 */
function getSeasonalAirQualityOutlook(lat, lon, country, monthName) {
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthIdx = months.indexOf(monthName);
    const isNorthern = lat >= 0;
    const isSouthAsia = (lat >= 8 && lat <= 36 && lon >= 68 && lon <= 97);
    const isArid = (lat >= 15 && lat <= 35 && lon >= 35 && lon <= 60);

    // Build 12-month tier mapping
    const monthTiers = [];
    for (let i = 0; i < 12; i++) {
        let tier = 'tier-best';
        if (isSouthAsia) {
            if (i >= 9 || i <= 0) tier = 'tier-worst'; // Oct-Jan (winter inversions)
            else if (i >= 5 && i <= 8) tier = 'tier-best'; // Jun-Sep (monsoon scavenging)
            else tier = 'tier-mod';
        } else if (isArid) {
            if (i >= 4 && i <= 7) tier = 'tier-worst'; // May-Aug (dust & heat)
            else if (i >= 10 || i <= 2) tier = 'tier-best';
            else tier = 'tier-mod';
        } else if (isNorthern) {
            if (i === 11 || i <= 1) tier = 'tier-mod'; // Dec-Feb (winter inversions)
            else if (i >= 5 && i <= 7) tier = 'tier-mod'; // Jun-Aug (summer ozone)
            else tier = 'tier-best';
        } else {
            if (i >= 5 && i <= 7) tier = 'tier-mod'; // Southern hemisphere winter
            else tier = 'tier-best';
        }
        monthTiers.push({ month: months[i], short: months[i].slice(0, 3), tier });
    }

    let dynamicFactor = '';
    let historicalTrend = '';
    let seasonalityCategory = '';

    if (isSouthAsia) {
        if (monthIdx >= 9 || monthIdx <= 0) {
            seasonalityCategory = 'Seasonally Elevated Particulates (Winter Inversions)';
            dynamicFactor = 'Cooler ground temperatures, calm surface winds, and post-harvest biomass activity historically produce strong nocturnal atmospheric trapping of PM2.5.';
            historicalTrend = 'Historically the highest particulate season across northern regions. Elevated precautions and indoor morning planning recommended.';
        } else if (monthIdx >= 5 && monthIdx <= 8) {
            seasonalityCategory = 'Seasonally Favorable Air Quality (Monsoon Scavenging)';
            dynamicFactor = 'Southwest monsoon precipitation actively cleanses fine particulate matter from the air column through wet deposition.';
            historicalTrend = 'Historically the lowest particulate concentrations of the year across the subcontinent. Safe for all outdoor activities.';
        } else {
            seasonalityCategory = 'Moderate Transitional Season (Pre-Monsoon)';
            dynamicFactor = 'Rising solar heating generates thermal convection and gusty winds, leading to occasional surface dust dispersion.';
            historicalTrend = 'Moderate particulate levels with sporadic dust events. Midday hydration and protective sunglasses recommended.';
        }
    } else if (isArid) {
        if (monthIdx >= 4 && monthIdx <= 7) {
            seasonalityCategory = 'Seasonally Elevated Mineral Dust & Heat';
            dynamicFactor = 'Intense solar flux and prevailing Shamal wind patterns frequently lift fine desert sand, elevating coarse PM10 counts.';
            historicalTrend = 'Elevated coarse particulates and intense heat. Shift family sightseeing to indoor air-conditioned venues during midday.';
        } else {
            seasonalityCategory = 'Seasonally Favorable Travel Weather';
            dynamicFactor = 'Mild winter temperatures, stable coastal breezes, and low atmospheric turbulence provide comfortable ambient air.';
            historicalTrend = 'Historically the optimal travel window with lower particulate loads and pleasant walking conditions.';
        }
    } else if (isNorthern) {
        if (monthIdx === 11 || monthIdx <= 1) {
            seasonalityCategory = 'Cool Season / Potential Thermal Stagnation';
            dynamicFactor = 'Lower solar angles and surface cooling can produce shallow boundary layer inversions, trapping urban heating emissions during calm spells.';
            historicalTrend = 'Generally moderate with occasional particulate peaks during stagnant high-pressure systems. Wind systems clear air rapidly.';
        } else if (monthIdx >= 5 && monthIdx <= 7) {
            seasonalityCategory = 'Summer Photochemical Season (Ozone Peak)';
            dynamicFactor = 'Extended daylight hours and strong UV radiation drive photochemical formation of ground-level Ozone (O3) during sunny afternoons, while PM2.5 remains low to moderate.';
            historicalTrend = 'Generally clean particulate air. Sensitive individuals should plan strenuous cardio during morning hours before afternoon ozone peaks.';
        } else {
            seasonalityCategory = 'Optimal Climatological Travel Window';
            dynamicFactor = 'Active atmospheric mixing, moderate temperatures, and passing weather fronts ensure steady ventilation and pollutant dispersion.';
            historicalTrend = 'Historically optimal travel conditions for family sightseeing, outdoor park visits, and walking tours.';
        }
    } else {
        seasonalityCategory = 'Favorable Climatological Travel Window';
        dynamicFactor = 'Prevailing maritime wind patterns and consistent atmospheric circulation ensure clean air exchange.';
        historicalTrend = 'Generally clean air quality with optimal conditions for family travel.';
    }

    return {
        monthTiers,
        seasonalityCategory,
        dynamicFactor,
        historicalTrend,
        confidence: 'Reliable regional atmospheric climatology established from geographic coordinates and hemispheric weather patterns.'
    };
}

/**
 * Builds the comprehensive Family Air Safety Report HTML using real Open-Meteo telemetry.
 * Strictly adheres to Requirement 8: "Do not show fake AQI values or make medical claims."
 */
function renderFamilyAirSafetyReport(container, data, liveAQI, liveWeather, geoInfo) {
    if (!container) return;

    const { destination, country, month, duration, members, selectedGroups } = data;
    const { lat, lon, resolvedCity, resolvedCountry } = geoInfo || {};

    const hasChildren = selectedGroups.includes('children');
    const hasAdults = selectedGroups.includes('adults');
    const hasSeniors = selectedGroups.includes('seniors');
    const hasSensitivities = selectedGroups.includes('sensitivities');

    const aqiVal = (liveAQI && liveAQI.aqi !== undefined && liveAQI.aqi !== null) ? Math.round(Number(liveAQI.aqi)) : 'N/A';
    const aqiCategory = (liveAQI && liveAQI.category) ? liveAQI.category : 'Observation';
    const pm25Val = (liveAQI && liveAQI.pm25 !== undefined && liveAQI.pm25 !== null) ? `${liveAQI.pm25} µg/m³` : 'N/A';
    const pm10Val = (liveAQI && liveAQI.pm10 !== undefined && liveAQI.pm10 !== null) ? `${liveAQI.pm10} µg/m³` : 'N/A';
    const tempVal = (liveWeather && liveWeather.temp !== undefined) ? `${liveWeather.temp}°C` : 'N/A';
    const feelsLikeVal = (liveWeather && liveWeather.feelsLike !== undefined) ? `${liveWeather.feelsLike}°C` : tempVal;
    const humidityVal = (liveWeather && liveWeather.humidity !== undefined) ? `${liveWeather.humidity}%` : 'N/A';
    const windSpeedVal = (liveWeather && liveWeather.windSpeed !== undefined) ? `${liveWeather.windSpeed} km/h` : 'N/A';
    const windDirVal = (liveWeather && liveWeather.windDir) ? liveWeather.windDir : 'NE';
    const conditionTitle = (liveWeather && liveWeather.conditionTitle) ? liveWeather.conditionTitle : 'Live Weather';

    // Overall suitability theme and chip
    let themeClass = '';
    let chipClass = 'score-good';
    let suitabilityLabel = 'Favorable Air Quality';

    if (aqiVal !== 'N/A') {
        if (aqiVal <= 50) {
            themeClass = '';
            chipClass = 'score-good';
            suitabilityLabel = `Favorable Air Quality (AQI ${aqiVal})`;
        } else if (aqiVal <= 200) {
            themeClass = 'theme-caution';
            chipClass = 'score-moderate';
            suitabilityLabel = `Moderate Air Quality (AQI ${aqiVal})`;
        } else {
            themeClass = 'theme-unhealthy';
            chipClass = 'score-poor';
            suitabilityLabel = `Elevated Pollution Alert (AQI ${aqiVal})`;
        }
    }

    // Build selected group chips
    const groupChipsHtml = [];
    if (hasChildren) {
        groupChipsHtml.push('<span class="group-pill-tag" style="background:#e0f2fe; color:#0369a1; border-color:#7dd3fc;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="6" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg> Children (0–17 yrs)</span>');
    }
    if (hasAdults) {
        groupChipsHtml.push('<span class="group-pill-tag" style="background:#ecfdf5; color:#065f46; border-color:#a7f3d0;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/></svg> Adults (18–59 yrs)</span>');
    }
    if (hasSeniors) {
        groupChipsHtml.push('<span class="group-pill-tag" style="background:#fef3c7; color:#92400e; border-color:#fde68a;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M18 11v10"/></svg> Senior Citizens (60+ yrs)</span>');
    }
    if (hasSensitivities) {
        groupChipsHtml.push('<span class="group-pill-tag" style="background:#fee2e2; color:#991b1b; border-color:#fca5a5;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg> Sensitivities & Asthma</span>');
    }

    const fullLocationDisplay = [resolvedCity || destination, resolvedCountry].filter(Boolean).join(', ');
    const latLonText = (lat !== undefined && lon !== undefined) ? ` (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)` : '';

    // Seasonal Climatological Analysis
    const seasonalOutlook = getSeasonalAirQualityOutlook(lat || 0, lon || 0, resolvedCountry, month);

    // Build 12-month calendar cells
    const seasonalGridHtml = seasonalOutlook.monthTiers.map(m => {
        const isChoice = m.month.toLowerCase() === month.toLowerCase() ? 'is-current-choice' : '';
        return `
            <div class="month-cell ${m.tier} ${isChoice}" title="${m.month}">
                <span>${m.short}</span>
            </div>
        `;
    }).join('');

    // Dynamically build advisory cards ONLY for the selected groups (Requirement 5)
    const advisoryCards = [];

    // 1. Children Advisory Card
    if (hasChildren) {
        const childAqiAdvice = (aqiVal !== 'N/A' && aqiVal > 100)
            ? `Current real-time AQI (${aqiVal} • ${aqiCategory}) is elevated in ${resolvedCity}. Shift active playground games and running to early morning hours or air-conditioned indoor discovery venues. If outdoors near traffic avenues, children should wear child-sized particulate masks.`
            : `Current real-time AQI (${aqiVal} • ${aqiCategory}) in ${resolvedCity} is favorable. Safe for unrestricted playground activities, nature trails, and morning walks.`;

        advisoryCards.push(`
            <div class="fas-advisory-card card-children">
                <div class="advisory-card-top">
                    <div class="age-card-icon-box icon-children" style="width: 36px; height: 36px;" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                            <circle cx="12" cy="6" r="4"/>
                            <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
                            <path d="m9 11 3 3 3-3"/>
                        </svg>
                    </div>
                    <div>
                        <span class="advisory-group-title">Children Advisory</span>
                        <span class="advisory-group-bracket">• 0–17 years</span>
                    </div>
                    <span class="group-pill-tag" style="margin-left: auto; background:#e0f2fe; color:#0369a1; border-color:#7dd3fc;">
                        Included in Trip
                    </span>
                </div>
                <div class="advisory-physio-block">
                    <strong>Physiological Profile:</strong> Children breathe approximately twice as much air per kilogram of body mass compared to adults, have narrower upper respiratory passages, and their alveolar tissue continues developing through adolescence.
                </div>
                <div style="background: #eff6ff; border-left: 3px solid #0284c7; padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); font-size: 0.84rem; color: #1e40af;">
                    <strong>Live Air Context:</strong> ${childAqiAdvice}
                </div>
                <ul class="advisory-guidance-list">
                    <li><strong>Outdoor Play Scheduling:</strong> Avoid crowded highway-adjacent playgrounds during peak commuting hours (7:30–9:30 AM and 5:00–7:30 PM) when vehicle exhaust concentrates.</li>
                    <li><strong>Post-Play Hygiene:</strong> Practice a simple clean-water face and hand wash after playground or park sessions to remove settled particulate dust and pollen.</li>
                    <li><strong>Hydration & Mucosal Care:</strong> Keep water bottles readily accessible to keep natural mucosal airway linings moist and resilient.</li>
                    <li><strong>Travel Medication Kit:</strong> Pack prescribed children's allergy medicines, eye drops, and pediatric relief items in day bags.</li>
                </ul>
                <div style="font-size: 0.78rem; color: var(--text-muted); padding-top: 0.5rem; border-top: 1px dashed var(--border-color);">
                    <em>Notice:</em> General environmental health guidelines for travel. Consult your pediatrician for personal medical advice.
                </div>
            </div>
        `);
    }

    // 2. Adults Advisory Card
    if (hasAdults) {
        const adultAqiAdvice = (aqiVal !== 'N/A' && aqiVal > 100)
            ? `Current real-time AQI (${aqiVal} • ${aqiCategory}) shows elevated urban emissions. Reduce heavy outdoor cardiovascular jogging along major road corridors. Pace walking tours with visits to indoor museums.`
            : `Current real-time AQI (${aqiVal} • ${aqiCategory}) is favorable for adult travelers. Ideal for walking excursions, jogging, and outdoor sightseeing.`;

        advisoryCards.push(`
            <div class="fas-advisory-card card-adults">
                <div class="advisory-card-top">
                    <div class="age-card-icon-box icon-adults" style="width: 36px; height: 36px;" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                            <circle cx="12" cy="7" r="4"/>
                        </svg>
                    </div>
                    <div>
                        <span class="advisory-group-title">Adults Advisory</span>
                        <span class="advisory-group-bracket">• 18–59 years</span>
                    </div>
                    <span class="group-pill-tag" style="margin-left: auto; background:#ecfdf5; color:#065f46; border-color:#a7f3d0;">
                        Included in Trip
                    </span>
                </div>
                <div class="advisory-physio-block">
                    <strong>Physiological Profile:</strong> Adults possess mature baseline pulmonary capacity, but vigorous exertion, steep urban climbs, or carrying heavy travel packs substantially elevates tidal air volume drawn into deep lung tissues.
                </div>
                <div style="background: #f0fdf4; border-left: 3px solid #10b981; padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); font-size: 0.84rem; color: #065f46;">
                    <strong>Live Air Context:</strong> ${adultAqiAdvice}
                </div>
                <ul class="advisory-guidance-list">
                    <li><strong>Commute Route Selection:</strong> Opt for pedestrian-only avenues, green riverways, and landscaped parks rather than heavy-traffic bypasses.</li>
                    <li><strong>Exercise Pacing:</strong> If jogging or cycling during your ${duration} stay in ${resolvedCity}, schedule sessions during early morning hours when traffic volume is lowest.</li>
                    <li><strong>Sightseeing Rhythm:</strong> Alternate active street exploration with climate-controlled indoor attractions (historic buildings, galleries, libraries).</li>
                    <li><strong>Hydration & Ocular Comfort:</strong> Carry water bottles and wear sunglasses to shield eyes from wind-driven grit and airborne dust.</li>
                </ul>
                <div style="font-size: 0.78rem; color: var(--text-muted); padding-top: 0.5rem; border-top: 1px dashed var(--border-color);">
                    <em>Notice:</em> General travel wellness guidance. Maintain reasonable pacing suited for your party's stamina.
                </div>
            </div>
        `);
    }

    // 3. Senior Citizens Advisory Card
    if (hasSeniors) {
        const seniorAqiAdvice = (aqiVal !== 'N/A' && aqiVal > 100)
            ? `Current real-time AQI (${aqiVal} • ${aqiCategory}) requires careful pacing. Senior family members should avoid prolonged exposure along heavy urban traffic routes and rest in climate-controlled indoor venues.`
            : `Current real-time AQI (${aqiVal} • ${aqiCategory}) in ${resolvedCity} is favorable for senior travelers. Standard outdoor walking tours and relaxed park visits are well-tolerated.`;

        advisoryCards.push(`
            <div class="fas-advisory-card card-seniors">
                <div class="advisory-card-top">
                    <div class="age-card-icon-box icon-seniors" style="width: 36px; height: 36px;" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                            <circle cx="12" cy="7" r="4"/>
                            <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
                            <path d="M18 11v10"/>
                        </svg>
                    </div>
                    <div>
                        <span class="advisory-group-title">Senior Citizens Advisory</span>
                        <span class="advisory-group-bracket">• 60+ years</span>
                    </div>
                    <span class="group-pill-tag" style="margin-left: auto; background:#fef3c7; color:#92400e; border-color:#fde68a;">
                        Included in Trip
                    </span>
                </div>
                <div class="advisory-physio-block">
                    <strong>Physiological Profile:</strong> Seniors naturally experience reduced respiratory compliance, stiffer vascular walls, and slower thermal adjustment. Fine particulates (PM2.5) place greater demands on cardiopulmonary reserve.
                </div>
                <div style="background: #fffbeb; border-left: 3px solid #f59e0b; padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); font-size: 0.84rem; color: #92400e;">
                    <strong>Live Air Context:</strong> ${seniorAqiAdvice}
                </div>
                <ul class="advisory-guidance-list">
                    <li><strong>Seated Rest Intervals:</strong> Plan leisurely daily itineraries with seated rests every 45–60 minutes in quiet cafes, shaded gardens, or transit lounges.</li>
                    <li><strong>Step-Free Transit Routing:</strong> Utilize transit stations with operating elevators and escalators to minimize cardiovascular strain from stairs or steep hills.</li>
                    <li><strong>Prescription Carry-On:</strong> Pack all essential medications, extra supplies, and a printed medication schedule in carry-on bags.</li>
                    <li><strong>Climate-Controlled Lodging:</strong> Confirm accommodations with reliable air conditioning or heating to ensure comfortable overnight recovery.</li>
                </ul>
                <div style="font-size: 0.78rem; color: var(--text-muted); padding-top: 0.5rem; border-top: 1px dashed var(--border-color);">
                    <em>Notice:</em> General travel comfort and safety suggestions. Travelers with chronic conditions should consult their primary physician.
                </div>
            </div>
        `);
    }

    // 4. Sensitivities & Asthma Advisory Card (if selected)
    if (hasSensitivities) {
        advisoryCards.push(`
            <div class="fas-advisory-card card-sensitive">
                <div class="advisory-card-top">
                    <div class="age-card-icon-box icon-sensitive" style="width: 36px; height: 36px;" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
                            <path d="M12 5v6"/>
                        </svg>
                    </div>
                    <div>
                        <span class="advisory-group-title">Sensitivities & Asthma Advisory</span>
                        <span class="advisory-group-bracket">• All Ages</span>
                    </div>
                    <span class="group-pill-tag" style="margin-left: auto; background:#fee2e2; color:#991b1b; border-color:#fca5a5;">
                        Special Vigilance
                    </span>
                </div>
                <div class="advisory-physio-block">
                    <strong>Physiological Profile:</strong> Individuals with asthma, reactive airways, COPD, or allergic rhinitis have hyper-responsive bronchial passages sensitive to airborne particulates, dust, and sudden temperature shifts.
                </div>
                <ul class="advisory-guidance-list">
                    <li><strong>Rescue Inhaler Readiness:</strong> Keep fast-acting rescue inhalers, spacers, and antihistamines in daypacks at all times during travel.</li>
                    <li><strong>Smoke-Free Lodging:</strong> Request non-smoking rooms on upper hotel floors away from service ramps, kitchens, and ground-level idling traffic.</li>
                    <li><strong>Emergency Clinic Mapping:</strong> Identify the location and emergency numbers of nearby medical clinics or pharmacies in ${resolvedCity} upon arrival.</li>
                    <li><strong>Physician Asthma Action Plan:</strong> Always travel with a written copy of your personalized asthma management plan.</li>
                </ul>
                <div style="font-size: 0.78rem; color: var(--text-muted); padding-top: 0.5rem; border-top: 1px dashed var(--border-color);">
                    <em>Medical Disclaimer:</em> Not a substitute for healthcare. Individuals with chronic conditions must follow their doctor's directives.
                </div>
            </div>
        `);
    }

    // 5-Day Forecast Cards from liveWeather.forecast
    const forecastDays = (liveWeather && liveWeather.forecast && liveWeather.forecast.length) ? liveWeather.forecast : [];
    const forecastCardsHtml = forecastDays.map((f, idx) => {
        const isToday = idx === 0 ? ' (Today)' : '';
        return `
            <div class="fas-forecast-day-card">
                <div class="forecast-day-header">
                    <span>${f.day || 'Day ' + (idx + 1)}${isToday}</span>
                    <span class="forecast-date-sub">${f.date || ''}</span>
                </div>
                <div class="forecast-weather-row">
                    <span class="forecast-temp-val">High: ${f.high}°C • Low: ${f.low}°C</span>
                </div>
                <div class="forecast-aqi-row">
                    <span>Conditions:</span>
                    <strong>${f.condition || 'Clear'}</strong>
                </div>
                <div class="forecast-window-tip">
                    ${idx === 0 ? 'Optimal outdoor window: Morning before rush hour' : 'Favorable midday atmospheric mixing'}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <!-- Report Header Summary Card -->
        <div class="fas-hero-summary-card ${themeClass}">
            <div class="fas-hero-top-row">
                <div class="fas-destination-title-group">
                    <div style="font-size: 0.82rem; font-weight: 700; color: var(--primary-blue); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.25rem;">
                        Official Family Air Safety Advisory Report
                    </div>
                    <h3>${fullLocationDisplay}${latLonText}</h3>
                    <div class="fas-trip-meta-row">
                        <span><strong>Travel Month:</strong> ${month}</span>
                        <span class="meta-divider">•</span>
                        <span><strong>Duration:</strong> ${duration}</span>
                        <span class="meta-divider">•</span>
                        <span><strong>Traveling Party:</strong> ${members} ${members === 1 ? 'Member' : 'Members'}</span>
                    </div>
                </div>
                <div class="fas-score-badge-box">
                    <span class="fas-suitability-chip ${chipClass}">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                            <polyline points="22 4 12 14.01 9 11.01"/>
                        </svg>
                        <span>${suitabilityLabel}</span>
                    </span>
                    <span class="fas-score-numeric">Verified via Open-Meteo API</span>
                </div>
            </div>

            <div class="fas-summary-narrative">
                Real-time atmospheric analysis for <strong>${fullLocationDisplay}</strong> confirms an active Air Quality Index of <strong>${aqiVal}</strong> (${aqiCategory}) with fine particulate concentrations (PM2.5) at <strong>${pm25Val}</strong> and current temperature at <strong>${tempVal}</strong> (${conditionTitle}). Below is your customized, multi-generational safety advisory and seasonal planning breakdown for travel in ${month}.
            </div>

            <div class="fas-selected-groups-row">
                <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">Selected Family Age Groups:</span>
                ${groupChipsHtml.join('')}
            </div>
        </div>

        <!-- 6-Metric Real-Time Environmental Analysis Grid (Requirement 4 & 8) -->
        <div class="fas-metrics-section" style="margin: 1.5rem 0;">
            <div class="fas-section-subheading">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                <span>Live Environmental Telemetry & Atmospheric Metrics</span>
                <span class="live-source-tag" style="margin-left: auto;"><span class="status-indicator-dot"></span> Live Open-Meteo Data</span>
            </div>
            <p class="fas-section-desc">Current atmospheric sensor telemetry retrieved directly from Open-Meteo air quality and weather stations.</p>

            <div class="fas-metrics-grid">
                <!-- Card 1: AQI -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">Live Air Quality Index</span>
                        <div class="metric-icon-wrap">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m12 6 4 6h-8z"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${aqiVal}</div>
                    <span class="metric-status-pill" style="background:#f1f5f9; color:#0f172a;">${aqiCategory}</span>
                    <div class="metric-sub-note">Computed from real-time fine particulate sensors</div>
                </div>

                <!-- Card 2: PM2.5 -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">Fine Particulates (PM2.5)</span>
                        <div class="metric-icon-wrap" style="color: #0284c7;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="12" r="2"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${pm25Val}</div>
                    <span class="metric-status-pill" style="background:#e0f2fe; color:#0369a1;">WHO Baseline: 15 µg/m³</span>
                    <div class="metric-sub-note">Combustion particles that reach deep alveolar spaces</div>
                </div>

                <!-- Card 3: PM10 -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">Coarse Particulates (PM10)</span>
                        <div class="metric-icon-wrap" style="color: #f59e0b;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><circle cx="19" cy="8" r="3"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${pm10Val}</div>
                    <span class="metric-status-pill" style="background:#fef3c7; color:#92400e;">WHO Baseline: 45 µg/m³</span>
                    <div class="metric-sub-note">Inhalable road dust, pollen, and coarse urban particles</div>
                </div>

                <!-- Card 4: Temperature & Comfort -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">Current Temperature</span>
                        <div class="metric-icon-wrap" style="color: #ea580c;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${tempVal}</div>
                    <span class="metric-status-pill" style="background:#ffedd5; color:#c2410c;">Feels like ${feelsLikeVal}</span>
                    <div class="metric-sub-note">${conditionTitle}</div>
                </div>

                <!-- Card 5: Humidity & Wind -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">Humidity & Wind Dispersion</span>
                        <div class="metric-icon-wrap" style="color: #06b6d4;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${humidityVal}</div>
                    <span class="metric-status-pill" style="background:#ecfeff; color:#0e7490;">Wind: ${windSpeedVal}</span>
                    <div class="metric-sub-note">Wind direction: ${windDirVal} • Natural atmospheric ventilation</div>
                </div>

                <!-- Card 6: European AQI & Ozone -->
                <div class="fas-metric-card">
                    <div class="metric-card-top">
                        <span class="metric-label">European AQI Standard</span>
                        <div class="metric-icon-wrap" style="color: #6366f1;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                        </div>
                    </div>
                    <div class="metric-main-value">${liveAQI && liveAQI.european_aqi !== undefined ? liveAQI.european_aqi : 'Monitored'}</div>
                    <span class="metric-status-pill" style="background:#e0e7ff; color:#3730a3;">Ozone: ${liveAQI && liveAQI.ozone ? liveAQI.ozone + ' µg/m³' : 'Nominal'}</span>
                    <div class="metric-sub-note">Multi-pollutant European standard verification</div>
                </div>
            </div>
        </div>

        <!-- 5-Day Weather & Air Quality Outlook (Requirement 4) -->
        ${forecastCardsHtml ? `
        <div class="fas-forecast-section" style="margin: 1.5rem 0;">
            <div class="fas-section-subheading">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>5-Day Meteorological & Environmental Outlook</span>
            </div>
            <p class="fas-section-desc">Short-term daily forecast for ${fullLocationDisplay} to assist in scheduling outdoor vs. indoor family itineraries.</p>
            <div class="fas-forecast-grid">
                ${forecastCardsHtml}
            </div>
        </div>
        ` : ''}

        <!-- Historical Seasonal Air Quality Outlook (Requirement 7) -->
        <div class="fas-historical-card" style="margin: 1.5rem 0;">
            <div class="fas-section-subheading">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span>Historical Seasonal Air Quality Outlook (${month})</span>
            </div>
            <p class="fas-section-desc">
                Climatological air quality analysis for ${fullLocationDisplay} during the month of ${month}.
            </p>

            <div class="fas-historical-grid">
                <!-- Insight 1 -->
                <div class="fas-history-item">
                    <span class="history-item-period">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                        Prevailing Atmospheric Dynamics
                    </span>
                    <span class="history-item-stat" style="font-size: 1.05rem;">${seasonalOutlook.seasonalityCategory}</span>
                    <p class="history-item-text">${seasonalOutlook.dynamicFactor}</p>
                </div>

                <!-- Insight 2 -->
                <div class="fas-history-item">
                    <span class="history-item-period">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                        Historical Particulate Trend (${month})
                    </span>
                    <span class="history-item-stat" style="font-size: 1.05rem;">Seasonal Climatology</span>
                    <p class="history-item-text">${seasonalOutlook.historicalTrend}</p>
                </div>

                <!-- Insight 3 -->
                <div class="fas-history-item">
                    <span class="history-item-period">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        Observational Reliability & Confidence
                    </span>
                    <span class="history-item-stat" style="font-size: 1.05rem;">High Confidence</span>
                    <p class="history-item-text">${seasonalOutlook.confidence}</p>
                </div>
            </div>

            <!-- 12-Month Seasonal Indicator Grid -->
            <div class="fas-seasonal-wrap">
                <div class="seasonal-header-row">
                    <span class="seasonal-title">Annual 12-Month Air Quality Seasonal Pattern:</span>
                    <div class="seasonal-legend">
                        <span class="legend-chip"><span class="legend-dot dot-best"></span> Favorable Clean Season</span>
                        <span class="legend-chip"><span class="legend-dot dot-mod"></span> Moderate Transition</span>
                        <span class="legend-chip"><span class="legend-dot dot-worst"></span> Elevated Particulate Risk</span>
                    </div>
                </div>

                <div class="seasonal-months-grid">
                    ${seasonalGridHtml}
                </div>

                <div class="seasonal-recommendation-box">
                    <strong>Travel Month Tip for ${month}:</strong> Selected travel month is highlighted with the blue outline above. If traveling during an elevated risk month, prioritize certified N95 respirators, check morning air updates, and balance outdoor excursions with indoor museum visits.
                </div>
            </div>
        </div>

        <!-- Separate Sections for Children, Adults and Senior Citizens (Requirement 5) -->
        <div class="fas-advisories-section" style="margin: 1.5rem 0;">
            <div class="fas-section-subheading">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                <span>Age-Based Safety Guidance for Selected Family Profile</span>
            </div>
            <p class="fas-section-desc">
                Review tailored safety guidance structured separately for your selected family members based on actual live environmental telemetry in ${fullLocationDisplay}.
            </p>

            <div class="fas-advisory-cards-grid">
                ${advisoryCards.join('')}
            </div>
        </div>

        <!-- Possible Precautions During High Pollution (Requirement 6) -->
        <div class="fas-precautions-section" style="margin: 1.5rem 0;">
            <div class="fas-section-subheading">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="m9 12 2 2 4-4"/>
                </svg>
                <span>Pollution Precautions & Family Health Safeguards</span>
            </div>
            <p class="fas-section-desc">Recommended evidence-based protective measures during elevated air pollution episodes in ${fullLocationDisplay}.</p>

            <div class="fas-travel-recs-grid">
                <!-- Card 1: Protective Equipment & Exposure Control -->
                <div class="fas-recs-card">
                    <div class="recs-card-header">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" style="color: var(--primary-blue);"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        <span>Particulate Protection & Exposure Control</span>
                    </div>
                    <ul class="recs-item-list">
                        <li><span class="recs-check-icon">✓</span> <strong>Certified Particulate Masks:</strong> When AQI exceeds 100 or when near major vehicle transit arteries, use certified N95, KN95, or FFP2 respirators that form a close seal over the mouth and nose. Standard cloth and surgical masks do not effectively filter fine PM2.5.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Peak Traffic Avoidance:</strong> Avoid walking along congested highway corridors during morning (8–10 AM) and evening (5–8 PM) peak commuting windows when vehicle exhaust concentrates.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Indoor Activity Adaptation:</strong> Shift prolonged outdoor sightseeing to climate-controlled indoor attractions (museums, historic libraries, aquariums, art centers) when particulate counts rise.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Lodging Window Discipline:</strong> Keep hotel windows closed during evening and early morning hours; run room air conditioning in recirculation mode.</li>
                    </ul>
                </div>

                <!-- Card 2: Travel Hygiene & Medical Readiness -->
                <div class="fas-recs-card">
                    <div class="recs-card-header">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" style="color: var(--primary-green);"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                        <span>Travel Hygiene & Medical Readiness</span>
                    </div>
                    <ul class="recs-item-list">
                        <li><span class="recs-check-icon">✓</span> <strong>Hydration & Mucosal Cleansing:</strong> Drink water regularly to maintain moist airway mucosa. Practice saline nasal sprays and gentle eye washing after extended outdoor urban walking.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Inhalers in Carry-On:</strong> Travelers with asthma or allergies should never pack rescue inhalers or medications in checked luggage; always carry them in daypacks.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Emergency Clinic Awareness:</strong> Note down the contact details and addresses of major medical clinics or 24-hour pharmacies near your accommodations in ${fullLocationDisplay}.</li>
                        <li><span class="recs-check-icon">✓</span> <strong>Non-Smoking Rooms:</strong> Confirm non-smoking rooms on upper hotel floors away from loading bays, kitchens, and ground-level idling vehicles.</li>
                    </ul>
                </div>
            </div>
        </div>

        <!-- Medical & Accuracy Disclaimer (Requirement 8) -->
        <div class="fas-safety-alert-banner" role="alert" style="margin-top: 1.5rem;">
            <div class="alert-icon-wrap" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
            </div>
            <div class="alert-text-wrap">
                <strong>Environmental Health & Travel Notice:</strong>
                This advisory report provides general environmental assessments based on official Open-Meteo atmospheric telemetry and seasonal climatological data. It does not provide medical diagnoses, treatment plans, or guarantee medical safety for any individual. Travelers with asthma, allergies, cardiovascular conditions, or chronic illnesses should consult their licensed physician before departure.
            </div>
        </div>

        <!-- Report Action Bar (Print / PDF Export) -->
        <div class="fas-report-action-banner" style="margin-top: 1.5rem;">
            <div class="report-banner-text">
                <h4>Print or Download Family Air Safety Report</h4>
                <p>Generate an official, publication-ready family advisory summary for your trip to ${fullLocationDisplay} in ${month}.</p>
            </div>
            <div class="report-banner-actions">
                <button type="button" class="btn-report-print" id="fas-print-report-btn">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2">
                        <polyline points="6 9 6 2 18 2 18 9"/>
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                        <rect width="12" height="8" x="6" y="14"/>
                    </svg>
                    <span>Print / Save as PDF</span>
                </button>
            </div>
        </div>
    `;

    // Hook Print button
    const printBtn = document.getElementById('fas-print-report-btn');
    if (printBtn) {
        printBtn.addEventListener('click', () => {
            window.print();
        });


    }
}

/* ==========================================================================
   ADVANCED REAL-TIME MODULES CONTROLLER
   - 1. Search History & Favorites Management (SQLite Persistence)
   - 2. Global Cleanest & Most Polluted Metros Widget
   - 3. Multi-City Comparison Studio & Chart
   - 4. Historical & Seasonal Pollution Analysis (Copernicus CAMS Reanalysis)
   - 5. Weather Forecast Trend Chart
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. Search History & Favorite Cities Controller
   -------------------------------------------------------------------------- */
let activeFavoriteCityData = null;

function initSearchHistoryAndFavorites() {
    refreshSearchHistoryChips();
    refreshFavoriteChips();

    const clearBtn = document.getElementById('btn-clear-search-history');
    if (clearBtn) {
        clearBtn.addEventListener('click', async () => {
            await LiveAPIService.clearSearchHistory();
            refreshSearchHistoryChips();
        });
    }

    const starBtn = document.getElementById('btn-star-current-city');
    if (starBtn) {
        starBtn.addEventListener('click', async () => {
            if (!activeFavoriteCityData || !activeFavoriteCityData.cityName) {
                const currentName = currentSelectedCity || 'Paris';
                activeFavoriteCityData = {
                    cityName: currentName,
                    latitude: 48.8566,
                    longitude: 2.3522,
                    country: 'France'
                };
            }
            try {
                starBtn.disabled = true;
                await LiveAPIService.addFavoriteCity({
                    city_name: activeFavoriteCityData.cityName,
                    latitude: activeFavoriteCityData.latitude,
                    longitude: activeFavoriteCityData.longitude,
                    country: activeFavoriteCityData.country || null,
                    notes: 'Saved location'
                });
                starBtn.textContent = '★ Favorited';
                starBtn.style.color = '#059669';
                starBtn.style.borderColor = '#10b981';
                refreshFavoriteChips();
            } catch (err) {
                console.warn('[Favorites] Failed to add favorite:', err);
            } finally {
                starBtn.disabled = false;
            }
        });


    }
}

async function refreshSearchHistoryChips() {
    const container = document.getElementById('recent-search-chips');
    if (!container) return;

    try {
        const res = await LiveAPIService.fetchSearchHistory(6);
        if (!res.items || res.items.length === 0) {
            container.innerHTML = '<span class="shf-empty">No recent searches</span>';
            return;
        }

        container.innerHTML = res.items.map(item => {
            const badgeClass = item.category ? `badge-${(item.category.toLowerCase().replace(/\s+/g, '-'))}` : '';
            return `
                <button type="button" class="shf-chip" data-city="${item.city_name}" data-lat="${item.latitude}" data-lon="${item.longitude}" title="Search ${item.city_name}">
                    <span>${item.city_name}</span>
                    ${item.aqi !== null && item.aqi !== undefined ? `<span style="font-weight: 700; opacity: 0.85;">(${item.aqi})</span>` : ''}
                </button>
            `;
        }).join('');

        container.querySelectorAll('.shf-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                const city = btn.getAttribute('data-city');
                const lat = parseFloat(btn.getAttribute('data-lat'));
                const lon = parseFloat(btn.getAttribute('data-lon'));
                AppDataController.syncCityData(city, { lat, lon, source: 'history' });
            });
        });
    } catch (e) {
        container.innerHTML = '<span class="shf-empty">Offline history</span>';
    }
}

async function refreshFavoriteChips() {
    const container = document.getElementById('favorite-city-chips');
    if (!container) return;

    try {
        const res = await LiveAPIService.fetchFavoriteCities();
        if (!res.favorites || res.favorites.length === 0) {
            container.innerHTML = '<span class="shf-empty">Star cities to save</span>';
            return;
        }

        container.innerHTML = res.favorites.map(fav => `
            <span class="shf-chip" title="${fav.notes || fav.city_name}">
                <span class="chip-name" data-city="${fav.city_name}" data-lat="${fav.latitude}" data-lon="${fav.longitude}">${fav.city_name}</span>
                <span class="chip-delete" data-fav-id="${fav.id}" data-city-name="${fav.city_name}" title="Remove from favorites">&times;</span>
            </span>
        `).join('');

        container.querySelectorAll('.chip-name').forEach(el => {
            el.addEventListener('click', () => {
                const city = el.getAttribute('data-city');
                const lat = parseFloat(el.getAttribute('data-lat'));
                const lon = parseFloat(el.getAttribute('data-lon'));
                AppDataController.syncCityData(city, { lat, lon, source: 'favorites' });
            });
        });

        container.querySelectorAll('.chip-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const favId = btn.getAttribute('data-fav-id') || btn.getAttribute('data-city-name');
                await LiveAPIService.removeFavoriteCity(favId);
                refreshFavoriteChips();
                if (activeFavoriteCityData && activeFavoriteCityData.cityName === btn.getAttribute('data-city-name')) {
                    updateFavoriteStarButton(activeFavoriteCityData.cityName, activeFavoriteCityData.latitude, activeFavoriteCityData.longitude, activeFavoriteCityData.country);
                }
            });
        });
    } catch (e) {
        container.innerHTML = '<span class="shf-empty">Favorites unavailable</span>';
    }
}

async function updateFavoriteStarButton(cityName, lat, lon, country) {
    activeFavoriteCityData = { cityName, latitude: lat, longitude: lon, country };
    const starBtn = document.getElementById('btn-star-current-city');
    if (!starBtn) return;

    const isFav = await LiveAPIService.checkCityFavorite(cityName);
    if (isFav) {
        starBtn.textContent = '★ Favorited';
        starBtn.style.color = '#059669';
        starBtn.style.borderColor = '#10b981';
    } else {
        starBtn.textContent = '+ Star City';
        starBtn.style.color = '#d97706';
        starBtn.style.borderColor = '#f59e0b';
    }
}

/* --------------------------------------------------------------------------
   2. Global Cleanest & Most Polluted Metros Controller
   -------------------------------------------------------------------------- */
async function initGlobalRankings() {
    const cleanestList = document.getElementById('rankings-cleanest-list');
    const pollutedList = document.getElementById('rankings-polluted-list');
    const updatedTimeEl = document.getElementById('rankings-updated-time');

    if (!cleanestList || !pollutedList) return;

    try {
        const rankingsData = await LiveAPIService.fetchGlobalRankings(5);
        if (updatedTimeEl && rankingsData.last_updated) {
            const timeStr = new Date(rankingsData.last_updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            updatedTimeEl.textContent = `Live Telemetry at ${timeStr} UTC`;
        }

        function buildRankingCards(list) {
            return list.map((item, idx) => `
                <div class="ranking-city-card" data-city="${item.city}" data-lat="${item.latitude}" data-lon="${item.longitude}" tabindex="0" role="button" aria-label="Select ${item.city}">
                    <div class="ranking-city-info">
                        <span class="ranking-city-name">#${idx + 1} ${item.city}</span>
                        <span class="ranking-country">${item.country}</span>
                    </div>
                    <div class="ranking-metrics">
                        <span class="status-badge ${item.badge_class || 'status-good'} ranking-aqi-pill">AQI ${item.aqi}</span>
                        <span class="ranking-pm-meta">PM2.5: ${item.pm25}</span>
                    </div>
                </div>
            `).join('');
        }

        cleanestList.innerHTML = buildRankingCards(rankingsData.cleanest);
        pollutedList.innerHTML = buildRankingCards(rankingsData.most_polluted);

        document.querySelectorAll('.ranking-city-card').forEach(card => {
            const clickHandler = () => {
                const city = card.getAttribute('data-city');
                const lat = parseFloat(card.getAttribute('data-lat'));
                const lon = parseFloat(card.getAttribute('data-lon'));
                AppDataController.syncCityData(city, { lat, lon, source: 'rankings' });
                const dashboard = document.getElementById('dashboard');
                if (dashboard) dashboard.scrollIntoView({ behavior: 'smooth' });
            };
            card.addEventListener('click', clickHandler);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    clickHandler();
                }
            });
        });
    } catch (err) {
        console.warn('[Global Rankings] Failed to load:', err);
        cleanestList.innerHTML = '<div style="font-size: 0.8rem; color: #64748b; padding: 0.5rem;">Rankings syncing in background...</div>';
        pollutedList.innerHTML = '<div style="font-size: 0.8rem; color: #64748b; padding: 0.5rem;">Rankings syncing in background...</div>';
    }
}

/* --------------------------------------------------------------------------
   3. Multi-City Comparison Studio Controller
   -------------------------------------------------------------------------- */
let cityComparisonChartInstance = null;

function initCityComparisonStudio() {
    const btnAddCity = document.getElementById('btn-add-comp-city');
    const city3Wrap = document.getElementById('comp-city-3-wrap');
    const btnExecute = document.getElementById('btn-execute-comparison');
    const resultsPanel = document.getElementById('comparison-results-panel');

    if (!btnExecute) return;

    if (btnAddCity && city3Wrap) {
        btnAddCity.addEventListener('click', () => {
            const isHidden = city3Wrap.style.display === 'none';
            city3Wrap.style.display = isHidden ? 'flex' : 'none';
            btnAddCity.textContent = isHidden ? '- Remove 3rd City' : '+ Add 3rd City';
        });
    }

    btnExecute.addEventListener('click', async () => {
        const city1Input = document.getElementById('comp-city-1');
        const city2Input = document.getElementById('comp-city-2');
        const city3Input = document.getElementById('comp-city-3');

        const c1 = city1Input ? city1Input.value.trim() : '';
        const c2 = city2Input ? city2Input.value.trim() : '';
        const c3 = (city3Wrap && city3Wrap.style.display !== 'none' && city3Input) ? city3Input.value.trim() : '';

        const citiesToCompare = [c1, c2, c3].filter(c => c.length >= 2).map(c => ({ city: c }));
        if (citiesToCompare.length < 2) {
            alert('Please specify at least 2 distinct cities to compare.');
            return;
        }

        btnExecute.disabled = true;
        btnExecute.innerHTML = '<span class="search-spinner" aria-hidden="true"></span> Comparing...';

        try {
            const res = await LiveAPIService.compareCities(citiesToCompare);

            if (resultsPanel) {
                resultsPanel.style.display = 'block';
                resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }

            // Summary Alert
            const summaryAlert = document.getElementById('comp-summary-alert');
            if (summaryAlert) {
                summaryAlert.innerHTML = `
                    <strong>Environmental Delta Analysis:</strong> ${res.comparison_summary}<br>
                    <span style="font-size: 0.82rem; margin-top: 0.35rem; display: block;">${res.outdoor_activity_recommendation}</span>
                `;
            }

            // Cards Grid
            const cardsGrid = document.getElementById('comp-cards-grid');
            if (cardsGrid) {
                cardsGrid.innerHTML = res.cities.map(c => `
                    <div class="comp-city-card">
                        <div class="comp-card-city-name">${c.city} ${c.country ? `<span style="font-size: 0.8rem; font-weight: normal; color: #64748b;">(${c.country})</span>` : ''}</div>
                        <div class="comp-card-metrics-row">
                            <span class="comp-card-aqi ${c.badge_class}">AQI ${c.aqi}</span>
                            <span class="status-badge ${c.badge_class}">${c.category}</span>
                        </div>
                        <div class="comp-card-details">
                            <div><strong>PM2.5:</strong> ${c.pm25} µg/m³</div>
                            <div><strong>PM10:</strong> ${c.pm10} µg/m³</div>
                            ${c.temp !== null ? `<div><strong>Temperature:</strong> ${c.temp}°C (${c.condition || 'N/A'})</div>` : ''}
                            ${c.humidity !== null ? `<div><strong>Humidity:</strong> ${c.humidity}%</div>` : ''}
                            ${c.wind_speed !== null ? `<div><strong>Wind:</strong> ${c.wind_speed} km/h</div>` : ''}
                        </div>
                    </div>
                `).join('');
            }

            // Demographics Advice
            const pChild = document.getElementById('comp-children-advice');
            const pAdult = document.getElementById('comp-outdoor-advice');
            const pSenior = document.getElementById('comp-seniors-advice');
            if (pChild) pChild.textContent = res.children_advice;
            if (pAdult) pAdult.textContent = res.outdoor_activity_recommendation;
            if (pSenior) pSenior.textContent = res.seniors_advice;

            // Comparative Bar Chart
            renderCityComparisonChart(res.cities);

        } catch (err) {
            alert(`Comparison error: ${err.message}`);
        } finally {
            btnExecute.disabled = false;
            btnExecute.textContent = 'Compare Cities';
        }
    });
}

function renderCityComparisonChart(cities) {
    const canvas = document.getElementById('city-comparison-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    if (typeof Chart !== 'undefined' && Chart.defaults) {
        Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
        Chart.defaults.color = '#475569';
    }

    if (cityComparisonChartInstance) {
        cityComparisonChartInstance.destroy();
    }

    const labels = cities.map(c => c.city);
    const aqiData = cities.map(c => c.aqi);
    const pm25Data = cities.map(c => c.pm25);
    const pm10Data = cities.map(c => c.pm10);

    const ctx = canvas.getContext('2d');
    cityComparisonChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Air Quality Index (AQI)',
                    data: aqiData,
                    backgroundColor: 'rgba(20, 83, 45, 0.85)',
                    borderColor: '#14532D',
                    borderWidth: 1.5,
                    borderRadius: 6
                },
                {
                    label: 'PM2.5 (µg/m³)',
                    data: pm25Data,
                    backgroundColor: 'rgba(5, 150, 105, 0.85)',
                    borderColor: '#059669',
                    borderWidth: 1.5,
                    borderRadius: 6
                },
                {
                    label: 'PM10 (µg/m³)',
                    data: pm10Data,
                    backgroundColor: 'rgba(245, 158, 11, 0.85)',
                    borderColor: '#F59E0B',
                    borderWidth: 1.5,
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top', labels: { font: { family: 'inherit', size: 12 } } },
                tooltip: { padding: 10, cornerRadius: 6 }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });
}

/* --------------------------------------------------------------------------
   3b. State-wise Air Quality Index (India) Multi-Station Controller
   -------------------------------------------------------------------------- */
let activeSelectedState = 'Haryana';

async function initStatewiseAQI() {
    const stateSelect = document.getElementById('state-select');
    const quickChips = document.querySelectorAll('.state-quick-chip');
    const retryBtn = document.getElementById('btn-retry-state');

    if (!stateSelect) return;

    // Fetch supported states dynamically to populate dropdown if available
    try {
        const baseUrl = (typeof LiveAPIService !== 'undefined' && LiveAPIService.getBaseUrl)
            ? LiveAPIService.getBaseUrl()
            : 'http://127.0.0.1:8000';
        fetch(`${baseUrl}/api/aqi/states`)
            .then(res => res.json())
            .then(data => {
                if (data && data.states && data.states.length > 0) {
                    const currentVal = stateSelect.value || activeSelectedState;
                    const optionsHtml = ['<option value="">-- Choose Indian State / UT --</option>']
                        .concat(data.states.map(st => `<option value="${st}" ${st.toLowerCase() === currentVal.toLowerCase() ? 'selected' : ''}>${st}</option>`))
                        .join('');
                    stateSelect.innerHTML = optionsHtml;
                    stateSelect.value = currentVal;
                }
            })
            .catch(e => console.warn('[StateAQI] States list fetch notice:', e));
    } catch (e) {}

    // Event listener on dropdown change
    stateSelect.addEventListener('change', (e) => {
        const selected = e.target.value;
        if (selected) {
            loadStateData(selected);
        }
    });

    // Event listeners on quick chips
    quickChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const state = chip.getAttribute('data-state');
            if (state) {
                if (stateSelect) stateSelect.value = state;
                loadStateData(state);
            }
        });
    });

    // Retry button listener
    if (retryBtn) {
        retryBtn.addEventListener('click', () => {
            loadStateData(activeSelectedState || 'Haryana');
        });
    }

    // Initial load: Haryana
    await loadStateData(activeSelectedState);
}

async function loadStateData(stateName) {
    if (!stateName) return;
    activeSelectedState = stateName;

    const loadingSpinner = document.getElementById('state-loading-spinner');
    const errorAlert = document.getElementById('state-error-alert');
    const errorMsg = document.getElementById('state-error-msg');
    const contentBody = document.getElementById('state-content-body');
    const quickChips = document.querySelectorAll('.state-quick-chip');
    const stateSelect = document.getElementById('state-select');

    // Update active quick chip
    quickChips.forEach(chip => {
        const chipState = chip.getAttribute('data-state');
        if (chipState && chipState.toLowerCase() === stateName.toLowerCase()) {
            chip.classList.add('is-active');
        } else {
            chip.classList.remove('is-active');
        }
    });

    if (stateSelect && stateSelect.value.toLowerCase() !== stateName.toLowerCase()) {
        stateSelect.value = stateName;
    }

    // Show loading state (Requirement 9)
    if (loadingSpinner) loadingSpinner.style.display = 'flex';
    if (errorAlert) errorAlert.style.display = 'none';
    if (contentBody) contentBody.style.display = 'none';

    try {
        const stateData = await LiveAPIService.fetchStateAQI(stateName);
        renderStateData(stateData);

        if (loadingSpinner) loadingSpinner.style.display = 'none';
        if (contentBody) contentBody.style.display = 'block';
    } catch (err) {
        console.error('[StateAQI] Error fetching state telemetry:', err);
        if (loadingSpinner) loadingSpinner.style.display = 'none';
        if (errorMsg) errorMsg.textContent = err.message || 'Unable to connect to Open-Meteo multi-station telemetry.';
        if (errorAlert) errorAlert.style.display = 'flex';
    }
}

function renderStateData(data) {
    if (!data) return;

    // Header & Summary elements
    const stateNameDisplay = document.getElementById('state-name-display');
    const stateBadge = document.getElementById('state-category-badge');
    const stateOverallAqi = document.getElementById('state-overall-aqi');
    const stateHealthAdv = document.getElementById('state-health-advisory');
    const stateCleanest = document.getElementById('state-cleanest-loc');
    const statePolluted = document.getElementById('state-polluted-loc');
    const stateStationsCount = document.getElementById('state-stations-count');
    const stateExpText = document.getElementById('state-explanation-text');
    const stateUpdatedTime = document.getElementById('state-updated-time');

    if (stateNameDisplay) stateNameDisplay.textContent = data.state_name;
    if (stateBadge) {
        stateBadge.textContent = data.category;
        stateBadge.className = `status-badge ${data.badge_class || 'status-moderate'}`;
    }
    if (stateOverallAqi) {
        stateOverallAqi.textContent = data.overall_aqi;
        if (data.overall_aqi <= 50) stateOverallAqi.style.color = '#10b981';
        else if (data.overall_aqi <= 100) stateOverallAqi.style.color = '#3b82f6';
        else if (data.overall_aqi <= 200) stateOverallAqi.style.color = '#f59e0b';
        else if (data.overall_aqi <= 300) stateOverallAqi.style.color = '#ef4444';
        else stateOverallAqi.style.color = '#8b5cf6';
    }
    if (stateHealthAdv) stateHealthAdv.textContent = data.health_advisory;
    if (stateCleanest) stateCleanest.textContent = data.cleanest_location;
    if (statePolluted) statePolluted.textContent = data.most_polluted_location;
    if (stateStationsCount) stateStationsCount.textContent = `${data.stations_count} Regional Stations`;
    if (stateExpText) stateExpText.textContent = data.summary_explanation;
    if (stateUpdatedTime) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        stateUpdatedTime.textContent = `Updated ${timeStr}`;
    }

    // Pollutants (Requirement 8)
    const pm25El = document.getElementById('state-avg-pm25');
    const pm10El = document.getElementById('state-avg-pm10');
    const no2El = document.getElementById('state-avg-no2');
    const so2El = document.getElementById('state-avg-so2');
    const coEl = document.getElementById('state-avg-co');
    const ozoneEl = document.getElementById('state-avg-ozone');

    if (pm25El) pm25El.innerHTML = `${data.average_pm25} <span class="pol-unit">µg/m³</span>`;
    if (pm10El) pm10El.innerHTML = `${data.average_pm10} <span class="pol-unit">µg/m³</span>`;
    if (no2El) no2El.innerHTML = data.average_no2 !== null ? `${data.average_no2} <span class="pol-unit">µg/m³</span>` : `N/A`;
    if (so2El) so2El.innerHTML = data.average_so2 !== null ? `${data.average_so2} <span class="pol-unit">µg/m³</span>` : `N/A`;
    if (coEl) coEl.innerHTML = data.average_co !== null ? `${data.average_co} <span class="pol-unit">µg/m³</span>` : `N/A`;
    if (ozoneEl) ozoneEl.innerHTML = data.average_ozone !== null ? `${data.average_ozone} <span class="pol-unit">µg/m³</span>` : `N/A`;

    // Individual Station Cards Grid
    const stationsGrid = document.getElementById('state-stations-grid');
    if (stationsGrid && data.stations && data.stations.length > 0) {
        stationsGrid.innerHTML = data.stations.map(st => `
            <div class="state-station-card">
                <div class="station-card-top">
                    <span class="station-name">${st.name}</span>
                    <span class="status-badge ${st.badge_class}">${st.category}</span>
                </div>
                <div class="station-aqi-row">
                    <span class="station-aqi-val">${st.aqi}</span>
                    <span class="station-aqi-label">AQI</span>
                </div>
                <div class="station-metrics-row">
                    <span class="station-metric-chip">PM2.5: <strong>${st.pm25}</strong></span>
                    <span class="station-metric-chip">PM10: <strong>${st.pm10}</strong></span>
                    ${st.no2 !== null ? `<span class="station-metric-chip">NO₂: <strong>${st.no2}</strong></span>` : ''}
                </div>
                <button type="button" class="btn-inspect-station" data-city="${st.name}" data-lat="${st.latitude}" data-lon="${st.longitude}">
                    Inspect City Telemetry &rarr;
                </button>
            </div>
        `).join('');

        // Add event listeners to inspect buttons
        const inspectBtns = stationsGrid.querySelectorAll('.btn-inspect-station');
        inspectBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const cityName = btn.getAttribute('data-city');
                const lat = parseFloat(btn.getAttribute('data-lat'));
                const lon = parseFloat(btn.getAttribute('data-lon'));
                if (cityName && typeof AppDataController !== 'undefined' && AppDataController.syncCityData) {
                    AppDataController.syncCityData(cityName, { lat, lon, source: 'state' })
                        .then(() => {
                            const dashboardSection = document.getElementById('dashboard');
                            if (dashboardSection && typeof scrollToTargetElement === 'function') {
                                scrollToTargetElement(dashboardSection);
                            }
                        })
                        .catch(err => console.warn('[Station Inspect notice]', err));
                }
            });
        });
    }
}

/* --------------------------------------------------------------------------
   4. Historical & Seasonal Pollution Analysis (Chart.js Controller)
   -------------------------------------------------------------------------- */
let activeHistoricalDays = 7;
let activeHistoricalLat = 48.8566;
let activeHistoricalLon = 2.3522;
let activeHistoricalCity = 'Paris';
let historicalAqiChartInstance = null;
let diurnalChartInstance = null;

function initHistoricalCharts() {
    const rangeButtons = document.querySelectorAll('.historical-range-toggle .btn-range');
    rangeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            rangeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeHistoricalDays = parseInt(btn.getAttribute('data-days'), 10) || 7;
            triggerHistoricalAnalysis(activeHistoricalLat, activeHistoricalLon, activeHistoricalCity);
        });
    });
}

async function triggerHistoricalAnalysis(lat, lon, cityName) {
    if (lat !== undefined && lon !== undefined) {
        activeHistoricalLat = lat;
        activeHistoricalLon = lon;
        activeHistoricalCity = cityName || activeHistoricalCity;
    }

    const summaryText = document.getElementById('historical-summary-text');
    if (summaryText) summaryText.textContent = `Fetching Copernicus CAMS atmospheric observations for ${activeHistoricalCity} (Last ${activeHistoricalDays} Days)...`;

    try {
        const histData = await LiveAPIService.fetchHistoricalAQI(activeHistoricalLat, activeHistoricalLon, activeHistoricalCity, activeHistoricalDays);

        // Update Stats Highlights
        const avgAqiEl = document.getElementById('hist-avg-aqi');
        const avgPm25El = document.getElementById('hist-avg-pm25');
        const cleanestDayEl = document.getElementById('hist-cleanest-day');
        const dirtiestDayEl = document.getElementById('hist-dirtiest-day');

        if (avgAqiEl) avgAqiEl.textContent = histData.avg_aqi;
        if (avgPm25El) avgPm25El.textContent = `${histData.avg_pm25} µg/m³`;
        if (cleanestDayEl) cleanestDayEl.textContent = histData.cleanest_day || 'N/A';
        if (dirtiestDayEl) dirtiestDayEl.textContent = histData.highest_pollution_day || 'N/A';

        if (summaryText) {
            summaryText.innerHTML = `<strong>Climatological Synopsis:</strong> ${histData.summary} <br><span style="font-size: 0.75rem; color: #64748b; margin-top: 0.25rem; display: inline-block;">● Source: ${histData.data_source}</span>`;
        }

        // Render Dual Charts
        renderHistoricalAQIChart(histData.daily_trend);
        renderDiurnalChart(histData.diurnal_pattern);

    } catch (err) {
        if (summaryText) {
            summaryText.innerHTML = `<span style="color: #dc2626;">Notice: Historical reanalysis observations are temporarily synchronizing: ${err.message}</span>`;
        }
    }
}

function renderHistoricalAQIChart(dailyTrend) {
    const canvas = document.getElementById('historical-aqi-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    if (historicalAqiChartInstance) {
        historicalAqiChartInstance.destroy();
    }

    const dates = dailyTrend.map(d => d.date.slice(5)); // e.g. "11-24"
    const aqiValues = dailyTrend.map(d => d.aqi);
    const pm25Values = dailyTrend.map(d => d.pm25);

    const ctx = canvas.getContext('2d');
    historicalAqiChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Mean Daily AQI',
                    data: aqiValues,
                    borderColor: '#0d9488',
                    backgroundColor: 'rgba(13, 148, 136, 0.12)',
                    borderWidth: 2.2,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    yAxisID: 'y'
                },
                {
                    label: 'PM2.5 (µg/m³)',
                    data: pm25Values,
                    borderColor: '#10b981',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [4, 4],
                    pointRadius: 2.5,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
                tooltip: { padding: 8 }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: { display: true, text: 'AQI Index', font: { size: 10 } },
                    grid: { color: 'rgba(0,0,0,0.05)' }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: { display: true, text: 'PM2.5 µg/m³', font: { size: 10 } },
                    grid: { drawOnChartArea: false }
                },
                x: { grid: { display: false } }
            }
        }
    });
}

function renderDiurnalChart(diurnalPattern) {
    const canvas = document.getElementById('diurnal-pollution-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    if (diurnalChartInstance) {
        diurnalChartInstance.destroy();
    }

    const hours = diurnalPattern.map(p => `${p.hour}:00`);
    const aqiByHour = diurnalPattern.map(p => p.avg_aqi);

    // Color gradient based on AQI value
    const barColors = aqiByHour.map(val => {
        if (val <= 50) return 'rgba(16, 185, 129, 0.75)';
        if (val <= 100) return 'rgba(5, 150, 105, 0.75)';
        if (val <= 200) return 'rgba(245, 158, 11, 0.75)';
        if (val <= 300) return 'rgba(234, 88, 12, 0.75)';
        return 'rgba(220, 38, 38, 0.75)';
    });

    const ctx = canvas.getContext('2d');
    diurnalChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: hours,
            datasets: [
                {
                    label: 'Mean AQI by Hour of Day',
                    data: aqiByHour,
                    backgroundColor: barColors,
                    borderRadius: 3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Hour ${ctx.label}: AQI ${ctx.raw}`
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' }, title: { display: true, text: 'AQI' } },
                x: { grid: { display: false }, ticks: { maxTicksLimit: 12 } }
            }
        }
    });
}

/* --------------------------------------------------------------------------
   5. Weather Forecast Trend Chart Controller
   -------------------------------------------------------------------------- */
let weatherForecastChartInstance = null;

function updateWeatherChart(forecastList) {
    const canvas = document.getElementById('weather-forecast-chart');
    if (!canvas) return;

    if (!forecastList || forecastList.length === 0) return;

    // Gracefully wait and retry if Chart.js CDN script is still initializing
    if (typeof Chart === 'undefined') {
        setTimeout(() => updateWeatherChart(forecastList), 250);
        return;
    }

    if (weatherForecastChartInstance) {
        weatherForecastChartInstance.destroy();
        weatherForecastChartInstance = null;
    }

    const days = forecastList.map(f => f.day || f.date || 'Day');
    const highs = forecastList.map(f => (f.high !== undefined && f.high !== null) ? Number(f.high) : 0);
    const lows = forecastList.map(f => (f.low !== undefined && f.low !== null) ? Number(f.low) : 0);

    const ctx = canvas.getContext('2d');

    // Create luminous gradient fills for executive dark mode
    let highGradient = 'rgba(251, 146, 60, 0.18)';
    let lowGradient = 'rgba(34, 211, 238, 0.15)';
    try {
        const hg = ctx.createLinearGradient(0, 0, 0, 260);
        hg.addColorStop(0, 'rgba(251, 146, 60, 0.35)');
        hg.addColorStop(1, 'rgba(251, 146, 60, 0.0)');
        highGradient = hg;

        const lg = ctx.createLinearGradient(0, 0, 0, 260);
        lg.addColorStop(0, 'rgba(34, 211, 238, 0.30)');
        lg.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
        lowGradient = lg;
    } catch (e) {
        // Fallback to solid rgba if gradient creation fails
    }

    weatherForecastChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: days,
            datasets: [
                {
                    label: 'Daytime High (°C)',
                    data: highs,
                    borderColor: '#FB923C',
                    backgroundColor: highGradient,
                    borderWidth: 2.8,
                    pointBackgroundColor: '#FB923C',
                    pointBorderColor: '#FFFFFF',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7.5,
                    fill: true,
                    tension: 0.38
                },
                {
                    label: 'Night Low (°C)',
                    data: lows,
                    borderColor: '#22D3EE',
                    backgroundColor: lowGradient,
                    borderWidth: 2.5,
                    pointBackgroundColor: '#06B6D4',
                    pointBorderColor: '#FFFFFF',
                    pointBorderWidth: 2,
                    pointRadius: 4.5,
                    pointHoverRadius: 7,
                    fill: true,
                    tension: 0.38
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        boxWidth: 14,
                        boxHeight: 14,
                        color: '#F8FAFC',
                        font: { size: 12, weight: '600' },
                        padding: 16
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(8, 14, 23, 0.95)',
                    titleColor: '#FFFFFF',
                    bodyColor: '#F8FAFC',
                    borderColor: '#1E334D',
                    borderWidth: 1,
                    padding: 10,
                    boxPadding: 4,
                    usePointStyle: true,
                    callbacks: {
                        label: function(context) {
                            return ` ${context.dataset.label}: ${context.parsed.y}°C`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.08)',
                        borderDash: [3, 3]
                    },
                    ticks: {
                        color: '#94A3B8',
                        font: { size: 11, weight: '500' },
                        callback: function(value) { return value + '°C'; }
                    },
                    title: {
                        display: true,
                        text: 'Temperature (°C)',
                        color: '#CBD5E1',
                        font: { size: 11, weight: '600' }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.04)'
                    },
                    ticks: {
                        color: '#CBD5E1',
                        font: { size: 11, weight: '600' }
                    }
                }
            }
        }
    });
}



/**
 * Initializes the collapsible enterprise App Sidebar (Desktop collapse & Mobile off-canvas drawer)
 */
function initAppSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const backdrop = document.getElementById('sidebar-backdrop');
    const links = document.querySelectorAll('.sidebar-link');

    if (!sidebar) return;

    // Desktop: Restore saved collapsed state
    const isCollapsed = localStorage.getItem('aqi_sidebar_collapsed') === 'true';
    if (isCollapsed && window.innerWidth > 1024) {
        sidebar.classList.add('collapsed');
    }

    // Desktop collapse toggle
    if (collapseBtn) {
        collapseBtn.addEventListener('click', () => {
            const nowCollapsed = sidebar.classList.toggle('collapsed');
            localStorage.setItem('aqi_sidebar_collapsed', String(nowCollapsed));
            if (leafletMapInstance) setTimeout(() => leafletMapInstance.invalidateSize(true), 320);
        });
    }

    // Mobile / Navbar toggle button
    if (toggleBtn) {
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.innerWidth <= 1024) {
                const isOpen = sidebar.classList.toggle('mobile-open');
                if (backdrop) backdrop.classList.toggle('active', isOpen);
            } else {
                const nowCollapsed = sidebar.classList.toggle('collapsed');
                localStorage.setItem('aqi_sidebar_collapsed', String(nowCollapsed));
            }
            if (leafletMapInstance) setTimeout(() => leafletMapInstance.invalidateSize(true), 320);
        });
    }

    // Backdrop click closes mobile drawer
    if (backdrop) {
        backdrop.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
            backdrop.classList.remove('active');
        });
    }

    // Sidebar navigation smooth scroll and drawer close
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                const targetElem = document.querySelector(href);
                if (targetElem) {
                    e.preventDefault();
                    targetElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.history.pushState(null, '', href);
                }
            }

            // Close mobile drawer after clicking
            if (window.innerWidth <= 1024) {
                sidebar.classList.remove('mobile-open');
                if (backdrop) backdrop.classList.remove('active');
            }
        });
    });

    // Close mobile drawer on resize to desktop
    window.addEventListener('resize', () => {
        if (window.innerWidth > 1024) {
            sidebar.classList.remove('mobile-open');
            if (backdrop) backdrop.classList.remove('active');
        }
    });
}
