import { test, expect } from "@playwright/test";
const email = "mira@example.com";
const name = "Mira Rao";
const attributes = [
  { Name: "email", Value: email },
  { Name: "name", Value: name },
];
const delivery = {
  CodeDeliveryDetails: {
    AttributeName: "email",
    DeliveryMedium: "EMAIL",
    Destination: "m***@e***",
  },
};
const now = Math.floor(Date.now() / 1000);
function jwt(use: string) {
  const part = (obj: object) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  return [
    part({ alg: "RS256" }),
    part({
      sub: "fixture-id",
      username: "fixture-id",
      "cognito:username": "fixture-id",
      token_use: use,
      iat: now,
      exp: now + 3600,
    }),
    "fixture",
  ].join(".");
}
test("Amplify email and password flow with intercepted AWS responses", async ({
  page,
}) => {
  const calls: string[] = [];
  let duplicate = false,
    attempt = 0,
    authorized = false;
  await page.route("https://**/*", async (route) => {
    const request = route.request();
    if (
      new URL(request.url()).hostname !== "cognito-idp.ap-south-1.amazonaws.com"
    )
      return route.abort();
    const action = request.headers()["x-amz-target"]?.split(".").pop() ?? "";
    const input = request.postDataJSON();
    calls.push(action);
    const reply = (json: object = {}) =>
      route.fulfill({ json, headers: { "Access-Control-Allow-Origin": "*" } });
    const reject = (type: string) =>
      route.fulfill({
        status: 400,
        json: { __type: type, message: type },
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    if (input.ClientId) expect(input.ClientId).toBe("testclient123");
    switch (action) {
      case "SignUp":
        expect(input.UserAttributes).toEqual(attributes);
        if (duplicate) return reject("UsernameExistsException");
        duplicate = true;
        return reply({
          ...delivery,
          UserConfirmed: false,
          UserSub: "fixture-id",
        });
      case "ResendConfirmationCode":
      case "ForgotPassword":
        return reply(delivery);
      case "ConfirmSignUp":
        return input.ConfirmationCode === "123456"
          ? reply()
          : reject("CodeMismatchException");
      case "InitiateAuth":
        attempt++;
        if (attempt === 1) return reject("NotAuthorizedException");
        if (attempt === 2) return reject("UserNotConfirmedException");
        if (attempt === 3) return reject("PasswordResetRequiredException");
        return reply({
          ChallengeName: "PASSWORD_VERIFIER",
          ChallengeParameters: {
            USERNAME: "fixture-id",
            USER_ID_FOR_SRP: "fixture-id",
            SRP_B: "abcde123",
            SALT: "ab12",
            SECRET_BLOCK: "YWJj",
          },
          Session: "fixture",
        });
      case "RespondToAuthChallenge":
        return reply({
          AuthenticationResult: {
            AccessToken: jwt("access"),
            IdToken: jwt("id"),
            RefreshToken: "fixture",
            ExpiresIn: 3600,
            TokenType: "Bearer",
          },
        });
      case "GetUser":
        return reply({ Username: "fixture-id", UserAttributes: attributes });
      case "ConfirmForgotPassword":
      case "ChangePassword":
      case "RevokeToken":
        return reply();
      default:
        return reject("UnsupportedOperationException");
    }
  });
  await page.route("**/api/**", (route) => {
    authorized =
      route.request().headers().authorization === "Bearer " + jwt("access");
    return route.fulfill({ json: [] });
  });
  const fill = (field: string, value: string) =>
    page.locator('[name="' + field + '"]').fill(value);
  const click = (label: string) =>
    page.getByRole("button", { name: label, exact: true }).first().click();
  const alert = (text: string) =>
    expect(page.getByRole("alert")).toContainText(text);
  async function register() {
    await page.goto("/register");
    await fill("name", name);
    await fill("email", email);
    await fill("password", "Example123!");
    await fill("confirm", "Example123!");
    await click("Create account");
  }
  await register();
  await expect(page).toHaveURL(/verify/);
  await fill("code", "111111");
  await click("Verify email");
  await alert("Incorrect verification code");
  await click("Resend code");
  await expect(page.getByText(/New code sent/)).toBeVisible();
  await fill("code", "123456");
  await click("Verify email");
  await expect(page).toHaveURL(/login/);
  await register();
  await alert("Email already registered");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);
  await fill("email", email);
  await fill("password", "Incorrect123!");
  await click("Login");
  await alert("Incorrect email or password");
  await fill("password", "Example123!");
  await click("Login");
  await expect(page).toHaveURL(/verify/);
  await page.goto("/login");
  await fill("email", email);
  await fill("password", "Example123!");
  await click("Login");
  await expect(page).toHaveURL(/forgot/);
  await click("Send reset code");
  await fill("code", "123456");
  await fill("password", "Changed123!");
  await fill("confirm", "Changed123!");
  await click("Reset password");
  await expect(page).toHaveURL(/login/);
  await fill("password", "Changed123!");
  await click("Login");
  await expect(page.getByText("Welcome, Mira")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Welcome, Mira")).toBeVisible();
  expect(authorized).toBe(true);
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.locator("[name=email]")).toHaveValue(email);
  await fill("old", "Changed123!");
  await fill("new", "Example123!");
  await click("Change password");
  await expect(page.getByText("Password updated")).toBeVisible();
  await click("Logout");
  await expect(page.getByText("Signed out", { exact: true })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);
  expect(calls).toEqual(
    expect.arrayContaining([
      "ResendConfirmationCode",
      "ConfirmSignUp",
      "GetUser",
      "ForgotPassword",
      "ConfirmForgotPassword",
      "ChangePassword",
    ]),
  );
});
