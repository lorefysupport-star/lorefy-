import { readFileSync, writeFileSync } from 'node:fs';

// Capacitor shares one config with iOS. Only the generated Android config
// needs the Play application ID, which differs from the OAuth URL scheme.
if (process.env.CAPACITOR_PLATFORM_NAME === 'android') {
  const gradle = readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
  const appId = gradle.match(/^\s*applicationId\s+"([^"]+)"/m)?.[1];
  if (!appId) throw new Error('Android applicationId missing in Gradle');
  const file = new URL('../android/app/src/main/assets/capacitor.config.json', import.meta.url);
  const config = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...config, appId }, null, '\t') + '\n');

  // Android builds can ship independently of the shared iOS web bundle.
  const versionCode = gradle.match(/^\s*versionCode\s+(\d+)/m)?.[1];
  const runtimeFile = new URL('../android/app/src/main/assets/public/config/lorefy-runtime.js', import.meta.url);
  const script = readFileSync(runtimeFile, 'utf8');
  const pattern = /"buildNumber":"\d+"/;
  if (!versionCode || !pattern.test(script)) throw new Error('Cannot align Android runtime build number');
  writeFileSync(runtimeFile, script.replace(pattern, '"buildNumber":"' + versionCode + '"'));
}
