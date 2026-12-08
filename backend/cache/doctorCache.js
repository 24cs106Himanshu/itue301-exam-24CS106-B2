const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// In-memory cache with 60-second TTL for GET /api/v1/doctors
const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = { doctorCache, DOCTORS_CACHE_KEY };
