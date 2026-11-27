// Credentials are read from environment variables only. The previously committed
// test-data/loginData.json fallback has been removed: it leaked QA credentials in
// the public repository history. The authorized administrator must rotate the
// QA account password and supply TEST_USER_EMAIL / TEST_USER_PASSWORD via a
// secure channel (CI secrets, a gitignored .env, or a local credentials file).

function getCredentials() {
  const required = ["TEST_USER_EMAIL", "TEST_USER_PASSWORD"];

  const missing = required.filter((name) => {
    const value = process.env[name];
    return value === undefined || value === null || value === "";
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required credential environment variable(s): ${missing.join(", ")}. ` +
        "Set them via your platform's secure secret store (e.g. GitHub Actions " +
        "repository secrets) or a gitignored .env file. Do not commit credentials."
    );
  }

  return {
    email: process.env.TEST_USER_EMAIL,
    password: process.env.TEST_USER_PASSWORD,
  };
}

// Validation is deferred to property access so that merely requiring this
// module (for example during `playwright test --list` discovery, which loads
// every spec file) does not require credentials to be configured. The error
// is thrown exactly where credentials are actually read.
const credentials = {};

Object.defineProperties(credentials, {
  email: { get: () => getCredentials().email },
  password: { get: () => getCredentials().password },
});

module.exports = credentials;
