import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

/**
 * Full Google OAuth Login Test
 * Tests the complete login flow with actual Google credentials
 */

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load test credentials from JSON file
const credentialsPath = join(__dirname, 'test-credentials.json');
let credentials: { google: { email: string; password: string } };

try {
  const credentialsFile = readFileSync(credentialsPath, 'utf-8');
  credentials = JSON.parse(credentialsFile);
} catch (_error) {
  throw new Error(
    'Test credentials file not found. Please create tests/e2e/test-credentials.json based on test-credentials.example.json'
  );
}

test('Complete Google Login Flow', async ({ page, context: _context }) => {
  const GOOGLE_EMAIL = credentials.google.email;
  const GOOGLE_PASSWORD = credentials.google.password;
  
  console.log('\n🚀 Testing complete Google OAuth login flow\n');

  // Monitor network requests
  const networkLogs: { url: string; status: number }[] = [];
  page.on('response', async (response) => {
    const url = response.url();
    const status = response.status();
    
    if (url.includes('googleapis.com') || url.includes('google.com/o/oauth2')) {
      networkLogs.push({ url, status });
      console.log(`🌐 ${status} - ${url.substring(0, 100)}...`);
    }
  });

  // Monitor console for errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`📝 Console [error]: ${msg.text().substring(0, 150)}`);
    }
  });

  // Step 1: Navigate to login page
  console.log('📍 Step 1: Navigate to login page');
  await page.goto('/login', { waitUntil: 'networkidle' });
  console.log('✓ Loaded /login');

  // Step 2: Accept cookies
  console.log('\n📍 Step 2: Handle cookie consent');
  try {
    const acceptButton = page.getByRole('button', { name: 'Accept' });
    await acceptButton.click({ timeout: 3000 });
    console.log('✓ Accepted cookies');
    await page.waitForTimeout(1000);
  } catch (_e) {
    console.log('ℹ️  No cookie consent needed');
  }

  // Step 3: Click "Sign in with Google"
  console.log('\n📍 Step 3: Click "Sign in with Google"');
  const googleButton = page.locator('button').filter({ hasText: /Sign in with Google/i });
  await googleButton.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Found Google sign-in button');
  
  await googleButton.click();
  console.log('✓ Clicked Google sign-in button');

  // Step 4: Wait for Google login page
  console.log('\n📍 Step 4: Wait for Google login page');
  await page.waitForURL(/accounts\.google\.com/, { timeout: 10000 });
  console.log('✓ Redirected to Google accounts page');
  await page.waitForLoadState('networkidle');

  // Step 5: Enter email
  console.log('\n📍 Step 5: Enter email');
  const emailInput = page.locator('input[type="email"]');
  await emailInput.waitFor({ state: 'visible', timeout: 10000 });
  await emailInput.fill(GOOGLE_EMAIL);
  console.log(`✓ Entered email: ${GOOGLE_EMAIL}`);
  
  const nextButton = page.getByRole('button', { name: /next/i }).first();
  await nextButton.click();
  console.log('✓ Clicked Next');

  // Step 6: Enter password
  console.log('\n📍 Step 6: Enter password');
  await page.waitForTimeout(2000); // Wait for password page to load
  const passwordInput = page.locator('input[type="password"]');
  await passwordInput.waitFor({ state: 'visible', timeout: 10000 });
  await passwordInput.fill(GOOGLE_PASSWORD);
  console.log('✓ Entered password');
  
  const signInButton = page.getByRole('button', { name: /next/i }).first();
  await signInButton.click();
  console.log('✓ Clicked Sign In');

  // Step 7: Handle "Google has not verified this app" screen
  console.log('\n📍 Step 7: Handle "Google has not verified this app" screen');
  await page.waitForTimeout(3000);
  
  try {
    // Look for "Continue" button on unverified app screen
    const continueButton = page.getByRole('button', { name: /continue/i });
    if (await continueButton.isVisible({ timeout: 3000 })) {
      await continueButton.click();
      console.log('✓ Clicked Continue on unverified app screen');
      await page.waitForTimeout(2000);
    }
  } catch (_e) {
    console.log('ℹ️  No unverified app screen');
  }

  // Step 8: Handle "Sign in to nip.io" consent screen
  console.log('\n📍 Step 8: Handle "Sign in to nip.io" consent screen');
  try {
    // Look for Continue button on the consent screen
    const consentContinueButton = page.getByRole('button', { name: /continue/i });
    if (await consentContinueButton.isVisible({ timeout: 5000 })) {
      await consentContinueButton.click();
      console.log('✓ Clicked Continue on consent screen');
      await page.waitForTimeout(2000);
    }
  } catch (_e) {
    console.log('⚠️  Could not find consent screen Continue button');
  }

  // Step 8b: Handle Google Drive permissions screen
  console.log('\n📍 Step 8b: Handle Google Drive permissions');
  try {
    // Wait for the permissions page to load
    await page.waitForTimeout(2000);
    
    // Look for the checkbox for Drive permissions
    const driveCheckbox = page.locator('input[type="checkbox"]').first();
    if (await driveCheckbox.isVisible({ timeout: 5000 })) {
      // Check if it's not already checked
      const isChecked = await driveCheckbox.isChecked();
      if (!isChecked) {
        await driveCheckbox.check();
        console.log('✓ Checked Google Drive permissions checkbox');
      } else {
        console.log('✓ Google Drive permissions already checked');
      }
      
      // Click Continue button
      await page.waitForTimeout(500);
      const continueBtn = page.getByRole('button', { name: /continue/i });
      await continueBtn.click();
      console.log('✓ Clicked Continue on permissions screen');
    }
  } catch (e) {
    console.log(`⚠️  Could not handle Drive permissions: ${e}`);
  }

  // Step 9: Wait for redirect back to app
  console.log('\n📍 Step 9: Wait for redirect back to WordSmith');
  await page.waitForURL(/192\.168\.50\.24\.nip\.io/, { timeout: 15000 });
  console.log('✓ Redirected back to app');
  
  // Wait for API calls to complete
  await page.waitForTimeout(5000);

  // Step 10: Check if login succeeded
  console.log('\n📍 Step 10: Verify login success');
  const currentUrl = page.url();
  console.log(`Current URL: ${currentUrl}`);

  // Check if we're no longer on /login
  const isLoggedIn = !currentUrl.includes('/login');
  console.log(`Login successful: ${isLoggedIn}`);

  // Step 11: Navigate to characters page and verify character data
  console.log('\n📍 Step 11: Navigate to Characters page');
  
  // Navigate directly to /characters
  await page.goto('/characters');
  await page.waitForLoadState('networkidle');
  console.log('✓ Navigated to /characters');

  // Wait for character data to load
  await page.waitForTimeout(3000);

  // Look for character named "TestGuy"
  const testGuyElement = page.locator('text=TestGuy');
  const hasTestGuy = await testGuyElement.isVisible({ timeout: 5000 });
  console.log(`Character "TestGuy" found: ${hasTestGuy ? '✅' : '❌'}`);

  // Look for species "Elf"
  const elfElement = page.locator('text=Elf');
  const hasElf = await elfElement.isVisible({ timeout: 5000 });
  console.log(`Species "Elf" found: ${hasElf ? '✅' : '❌'}`);

  // Check for Drive API errors
  const driveErrors = networkLogs.filter(log => 
    log.url.includes('discovery/v1/apis/drive') && log.status >= 400
  );

  console.log('\n\n📊 LOGIN TEST SUMMARY');
  console.log('═══════════════════════');
  console.log(`Total API requests: ${networkLogs.length}`);
  console.log(`Drive API errors: ${driveErrors.length}`);
  console.log(`Logged in: ${isLoggedIn ? '✅' : '❌'}`);
  console.log(`Character "TestGuy" found: ${hasTestGuy ? '✅' : '❌'}`);
  console.log(`Species "Elf" verified: ${hasElf ? '✅' : '❌'}`);

  if (driveErrors.length > 0) {
    console.log('\n❌ Drive API Errors:');
    driveErrors.forEach(log => {
      console.log(`   ${log.status} - ${log.url.substring(0, 100)}...`);
    });
  }

  // Assert that login succeeded and character data is correct
  expect(isLoggedIn).toBe(true);
  expect(driveErrors.length).toBe(0);
  expect(hasTestGuy).toBe(true);
  expect(hasElf).toBe(true);
});
