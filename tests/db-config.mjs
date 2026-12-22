import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseConfig } from "../scripts/db-config.mjs";
test("custom managed CA preserves TLS verification and overrides URL flags",()=>{
  const cfg=databaseConfig({DATABASE_URL:"postgresql://user:secret@db.example:25060/db?sslmode=require&application_name=studio",DATABASE_CA_CERT:"-----BEGIN CERTIFICATE-----\\nfixture\\n-----END CERTIFICATE-----"});
  const url=new URL(cfg.connectionString);
  assert.equal(url.searchParams.has("sslmode"),false);
  assert.equal(url.searchParams.get("application_name"),"studio");
  assert.equal(cfg.ssl.rejectUnauthorized,true);
  assert.match(cfg.ssl.ca,/\nfixture\n/);
});
test("local connection remains unchanged without custom CA",()=>{
  const url="postgresql://localhost/test";
  assert.deepEqual(databaseConfig({DATABASE_URL:url}),{connectionString:url});
});
