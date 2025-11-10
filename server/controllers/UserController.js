
//sign up new user

import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { generatetoken } from "../lib/util.js";
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
    const { fullName, email, password, bio } = req.body;

    try {
        console.log('Signup request body:', { fullName, email, hasPassword: !!password, bioProvided: !!bio });

        if (!fullName || !email || !password || !bio) {
            return res.status(400).json({ success: false, message: "missing details" });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log('Signup attempt for existing email:', email);
            return res.status(400).json({ success: false, message: "Account Already exists" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await User.create({
            fullName,
            email,
            password: hashedPassword,
            bio,
        });

        console.log('New user created:', { id: newUser._id.toString(), passwordLength: newUser.password?.length });

        const token = generatetoken(newUser._id);

        res.json({ success: true, userData: newUser, token, message: "Account created successfully" });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};



//controller to login a user
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log('Login request received for:', { email, hasPassword: !!password });
        const userData = await User.findOne({ email });

        // user must exist and have a stored password
        if (!userData || !userData.password) {
            console.log('Login attempt failed - user not found or missing password for:', email);
            return res.status(400).json({ success: false, message: "Invalid credentials" });
        }

        // ensure both values are strings before calling bcrypt.compare
        if (typeof password !== 'string' || typeof userData.password !== 'string') {
            console.log('Login attempt with invalid types:', { email, passwordType: typeof password, storedPasswordType: typeof userData.password });
            return res.status(400).json({ success: false, message: "Invalid credentials" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, userData.password);

        if (!isPasswordCorrect) {
            return res.status(400).json({ success: false, message: "Invalid credentials" });
        }

        const token = generatetoken(userData._id);

        res.json({ success: true, userData, token, message: "login successfully" });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

//controller to check if user is authenticated or not

export const checkAuth = (req, res) => {
    res.json({ success: true, user: req.user });
};


//updating user profile details
export const updateProfile = async (req, res) => {
    try {
        console.log("Update Profile Request received");
        const { profilePic, bio, fullName } = req.body;
        console.log("Request body:", { bio, fullName, hasProfilePic: !!profilePic });

        if (!req.user || !req.user._id) {
            console.log("No authenticated user found");
            return res.status(401).json({ success: false, message: "User not authenticated" });
        }

        const userId = req.user._id;
        console.log("Updating user:", userId);
        let updatedUser;

        if (!profilePic) {
            console.log("No profile picture provided, updating other fields only");
            updatedUser = await User.findByIdAndUpdate(
                userId, 
                { bio, fullName }, 
                { new: true }
            ).select("-password");
        } else {
            try {
                console.log("Uploading image to Cloudinary...");
                // Ensure the image data is properly formatted
                const base64Data = profilePic.includes('base64,') ? profilePic : `data:image/jpeg;base64,${profilePic}`;
                
                const upload = await cloudinary.uploader.upload(base64Data, {
                    folder: "chat-app-profiles",
                    resource_type: "auto",
                    allowed_formats: ['jpg', 'png', 'jpeg'],
                });
                
                console.log("Cloudinary upload successful:", upload.secure_url);

                updatedUser = await User.findByIdAndUpdate(
                    userId,
                    { 
                        profilePic: upload.secure_url, 
                        bio, 
                        fullName 
                    },
                    { new: true }
                ).select("-password");

                console.log("User updated with new profile picture");
            } catch (cloudinaryError) {
                console.error("Cloudinary error details:", cloudinaryError);
                return res.status(500).json({ 
                    success: false, 
                    message: "Error uploading profile picture",
                    error: cloudinaryError.message 
                });
            }
        }

        if (!updatedUser) {
            console.log("User not found after update attempt");
            return res.status(404).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        console.log("Profile update successful");
        res.json({ success: true, user: updatedUser });
    } catch (error) {
        console.error("Profile update error:", error);
        res.status(500).json({ 
            success: false, 
            message: error.message || "Error updating profile" 
        });
    }
};