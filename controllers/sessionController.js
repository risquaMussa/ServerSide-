const User = require("../models/User");

const parseVErr = require("../utils/parseValidationErr");

const registerShow = (req, res) => res.render("register");

const registerDo = async (req, res, next) => {
  if (req.body.password !== req.body.password1) {
    req.flash("error", "Passwords do not match.");
    return res.render("register", { errors: req.flash("error") });
  }

  try {
    await User.create(req.body);
    //res.redirect("/");
    res.status(201).json({
      message: "User registered successfully",
      user: { email: req.body.email },
    });
  } catch (e) {
    if (e.constructor.name === "ValidationError") parseVErr(e, req);
    else if (e.name === "MongoServerError" && e.code === 11000)
      req.flash("error", "Email already registered.");
    else return next(e);
    res.render("register", { errors: req.flash("error") });
  }
};

const logoff = (req, res) => {
  req.session.destroy(() => res.redirect("/"));
};

const logonShow = (req, res) => {
  if (req.user) return res.redirect("/");
  res.render("logon");
};

module.exports = { registerShow, registerDo, logoff, logonShow };
