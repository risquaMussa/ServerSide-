const { app } = require("../app");
const { factory } = require("../utils/seed_db");
const faker = require("@faker-js/faker").fakerEN_US;
const get_chai = require("../utils/get_chai");
const User = require("../models/User");

describe("tests for registration, logon, and logoff", function () {
  //1: Get registration page and extract CSRF + cookie
  it("should get the registration page", async () => {
    const { expect, request } = await get_chai();
    const req = request.execute(app).get("/sessions/register").send();
    const res = await req;

    expect(res).to.have.status(200);
    expect(res.text).to.include("Register");

    // Extract CSRF token robustly (HTML sometimes minifies)
    const textNoLineEnd = res.text.replace(/\r?\n|\r/g, "");
    const match = textNoLineEnd.match(
      /name=['"]_csrf['"] value=['"]([^'"]+)['"]/
    );
    expect(match, "CSRF token not found in HTML").to.not.be.null;
    this.csrfToken = match[1];

    // Extract CSRF cookie
    const cookies = res.headers["set-cookie"] || [];
    this.csrfCookie = cookies.find(
      (c) => c.startsWith("csrfToken") || c.startsWith("XSRF-TOKEN")
    );
    expect(this.csrfCookie, "CSRF cookie missing").to.not.be.undefined;
  });

  // 2: Register user
  it("should register the user", async () => {
    const { expect, request } = await get_chai();
    this.password = faker.internet.password();
    this.user = await factory.build("user", { password: this.password });

    const dataToPost = {
      name: this.user.name,
      email: this.user.email,
      password: this.password,
      password1: this.password,
      _csrf: this.csrfToken,
    };

    const req = request
      .execute(app)
      .post("/sessions/register")
      .set("Cookie", this.csrfCookie)
      .set("content-type", "application/x-www-form-urlencoded")
      .send(dataToPost);
    const res = await req;

    expect(res).to.have.status(200);
    expect(res.text).to.include("The Jobs EJS Application");

    const newUser = await User.findOne({ email: this.user.email });
    expect(newUser, "User should exist in DB").to.not.be.null;
  });

  // 3: Log the user on
  it("should log the user on", async () => {
    const { expect, request } = await get_chai();

    const dataToPost = {
      email: this.user.email,
      password: this.password,
      _csrf: this.csrfToken,
    };

    const req = request
      .execute(app)
      .post("/sessions/logon")
      .set("Cookie", this.csrfCookie)
      .set("content-type", "application/x-www-form-urlencoded")
      .redirects(0)
      .send(dataToPost);
    const res = await req;

    expect(res).to.have.status(302);
    expect(res.headers.location).to.equal("/");

    // Save session cookie for logoff
    const cookies = res.headers["set-cookie"] || [];
    this.sessionCookie = cookies.find((el) => el.startsWith("connect.sid"));
    expect(this.sessionCookie, "Session cookie missing").to.not.be.undefined;
  });

  // 4: Log the user off
  it("should log the user off", async () => {
    const { expect, request } = await get_chai();

    const dataToPost = { _csrf: this.csrfToken };

    const req = request
      .execute(app)
      .post("/sessions/logoff")
      .set("Cookie", `${this.csrfCookie}; ${this.sessionCookie}`)
      .set("content-type", "application/x-www-form-urlencoded")
      .send(dataToPost);
    const res = await req;

    expect(res).to.have.status(200);
    expect(res.text).to.include("Register");
  });
});
