const puppeteer = require("puppeteer");
require("../app");
const { seed_db, testUserPassword } = require("../utils/seed_db");
const Job = require("../models/Job");

let testUser = null;
let page = null;
let browser = null;

describe("jobs-ejs puppeteer test", function () {
  before(async function () {
    this.timeout(10000);
    browser = await puppeteer.launch({
      headless: false,
      slowMo: 100,
    });
    page = await browser.newPage();
    await page.goto("http://localhost:3000");
  });

  after(async function () {
    this.timeout(5000);
    await browser.close();
  });

  describe("go to site", function () {
    it("should load the homepage", async function () {
      const title = await page.title();
      console.log("Page Title:", title);
    });
  });

  describe("logon sequence", function () {
    this.timeout(20000);

    it("navigates to the logon page", async function () {
      const logonLink = await page.waitForSelector(
        "a ::-p-text(Click this link to logon)"
      );
      await logonLink.click();
      await page.waitForNavigation();
      await page.waitForSelector('input[name="email"]');
    });

    it("fills out and submits the logon form", async function () {
      testUser = await seed_db();

      const email = await page.$('input[name="email"]');
      const password = await page.$('input[name="password"]');
      const submitBtn = await page.waitForSelector("button ::-p-text(Logon)");

      await email.type(testUser.email);
      await password.type(testUserPassword);
      await submitBtn.click();

      await page.waitForNavigation();
      await page.waitForSelector(`p ::-p-text(${testUser.name} is logged on.)`);
      console.log("Logged in successfully!");
    });
  });

  // --- STEP 3: Job Operations ---
  describe("puppeteer job operations", function () {
    this.timeout(30000);

    it("should display the jobs list with 20 entries", async function () {
      const jobsLink = await page.waitForSelector('a[href="/jobs"]');
      await jobsLink.click();
      await page.waitForNavigation();

      const html = await page.content();
      const rows = html.split("<tr>").length - 1;
      console.log("Number of table rows:", rows);
      const { expect } = await import("chai");
      expect(rows).to.equal(20);
    });

    it("should open the Add Job form", async function () {
      const addButton = await page.waitForSelector("a ::-p-text(Add A Job)");
      await addButton.click();
      await page.waitForNavigation();

      const companyField = await page.waitForSelector('input[name="company"]');
      const positionField = await page.waitForSelector(
        'input[name="position"]'
      );
      const submitButton = await page.waitForSelector("button ::-p-text(Add)");
      const { expect } = await import("chai");
      expect(companyField).to.not.be.null;
      expect(positionField).to.not.be.null;
      expect(submitButton).to.not.be.null;
    });

    it("should add a new job and verify in DB", async function () {
      const { expect } = await import("chai");

      const company = "TestCorp " + Date.now();
      const position = "QA Engineer";

      await page.type('input[name="company"]', company);
      await page.type('input[name="position"]', position);

      const addBtn = await page.waitForSelector("button ::-p-text(Add)");
      await addBtn.click();
      await page.waitForNavigation();

      const flashText = await page.evaluate(() => document.body.innerText);
      expect(flashText).to.include("Job added");

      const jobs = await Job.find({ createdBy: testUser._id });
      const latestJob = jobs[jobs.length - 1];
      expect(latestJob.company).to.equal(company);
      expect(latestJob.position).to.equal(position);

      console.log("New job added and verified in database!");
    });
  });
});
