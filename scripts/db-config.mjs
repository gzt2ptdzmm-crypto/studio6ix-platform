// Use the provider's PostgreSQL CA certificate when supplied, without weakening
// TLS verification. pg connection-string ssl options otherwise override ssl.ca.
export function databaseConfig(env=process.env) {
  const connectionString = env.DATABASE_URL;
  const ca=env.DATABASE_CA_CERT?.trim().replace(/\\n/g,"\n");
  if (!connectionString || !ca) return { connectionString };
  if (!ca.includes("-----BEGIN CERTIFICATE-----")) throw new Error("Invalid database CA certificate");
  const url=new URL(connectionString);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Invalid database URL scheme");
  for (const key of ["sslmode","sslcert","sslkey","sslrootcert","ssl"]) url.searchParams.delete(key);
  return {connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true}};
}
