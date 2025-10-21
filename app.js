const flash = require("connect-flash");
const express = require("express");
require("express-async-errors");
const cookieParser = require("cookie-parser");
const csrf = require("csurf");
const helmet = require("helmet");
const xss = require("xss-clean");
const rateLimit = require("express-rate-limit");
require("dotenv").config();
const app = express();

// Middleware
app.use(helmet());
app.use(xss());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
  })
);

const auth = require("./middleware/auth");
const secretWordRouter = require("./routes/secretWord");
const sessionRoutes = require("./routes/sessionRoutes");
const storeLocals = require("./middleware/storeLocals");
const bodyParser = require("body-parser");
const session = require("express-session");
const MongoDBStore = require("connect-mongodb-session")(session);
const passport = require("passport");
const passportInit = require("./passport/passportInit");
const jobs = require("./routes/jobs");

// Body parser for form posts
app.use(bodyParser.urlencoded({ extended: true }));

// View engine
app.set("view engine", "ejs");

// MongoDB session store
const store = new MongoDBStore({
  uri: process.env.MONGO_URI,
  collection: "mySessions",
});
store.on("error", (error) => {
  console.log("Session store error:", error);
});

// Session configuration
const sessionParams = {
  secret: process.env.SESSION_SECRET || "fallbacksecret",
  resave: true,
  saveUninitialized: true,
  store: store,
  cookie: { secure: false, sameSite: "strict" },
};

// Production settings
if (app.get("env") === "production") {
  app.set("trust proxy", 1);
  sessionParams.cookie.secure = true;
}

app.use(session(sessionParams));

// Flash messages
app.use(flash());

// Initialize Passport
passportInit();
app.use(passport.initialize());
app.use(passport.session());

// Store locals for templates (flash + user)
app.use(storeLocals);

// CSRF protection
app.use(cookieParser());
if (process.env.NODE_ENV !== "development_api") {
  app.use(csrf({ cookie: true }));
}

//make CSRF token available in templates
app.use((req, res, next) => {
  res.locals._csrf = req.csrfToken();
  next();
});

// Routes
app.get("/", (req, res) => res.render("index"));
app.use("/sessions", sessionRoutes);
app.use("/jobs", auth, jobs);
app.use("/secretWord", auth, secretWordRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).send(`That page (${req.url}) was not found.`);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(err.message || "Something went wrong");
});

// Start server with MongoDB connection
const port = process.env.PORT || 3000;
const start = async () => {
  try {
    await require("./db/connect")(process.env.MONGO_URI);
    app.listen(port, () => console.log(`Server listening on port ${port}...`));
  } catch (error) {
    console.error("Failed to start server:", error);
  }
};

start();
