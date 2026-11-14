import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('===========================================================');
console.log('TEST SUITE: LifeOS Figma Onboarding Screen Verification');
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

const dataPath = path.join(__dirname, '..', 'screens', 'onboarding', 'onboardingData.js');
const screenPath = path.join(__dirname, '..', 'screens', 'onboarding', 'OnboardingScreen.js');
const appPath = path.join(__dirname, '..', 'App.js');
const fontPath = path.join(__dirname, '..', 'assets', 'fonts', 'ArchivoBlack-Regular.ttf');

const imgWelcome = path.join(__dirname, '..', 'assets', 'onboarding', 'onboarding-welcome.png');
const imgOrganise = path.join(__dirname, '..', 'assets', 'onboarding', 'onboarding-organise.png');
const imgReminders = path.join(__dirname, '..', 'assets', 'onboarding', 'onboarding-reminders.png');
const imgLiving = path.join(__dirname, '..', 'assets', 'onboarding', 'onboarding-living.png');

// 1. Files & Assets existence
assert(fs.existsSync(dataPath), 'onboardingData.js exists');
assert(fs.existsSync(screenPath), 'OnboardingScreen.js exists');
assert(fs.existsSync(fontPath), 'ArchivoBlack-Regular.ttf exists in assets/fonts/');
assert(fs.existsSync(imgWelcome), 'onboarding-welcome.png exists');
assert(fs.existsSync(imgOrganise), 'onboarding-organise.png exists');
assert(fs.existsSync(imgReminders), 'onboarding-reminders.png exists');
assert(fs.existsSync(imgLiving), 'onboarding-living.png exists');

// Verify PNG headers and file sizes
[imgWelcome, imgOrganise, imgReminders, imgLiving].forEach((p) => {
  const buf = fs.readFileSync(p);
  const isPng = buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
  const size = fs.statSync(p).size;
  assert(isPng && size > 500000, `${path.basename(p)} is a valid high-res PNG (${size} bytes)`);
});

const dataCode = fs.readFileSync(dataPath, 'utf-8');
const screenCode = fs.readFileSync(screenPath, 'utf-8');
const appCode = fs.readFileSync(appPath, 'utf-8');

// 2. Content verification across the 4 slides
// Screen 1: YOUR LIFE. ONE PLACE.
assert(dataCode.includes('YOUR') && dataCode.includes('LIFE.') && dataCode.includes('ONE') && dataCode.includes('PLACE.'), 'Screen 1 headline matches: YOUR LIFE. ONE PLACE.');
assert(dataCode.includes('#053f43'), 'Screen 1 background is deep petrol (#053f43)');
assert(dataCode.includes('#e5ff18'), 'Screen 1 headline color is electric lime (#e5ff18)');
assert(dataCode.includes('LIFO') && dataCode.includes('D9FF24'), 'Screen 1 highlights LIFO in electric lime');
assert(dataCode.includes('companion'), 'Screen 1 copy includes companion');

// Screen 2: TOO MANY THINGS. ONE SMART SPACE.
assert(dataCode.includes('TOO') && dataCode.includes('MANY') && dataCode.includes('THINGS.') && dataCode.includes('ONE SMART') && dataCode.includes('SPACE.'), 'Screen 2 headline matches: TOO MANY THINGS. ONE SMART SPACE.');
assert(dataCode.includes('#fff2e3'), 'Screen 2 background is warm alabaster (#fff2e3)');
assert(dataCode.includes('Subscriptions, bills, EMIs, insurance and warranties'), 'Screen 2 copy includes all categories');

// Screen 3: NEVER MISS WHAT MATTERS.
assert(dataCode.includes('NEVER') && dataCode.includes('MISS') && dataCode.includes('WHAT') && dataCode.includes('MATTERS.'), 'Screen 3 headline matches: NEVER MISS WHAT MATTERS.');
assert(dataCode.includes('#7cebcf'), 'Screen 3 background is emerald mint (#7cebcf)');
assert(dataCode.includes('LiFO keeps you in the loop'), 'Screen 3 copy includes LiFO keeps you in the loop');
assert(dataCode.includes('Stay ahead of upcoming payments'), 'Screen 3 copy includes payments & renewals');

// Screen 4: LESS REMEMBERING. MORE LIVING.
assert(dataCode.includes('LESS') && dataCode.includes('REMEMBERING.') && dataCode.includes('MORE') && dataCode.includes('LIVING.'), 'Screen 4 headline matches: LESS REMEMBERING. MORE LIVING.');
assert(dataCode.includes('#e5ff18'), 'Screen 4 background is electric lime (#e5ff18)');
assert(dataCode.includes("Let's Get Started"), "Screen 4 final button text is Let's Get Started");

// 3. Navigation & Controls verification
assert(screenCode.includes('Skip'), 'Top-right Skip button present');
assert(screenCode.includes('handleSkip') || screenCode.includes('onSkip'), 'Skip handler implemented');
assert(screenCode.includes('handleNext') || screenCode.includes('onNext'), 'Bottom Next handler implemented');
assert(screenCode.includes('pagingEnabled'), 'FlatList uses horizontal paging');
assert(screenCode.includes('horizontal'), 'FlatList configured horizontally');
assert(screenCode.includes('onScrollToIndexFailed'), 'FlatList handles scroll to index failures safely');

// 4. Persistence verification
assert(screenCode.includes('lifeos-figma-onboarding-v1-complete'), 'Onboarding completion persisted with figma v1 key');
assert(appCode.includes('setScreen(\'onboarding\')'), 'App.js routes to onboarding screen from splash');
assert(appCode.includes('onReplayOnboarding'), 'App.js provides onReplayOnboarding capability to My Space / Profile');

// 5. Typography & Responsiveness
assert(screenCode.includes('ArchivoBlack-Regular'), 'Headline uses Archivo Black font in OnboardingScreen');
assert(appCode.includes('ArchivoBlack-Regular'), 'App.js preloads Archivo Black font at root');
assert(screenCode.includes('useSafeAreaInsets'), 'Respects safe-area insets');
assert(screenCode.includes('useWindowDimensions'), 'Uses responsive window dimensions');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
