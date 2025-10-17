const express = require("express");
require("express-async-errors");
require("dotenv").config();

const app = express();

// Body parser for form posts
app.use(require("body-parser").urlencoded({ extended: true }));

// view engine
app.set("view engine", "ejs");

// session + Mongo session store
const session = require("express-session");
const MongoDBStore = require("connect-mongodb-session")(session);
const url = process.env.MONGO_URI;

const store = new MongoDBStore({
  uri: url,
  collection: "mySessions",
});
store.on("error", function (error) {
  console.log("Session store error:", error);
});

const sessionParms = {
  secret: process.env.SESSION_SECRET || "fallbacksecret",
  resave: true,
  saveUninitialized: true,
  store: store,
  cookie: { secure: false, sameSite: "strict" },
};

if (app.get("env") === "production") {
  app.set("trust proxy", 1); // trust first proxy
  sessionParms.cookie.secure = true; // serve secure cookies over HTTPS
}

app.use(session(sessionParms));

// flash (depends on sessions)
app.use(require("connect-flash")());

// set res.locals for templates (flash + user info placeholder)
app.use((req, res, next) => {
  res.locals.info = req.flash("info");
  res.locals.errors = req.flash("error");
  // if you later add passport, set res.locals.user = req.user;
  res.locals.currentUser =
    req.session && req.session.user ? req.session.user : null;
  next();
});

// Secret word route using session storage
app.get("/secretWord", (req, res) => {
  if (!req.session.secretWord) {
    req.session.secretWord = "syzygy";
  }
  res.render("secretWord", { secretWord: req.session.secretWord });
});

app.post("/secretWord", (req, res) => {
  // simple validation example from assignment
  const newWord = (req.body.secretWord || "").trim();
  if (newWord.toUpperCase().startsWith("P")) {
    req.flash("error", "That word won't work!");
    req.flash("error", "You can't use words that start with p.");
  } else {
    req.session.secretWord = newWord;
    req.flash("info", "The secret word was changed.");
  }
  res.redirect("/secretWord");
});

// 404 handler
app.use((req, res) => {
  res.status(404).send(`That page (${req.url}) was not found.`);
});

// global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(err.message || "Something went wrong");
});

const port = process.env.PORT || 3000;
const start = async () => {
  try {
    app.listen(port, () => console.log(`Server listening on port ${port}...`));
  } catch (error) {
    console.error(error);
  }
};

start();
