"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.supabaseAuth = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const supabaseUrl = process.env.SUPABASE_URL;
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!supabaseUrl) {
    throw new Error("SUPABASE_URL is missing from environment variables");
}
if (!supabasePublishableKey) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY is missing from environment variables");
}
exports.supabaseAuth = (0, supabase_js_1.createClient)(supabaseUrl, supabasePublishableKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
});
