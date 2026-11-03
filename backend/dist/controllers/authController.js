"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const supabaseAuth_1 = require("../config/supabaseAuth");
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const allowedFields = new Set(["name", "email", "password"]);
        const unexpectedFields = Object.keys(req.body ?? {}).filter((field) => !allowedFields.has(field));
        if (unexpectedFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Request contains unsupported fields",
                fields: unexpectedFields,
            });
        }
        if (typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }
        if (name.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must not exceed 100 characters",
            });
        }
        if (email.trim().length > 254) {
            return res.status(400).json({
                success: false,
                message: "Email must not exceed 254 characters",
            });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }
        if (typeof password !== "string" ||
            password.length < 8 ||
            password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 128 characters",
            });
        }
        const { data, error } = await supabaseAuth_1.supabaseAuth.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: {
                data: {
                    name: name.trim(),
                },
            },
        });
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        return res.status(201).json({
            success: true,
            message: "Registration successful",
            user: data.user,
            session: data.session,
        });
    }
    catch (error) {
        console.error("Register error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.register = register;
// Login Api
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }
        if (email.trim().length > 254) {
            return res.status(400).json({
                success: false,
                message: "Email must not exceed 254 characters",
            });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }
        if (password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must not exceed 128 characters",
            });
        }
        const { data, error } = await supabaseAuth_1.supabaseAuth.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
        });
        if (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: data.user,
            session: data.session,
        });
    }
    catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.login = login;
