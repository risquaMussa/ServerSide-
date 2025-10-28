const { app } = require("../app");
const { factory, seed_db, testUserPassword } = require("../utils/seed_db");
const get_chai = require("../utils/get_chai");
const Job = require("../models/Job");

describe("Job CRUD Operations", function () {
  before(async function () {
    const { expect, request } = await get_chai();
    this.test_user = await seed_db();

    let req = request.execute(app).get("/sessions/logon").send();
    let res = await req;

    const textNoLineEnd = res.text.replaceAll("\n", "");
    this.csrfToken = /name="_csrf" value="(.+?)"/.exec(textNoLineEnd)[1];
    let cookies = res.headers["set-cookie"];
    this.csrfCookie = cookies.find(
      (el) => el.startsWith("csrfToken") || el.startsWith("XSRF-TOKEN")
    );

    const dataToPost = {
      email: this.test_user.email,
      password: testUserPassword,
      _csrf: this.csrfToken,
    };

    req = request
      .execute(app)
      .post("/sessions/logon")
      .set("Cookie", this.csrfCookie)
      .set("content-type", "application/x-www-form-urlencoded")
      .redirects(0)
      .send(dataToPost);
    res = await req;
    cookies = res.headers["set-cookie"];
    this.sessionCookie = cookies.find((el) => el.startsWith("connect.sid"));

    expect(this.csrfToken).to.not.be.undefined;
    expect(this.sessionCookie).to.not.be.undefined;
    expect(this.csrfCookie).to.not.be.undefined;
  });

  it("should get job list (20 entries)", async function () {
    const { expect, request } = await get_chai();
    const req = request
      .execute(app)
      .get("/jobs")
      .set("Cookie", `${this.sessionCookie}; ${this.csrfCookie}`);
    const res = await req;

    expect(res).to.have.status(200);

    const pageParts = res.text.split("<tr>");
    expect(pageParts.length).to.be.greaterThanOrEqual(21);
    expect(pageParts.length).to.be.lessThanOrEqual(23);
  });

  it("should add a new job entry", async function () {
    const { expect, request } = await get_chai();

    let req = request
      .execute(app)
      .get("/jobs")
      .set("Cookie", `${this.sessionCookie}; ${this.csrfCookie}`);
    let res = await req;

    const textNoLineEnd = res.text.replaceAll("\n", "");
    const csrfMatch = /name="_csrf" value="(.+?)"/.exec(textNoLineEnd);
    const csrfToken = csrfMatch ? csrfMatch[1] : this.csrfToken;

    const fakeJob = await factory.build("job");
    const dataToPost = {
      company: fakeJob.company,
      position: fakeJob.position,
      status: fakeJob.status,
      _csrf: csrfToken,
    };

    req = request
      .execute(app)
      .post("/jobs/add")
      .set("Cookie", `${this.sessionCookie}; ${this.csrfCookie}`)
      .set("content-type", "application/x-www-form-urlencoded")
      .send(dataToPost);
    res = await req;

    expect(res).to.have.status(200);

    const jobs = await Job.find({ createdBy: this.test_user._id });
    expect(jobs.length).to.equal(21);
  });
});
