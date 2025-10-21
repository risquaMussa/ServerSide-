const Job = require("../models/Job");
const parseVErr = require("../utils/parseValidationErr");

const showJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ createdBy: req.user._id });
    res.render("jobs", { jobs });
  } catch (e) {
    next(e);
  }
};

const showNewForm = (req, res) => {
  res.render("job", { job: null });
};

const createJob = async (req, res, next) => {
  try {
    await Job.create({ ...req.body, createdBy: req.user._id });
    req.flash("info", "Job added.");
    res.redirect("/jobs");
  } catch (e) {
    if (e.name === "ValidationError") parseVErr(e, req);
    res.redirect("/jobs/new");
  }
};

const showEditForm = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });
    if (!job) {
      req.flash("error", "Job not found.");
      return res.redirect("/jobs");
    }
    res.render("job", { job });
  } catch (e) {
    next(e);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!job) {
      req.flash("error", "Job not found or unauthorized.");
      return res.redirect("/jobs");
    }
    req.flash("info", "Job updated.");
    res.redirect("/jobs");
  } catch (e) {
    next(e);
  }
};

const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id,
    });
    if (!job) req.flash("error", "Job not found.");
    else req.flash("info", "Job deleted.");
    res.redirect("/jobs");
  } catch (e) {
    next(e);
  }
};

module.exports = {
  showJobs,
  showNewForm,
  createJob,
  showEditForm,
  updateJob,
  deleteJob,
};
