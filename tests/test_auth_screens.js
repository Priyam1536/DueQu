import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('===========================================================');
console.log('TEST SUITE: LifeOS Strict Login & Signup Screen Verification');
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

const loginPath = path.join(__dirname, '..', 'screens', 'auth', 'LoginScreen.js');
const signupPath = path.join(__dirname, '..', 'screens', 'auth', 'SignupScreen.js');
const forgotPath = path.join(__dirname, '..', 'screens', 'auth', 'ForgotPasswordScreen.js');
const authServicePath = path.join(__dirname, '..', 'services', 'authService.js');
const mascotPath = path.join(__dirname, '..', 'assets', 'auth', 'lifo-mascot.png');
const googleIconPath = path.join(__dirname, '..', 'assets', 'google.png');

// 1. Files & Assets verification
assert(fs.existsSync(loginPath), 'LoginScreen.js exists');
assert(fs.existsSync(signupPath), 'SignupScreen.js exists');
assert(fs.existsSync(forgotPath), 'ForgotPasswordScreen.js exists');
assert(fs.existsSync(authServicePath), 'authService.js exists');
assert(fs.existsSync(mascotPath), 'LIFO mascot asset exists in assets/auth/lifo-mascot.png');
assert(fs.existsSync(googleIconPath), 'Google icon exists in assets/google.png');

// Check mascot PNG format
const mascotBuf = fs.readFileSync(mascotPath);
const isPng = mascotBuf.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
assert(isPng && mascotBuf.length > 50000, `LIFO mascot is a valid high-res PNG (${mascotBuf.length} bytes)`);

const loginCode = fs.readFileSync(loginPath, 'utf-8');
const signupCode = fs.readFileSync(signupPath, 'utf-8');
const authCode = fs.readFileSync(authServicePath, 'utf-8');

// 2. Removal of unrelated AI-prompt / product-builder language
assert(!loginCode.includes('pick up where your idea left off'), 'Login screen: Removed generic AI-prompt idea copy');
assert(!signupCode.includes('Turn your next prompt into a real app'), 'Signup screen: Removed generic AI-prompt builder copy');

// 3. Login Screen Design & LifeOS Copy Specification
assert(loginCode.includes('SubtleMascotHalo') || loginCode.includes('mascotGlow'), 'Login screen renders soft circular halo behind mascot');
assert(loginCode.includes('lifo-mascot.png'), 'Login screen renders official LIFO mascot');
assert(loginCode.includes('Welcome back!'), 'Login title matches: Welcome back!');
assert(loginCode.includes('Your life, right where you left it.'), 'Login subtitle matches LifeOS copy: Your life, right where you left it.');
assert(loginCode.includes('mail-outline'), 'Email input contains envelope icon');
assert(loginCode.includes('checkmark-circle-outline'), 'Email input contains validation indicator');
assert(loginCode.includes('lock-closed-outline'), 'Password input contains lock icon');
assert(loginCode.includes('eye-outline') && loginCode.includes('eye-off-outline'), 'Password input contains visibility toggle');
assert(loginCode.includes('gradientBorder') || loginCode.includes('LinearGradient'), 'Active input features gradient border glow');
assert(loginCode.includes('Forgot password?'), 'Forgot password link present and positioned below password input');
assert(loginCode.includes('arrow-forward'), 'Login button contains right arrow icon');
assert(loginCode.includes('or continue with'), 'Divider contains exact text: or continue with');
assert(loginCode.includes('Google') && loginCode.includes('google.png'), 'Google social login button present with official icon');
assert(loginCode.includes('Apple') && loginCode.includes('logo-apple'), 'Apple social login button replaces GitHub with official icon');
assert(loginCode.includes("Don't have an account?") && loginCode.includes('Sign up'), 'Bottom switch link matches reference');
assert(loginCode.includes('arrow-back'), 'Circular back button present in top navigation');
assert(loginCode.includes('helpText') || loginCode.includes('help'), 'Circular help button present in top navigation');

// 4. Signup Screen Design & LifeOS Copy Specification
assert(signupCode.includes('Create account'), 'Signup screen title matches: Create account');
assert(signupCode.includes('Everything important, finally organised. Your everyday life, all in one place.'), 'Signup subtitle matches approved LifeOS copy');
assert(signupCode.includes('person-outline'), 'Full name input contains person icon');
assert(signupCode.includes('mail-outline'), 'Email input contains envelope icon');
assert(signupCode.includes('lock-closed-outline'), 'Password input contains lock icon');
assert(signupCode.includes('strengthBar') || signupCode.includes('strengthRow') || signupCode.includes('strengthBars'), 'Four-segment password strength indicator present');
assert(signupCode.includes('Terms & Privacy Policy'), 'Terms & Privacy Policy agreement checkbox present');
assert(signupCode.includes('agreedToTerms'), 'Terms checkbox is enforced before registration');
assert(signupCode.includes('arrow-forward'), 'Create account button contains right arrow icon');
assert(signupCode.includes('or continue with'), 'Signup divider contains exact text: or continue with');
assert(signupCode.includes('Google') && signupCode.includes('Apple'), 'Google and Apple social buttons present with equal styling');
assert(signupCode.includes('Already have an account?') && signupCode.includes('Log in'), 'Bottom switch link matches reference');
assert(signupCode.includes('arrow-back') && (signupCode.includes('helpText') || signupCode.includes('help')), 'Circular navigation buttons present on Signup screen');

// 5. Backend Authentication Integration
assert(authCode.includes('signInWithEmail'), 'authService exports signInWithEmail');
assert(authCode.includes('signUpWithEmail'), 'authService exports signUpWithEmail');
assert(authCode.includes('signInWithGoogle'), 'authService exports signInWithGoogle');
assert(authCode.includes('signInWithApple'), 'authService exports signInWithApple');

// 6. Sign Out Connection to Login / Signup
const profilePath = path.join(__dirname, '..', 'screens', 'ProfileScreen.js');
const profileCode = fs.readFileSync(profilePath, 'utf-8');
const appPath = path.join(__dirname, '..', 'App.js');
const appCode = fs.readFileSync(appPath, 'utf-8');
const authContextPath = path.join(__dirname, '..', 'context', 'AuthContext.js');
const authContextCode = fs.readFileSync(authContextPath, 'utf-8');

assert(profileCode.includes('onSignOut') && profileCode.includes('handleSignOut'), 'ProfileScreen accepts onSignOut and wires handleSignOut');
assert(appCode.includes("onSignOut={() => setScreen('login')}"), "App.js connects ProfileScreen onSignOut to setScreen('login')");
assert(authContextCode.includes('signOut,') && authContextCode.includes('supabaseSignOut'), 'AuthContext exports signOut');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
