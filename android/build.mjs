/**
 * Builds the Android app into public/vedic-astro.apk with the Android SDK's own
 * tools. Run: node android/build.mjs
 *
 * Needs JAVA_HOME (a JDK) and the Android SDK (ANDROID_HOME, or ~/Library/Android/sdk).
 * The signing key lives in android/signing/, which is never committed: keep a
 * copy of it, because an update must be signed with the same key.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import path from "node:path";

const VERSION = { code: 1, name: "1.0" };
const here = import.meta.dirname;
const sdk = process.env.ANDROID_HOME ?? path.join(homedir(), "Library/Android/sdk");
const java = process.env.JAVA_HOME;
if (!java) throw new Error("Set JAVA_HOME to a JDK.");
const tools = path.join(sdk, "build-tools", readdirSync(path.join(sdk, "build-tools")).sort().at(-1));
const androidJar = path.join(sdk, "platforms", readdirSync(path.join(sdk, "platforms")).sort().at(-1), "android.jar");
const env = { ...process.env, PATH: `${java}/bin:${process.env.PATH}` };
const run = (program, args) => execFileSync(program, args, { cwd: here, env, stdio: ["ignore", "pipe", "inherit"] }).toString();

const out = path.join(here, "build");
rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, "dex"), { recursive: true });

const signing = path.join(here, "signing");
const keystore = path.join(signing, "release.jks");
const password = path.join(signing, "password.txt");
if (!existsSync(keystore)) {
  mkdirSync(signing, { recursive: true });
  writeFileSync(password, randomBytes(24).toString("base64url"), { mode: 0o600 });
  run(`${java}/bin/keytool`, ["-genkeypair", "-keystore", keystore, "-alias", "vedicastro", "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
    "-storepass:file", password, "-keypass:file", password, "-dname", "CN=Vedic Astro"]);
}

run(`${tools}/aapt2`, ["compile", "--dir", "res", "-o", "build/res.zip"]);
run(`${tools}/aapt2`, ["link", "-o", "build/unaligned.apk", "-I", androidJar, "--manifest", "AndroidManifest.xml", "build/res.zip",
  "--min-sdk-version", "26", "--target-sdk-version", "35", "--version-code", String(VERSION.code), "--version-name", VERSION.name]);
run(`${java}/bin/javac`, ["-nowarn", "-source", "8", "-target", "8", "-bootclasspath", `${androidJar}:${tools}/core-lambda-stubs.jar`, "-d", "build/classes", "src/app/vedicastro/kundli/MainActivity.java"]);
const classes = readdirSync(path.join(out, "classes/app/vedicastro/kundli")).map((f) => `build/classes/app/vedicastro/kundli/${f}`);
run(`${tools}/d8`, ["--release", "--min-api", "26", "--lib", androidJar, "--output", "build/dex", ...classes]);
run("zip", ["-q", "-j", "build/unaligned.apk", "build/dex/classes.dex"]);
run(`${tools}/zipalign`, ["-f", "-p", "4", "build/unaligned.apk", "build/aligned.apk"]);
const apk = path.join(here, "../public/vedic-astro.apk");
run(`${tools}/apksigner`, ["sign", "--ks", keystore, "--ks-pass", `file:${password}`, "--v4-signing-enabled", "false", "--out", apk, "build/aligned.apk"]);

// Lets links to the site open straight in the app.
const certificate = run(`${tools}/apksigner`, ["verify", "--print-certs", apk]).match(/SHA-256 digest: ([0-9a-f]{64})/)[1];
mkdirSync(path.join(here, "../public/.well-known"), { recursive: true });
writeFileSync(path.join(here, "../public/.well-known/assetlinks.json"), JSON.stringify([{
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: "app.vedicastro.kundli", sha256_cert_fingerprints: [certificate.toUpperCase().match(/../g).join(":")] },
}], null, 2) + "\n");

console.log(`Built public/vedic-astro.apk (${(readFileSync(apk).length / 1024).toFixed(0)} KB), version ${VERSION.name}`);
console.log(run(`${tools}/aapt2`, ["dump", "badging", apk]).split("\n").filter((l) => /^(package|application-label:|sdkVersion|targetSdkVersion|uses-permission|launchable)/.test(l)).join("\n"));
