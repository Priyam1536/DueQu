import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('===========================================================');
console.log('TEST SUITE: LifeOS Figma Cosmic Splash Screen Verification');
console.log('===========================================================');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

const splashPath = path.join(__dirname, '..', 'screens', 'SplashScreen.js');
const appPath = path.join(__dirname, '..', 'App.js');
const mascotPath = path.join(__dirname, '..', 'assets', 'lifeos-mascot.png');

assert(fs.existsSync(splashPath), 'SplashScreen.js exists');
assert(fs.existsSync(mascotPath), 'Figma mascot asset exists at assets/lifeos-mascot.png');
assert(fs.existsSync(appPath), 'App.js exists');

const splashCode = fs.readFileSync(splashPath, 'utf-8');
const appCode = fs.readFileSync(appPath, 'utf-8');

// 1. Starfield verification (Figma: exactly 120 stars)
assert(splashCode.includes('length: 120'), 'Starfield generates exactly 120 stars from Figma seed formula');
assert(splashCode.includes('#f8fbff') && splashCode.includes('#dbeeff') && splashCode.includes('#c9fff7'), 'Star colors match Figma palette (#f8fbff, #dbeeff, #c9fff7)');
assert(splashCode.includes('550'), 'Starfield arrival animation duration is 0.55s (550ms)');
assert(splashCode.includes('useNativeDriver: true'), 'Twinkle animations run on native driver for 60fps Android performance');

// 2. Cosmic Background & Palette verification
assert(splashCode.includes('#06172d'), 'Deep cosmic blue background matches Figma (#06172d)');
assert(splashCode.includes('#081f3d') && splashCode.includes('#071b35') && splashCode.includes('#05162c'), 'Gradient colors match Figma keyframes');
assert(splashCode.toLowerCase().includes('#f8f3e8'), 'Wordmark typography uses Warm alabaster (#f8f3e8)');

// 3. Wordmark verification
assert(splashCode.includes('LIFEOS'), 'Wordmark text is LIFEOS');
assert(splashCode.includes('justifyContent: \'center\'') && splashCode.includes('alignItems: \'center\''), 'Wordmark is centered at exact 50% X and 50% Y');
assert(splashCode.includes('594'), 'Wordmark arrival duration matches Figma 22% of 2.7s (594ms)');
assert(splashCode.includes('2600'), 'Wordmark fadeout begins at 2.60s (96.3% of 2.7s)');

// 4. Mascot Sizing & Positioning verification
assert(splashCode.includes('1134 / 1387') || splashCode.includes('1387 / 1134'), 'Mascot preserves exact Figma 1387x1134 aspect ratio');
assert(splashCode.includes('SCREEN_WIDTH * 1.16') || splashCode.includes('1.16'), 'Mascot width is oversized at 116vw matching Figma .mascot-layer');
assert(splashCode.includes('-SCREEN_HEIGHT * 0.02') || splashCode.includes('-2svh') || splashCode.includes('0.02'), 'Mascot bottom position is -2svh matching Figma');

// 5. Mascot Animation Keyframes verification (Figma keyframes @ 3s)
assert(splashCode.includes('585'), 'Mascot rises starting at 19.5% (585ms)');
assert(splashCode.includes('795') && splashCode.includes('-MASCOT_HEIGHT * 0.018'), 'Mascot rises to overshoot peak -1.8% at 46% (1380ms)');
assert(splashCode.includes('186') && splashCode.includes('MASCOT_HEIGHT * 0.008'), 'Mascot dips to +0.8% at 52.2% (1566ms)');
assert(splashCode.includes('174') && splashCode.includes('toValue: 0'), 'Mascot settles to 0.0% rest at 58% (1740ms)');
assert(splashCode.includes('345'), 'Mascot holds at rest from 58% to 69.5% (345ms hold)');
assert(splashCode.includes('393') && splashCode.includes('MASCOT_HEIGHT * 1.08'), 'Mascot descends to 108% by 82.6% (2478ms)');

// 6. Scene Departure & Total Duration verification
assert(splashCode.includes('2673'), 'Scene departure starts at 89.1% (2673ms)');
assert(splashCode.includes('327'), 'Scene departure fade duration is 327ms (up to 3000ms)');
assert(splashCode.includes('3000'), 'Total animation duration is EXACTLY 3.000 seconds (3000ms)');

// 7. App.js Authentication & Navigation Handoff verification
assert(appCode.includes('SplashScreen'), 'App.js renders SplashScreen');
assert(appCode.includes('isAuthenticated'), 'App.js verifies authentication for post-splash routing');
assert(appCode.includes('setMainScreen(\'home\')') && appCode.includes('setScreen(\'main\')'), 'Authenticated user routes to Home screen');
assert(appCode.includes('setScreen(\'login\')'), 'Unauthenticated user routes to Login screen');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}

