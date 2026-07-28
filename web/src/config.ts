// Base URL of the bot's REST API (see bot/src/base/main/requests.ts).
// Override per environment via REACT_APP_API_URL in web/.env.
export const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:4000';
