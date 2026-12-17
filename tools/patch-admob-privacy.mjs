import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// The Capacitor plugin prints the server-side verification ID and custom data
// in production. Keep the assignments to Google intact, without diagnostic PII.
export function patchAdMobLogs(source) {
  const patched = source.replace(/^[ \t]*NSLog\("Sending (?:UserId|Custom Data): [^\n]* to SSV callback"\)\r?\n?/gm, '');
  if (!patched.includes('ssvOptions.userIdentifier = userId') ||
      !patched.includes('ssvOptions.customRewardText = customData') ||
      /(?:NSLog|print)\(.*(?:userId|customData)/i.test(patched)) {
    throw new Error('AdMob verification source changed. Inspect logging before shipping.');
  }
  return patched;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const path of ['Rewarded/AdRewardExecutor.swift', 'RewardedInterstitial/AdRewardInterstitialExecutor.swift']) {
    const url = new URL('../node_modules/@capacitor-community/admob/ios/Sources/AdMobPlugin/' + path, import.meta.url);
    const source = await readFile(url, 'utf8');
    const patched = patchAdMobLogs(source);
    if (patched !== source) await writeFile(url, patched);
  }
  console.log('AdMob reward logging guards verified.');
}
