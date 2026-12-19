export function adminEnvironmentReady() {
  const url = process.env.DATABASE_URL;
  const secret = process.env.SESSION_SECRET;
  const databaseLooksConfigured = Boolean(
    url &&
      /^postgres(?:ql)?:\/\//i.test(url) &&
      !/USER:PASSWORD|HOST:|\/DATABASE(?:\?|$)/i.test(url),
  );
  const sessionSecretLooksConfigured = Boolean(
    secret && secret.length >= 32 && !secret.startsWith("replace-with-"),
  );
  return databaseLooksConfigured && sessionSecretLooksConfigured;
}
