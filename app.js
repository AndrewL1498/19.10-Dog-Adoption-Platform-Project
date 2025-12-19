

const express = require('express');
const authRoutes = require('./routes/authRoutes');
const { connectDb } = require('./db');
const cookieParser = require('cookie-parser');
const dogRoutes = require('./routes/dogRoutes');
const ExpressError = require('./helpers/expressError');
const cors = require("cors");


const app = express();
const corsOptions = {
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
};
app.use(cors(corsOptions)); // Enable CORS for all routes

// Middleware
app.use(express.json()); //middleware to parse incoming JSON requests
app.use(express.urlencoded({ extended: true })); // url encoded parses incoming form submissions. extended: true allows for nested objects
app.use(cookieParser()); //middleware to parse cookies from incoming requests
app.use(express.static('public')); // Serve static files from the "public" directory

// Middleware to attach logged-in user to req and res.locals
// app.use(async (req, res, next) => {
//   const token = req.cookies.token;
//   if (token) {
//     try {
//       const payload = jwt.verify(token, process.env.JWT_SECRET);
//       req.user = await User.findById(payload.id); // full user object
//     } catch (err) {
//       req.user = null;
//     }
//   } else {
//     req.user = null;
//   }
//   res.locals.user = req.user; // now every EJS template can access "user"
//   next();
// });

// Optional: for EJS rendering
app.set('view engine', 'ejs'); //Tells Express: when you call res.render("something"), look for an .ejs file and process it through the EJS template engine. says to use the ejs as the view engine
app.set('views', `${__dirname}/views`); // the first argument views is the name of the setting we are configuring, the second argument is the path to the views directory

app.use('/', authRoutes);
app.use('/dogs', dogRoutes);

app.use((req, res, next) => { // Only runs if no route matched
  const err = new ExpressError("Not Found", 404);
  return next(err);
});

// General error handler
app.use((err, req, res, next) => { //runs whenever next is called with an error
  // If it's a validation error from Mongoose, convert it to 400
  if (err.name === "ValidationError") err.status = 400;

  res.status(err.status || 500);

  // You can choose JSON or HTML response depending on your API vs EJS usage
  if (req.originalUrl.startsWith("/dogs")) {
    // EJS rendering
    return res.render("error", { error: err });
  } else {
    // JSON API
    return res.json({
      error: err,
      message: err.message
    });
  }
});

module.exports = app;