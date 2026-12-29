export function adminEnvironmentReady() {
  const url = process.env.DATABASE_URL;
  const databaseLooksConfigured = Boolean(
    url &&
      /^postgres(?:ql)?:\/\//i.test(url) &&
      !/USER:PASSWORD|HOST:|\/DATABASE(?:\?|$)/i.test(url),
  );
  return databaseLooksConfigured && !!sessionSecret();
}

export function sessionSecret() {
  const value = process.env.SESSION_SECRET;
  return value && value.trim().length >= 32 && !value.startsWith("replace-with-") ? value : null;
}

export function sessionKey() {
  const value = sessionSecret();
  if (!value) throw Error("Session configuration unavailable");
  return new TextEncoder().encode(value);
}
