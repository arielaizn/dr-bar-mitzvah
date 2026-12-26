// Sets the Convex environment variables needed for local sandbox development.
// Generates a fresh JWT keypair for Convex Auth. Secrets are written only to the Convex deployment, never to files.
import { generateKeyPair, exportPKCS8, exportJWK } from "jose";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8 = (await exportPKCS8(privateKey)).trimEnd().replace(/\n/g, " ");
const jwk = { use: "sig", alg: "RS256", ...(await exportJWK(publicKey)) };
const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
const set = (k, v) => execFileSync("npx", ["convex", "env", ...(process.env.CONVEX_PROD ? ["--prod"] : []), "set", "--", k, v], { stdio: ["ignore", "ignore", "inherit"], env: process.env });
set("JWT_PRIVATE_KEY", pkcs8);
set("JWKS", JSON.stringify({ keys: [jwk] }));
set("SITE_URL", siteUrl);
set("PUBLIC_SITE_URL", siteUrl);
set("PAYMENT_MODE", "sandbox");
set("PAYMENT_WEBHOOK_SECRET", randomBytes(24).toString("hex"));
set("NOTIFICATIONS_ENABLED", "false");
console.log("Convex env configured for sandbox at", siteUrl);
