// Replace this file with the logic for handling incoming requests and returning responses to the client

// controllers/authController.js
const User = require("../models/UserModel");
const { generateToken, attachTokenToCookie } = require("../helpers/jwt");


const home = {
    get: (req, res) => {
        res.render("home");
    }
};

const signup = {
  get: (req, res) => {
    res.render("signup");
  },
  post: async (req, res, next) => {
    try {
      const { username, password } = req.body;

      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res.status(409).render("signup", { error: "Username already exists", username });
      }

      const newUser = new User({ username, password });
      await newUser.save();
      return res.redirect("/login");
     
    } catch (error) {

      if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message });
      }

       return res.status(500).json({ error: "Internal server error" });
    }
  }
};

const login = {
  get: (req, res) => {
    res.render("login");
  },
  post: async (req, res, next) => {
    try {
      const { username, password } = req.body;
      const user = await User.findOne({ username });
      const userPassword = user ? await user.isValidPassword(password) : false;

      if (!user || !userPassword) {
        // Render login page with error on failure
        return res.status(401).render("login", { error: "Invalid username or password" });
      }

      // Login successful
      const token = generateToken(user);
      attachTokenToCookie(res, token);

      // Redirect instead of sending JSON
      return res.redirect("/dogs"); // or wherever your post-login page is
    } catch (error) {
      next(error);
    }
  }
};


module.exports = { home, signup, login };
