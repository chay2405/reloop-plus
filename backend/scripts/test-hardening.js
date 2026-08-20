const BASE_URL = 'http://localhost:3001/api';

async function runTests() {
  console.log('--- STARTING PROGRAMMATIC HARDENING & SECURITY AUDIT ---');

  // Test 1: Weak Password Registration
  console.log('Test 1: Register with 3-char password (should fail)...');
  const res1 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'badpass@example.com', password: '123', role: 'USER' })
  });
  const json1 = await res1.json();
  if (res1.status === 400 && json1.message.includes('at least 6 characters')) {
    console.log('✅ Passed: Weak password rejected successfully.');
  } else {
    console.error('❌ Failed: Weak password was not rejected correctly.', res1.status, json1);
    process.exit(1);
  }

  // Test 2: Invalid Email Registration
  console.log('Test 2: Register with invalid email (should fail)...');
  const res2 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bademailaddress', password: 'password123', role: 'USER' })
  });
  const json2 = await res2.json();
  if (res2.status === 400 && json2.message.includes('valid email')) {
    console.log('✅ Passed: Invalid email rejected successfully.');
  } else {
    console.error('❌ Failed: Invalid email was not rejected correctly.', res2.status, json2);
    process.exit(1);
  }

  // Login a standard user to get token
  console.log('Logging in User A...');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'usera@example.com', password: 'password123' })
  });
  const loginJson = await loginRes.json();
  const userToken = loginJson.data?.token;

  if (!userToken) {
    console.error('❌ Failed to login User A. Setup incomplete.');
    process.exit(1);
  }

  // Test 3: Standard User fetching available worker jobs (should fail)
  console.log('Test 3: Fetching available repairs queue with user token (should return 403)...');
  const res3 = await fetch(`${BASE_URL}/repair/requests/available`, {
    headers: { 'Authorization': `Bearer ${userToken}` }
  });
  const json3 = await res3.json();
  if (res3.status === 403 && json3.message.includes('Access denied')) {
    console.log('✅ Passed: Available repairs queue is protected against standard users.');
  } else {
    console.error('❌ Failed: Standard user could access available repairs queue or got unexpected code.', res3.status, json3);
    process.exit(1);
  }

  // Test 4: Standard User fetching available recycling collections (should fail)
  console.log('Test 4: Fetching available recycling queue with user token (should return 403)...');
  const res4 = await fetch(`${BASE_URL}/recycle/requests/available`, {
    headers: { 'Authorization': `Bearer ${userToken}` }
  });
  const json4 = await res4.json();
  if (res4.status === 403 && json4.message.includes('Access denied')) {
    console.log('✅ Passed: Available recycling queue is protected against standard users.');
  } else {
    console.error('❌ Failed: Standard user could access available recycling queue or got unexpected code.', res4.status, json4);
    process.exit(1);
  }

  // Test 5: Fetch with malformed parameter ID (should fail gracefully)
  console.log('Test 5: Fetch repair with malformed request ID (should return 400)...');
  const res5 = await fetch(`${BASE_URL}/repair/requests/malformed-id/accept`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${userToken}` }
  });
  const json5 = await res5.json();
  if (res5.status === 400 && json5.message.includes('Invalid request ID format')) {
    console.log('✅ Passed: Hex validation prevented CastError crash.');
  } else {
    console.error('❌ Failed: Malformed ID did not trigger a 400 error.', res5.status, json5);
    process.exit(1);
  }

  console.log('\n================================================');
  console.log('🎉 ALL BACKEND HARDENING & SECURITY CHECKS PASSED 🎉');
  console.log('================================================\n');
}

runTests().catch(e => {
  console.error('Error running hardening checks:', e);
  process.exit(1);
});
