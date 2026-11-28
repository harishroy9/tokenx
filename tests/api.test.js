/**
 * TokenX Basic API Tests
 * 
 * These are simple manual-style tests using Node.js built-in http module.
 * No testing framework needed - just run: node tests/api.test.js
 * 
 * IMPORTANT: Make sure your server is running before running these tests.
 * Run: npm run dev (in another terminal)
 * Then: node tests/api.test.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
let authToken = '';       // Will store the customer JWT token
let staffToken = '';      // Will store the staff JWT token  
let createdTokenId = 0;   // Will store the token ID created in tests

// Helper function: Makes HTTP requests and returns a Promise
function makeRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

// Helper: Print test result
function printResult(testName, passed, response) {
  const status = passed ? '? PASS' : '? FAIL';
  console.log(`\n${status}: ${testName}`);
  console.log(`   Status: ${response.status}`);
  console.log(`   Response: ${JSON.stringify(response.body, null, 2)}`);
}

// ============================================================
// TEST 1: Register a Customer
// ============================================================
async function testRegisterCustomer() {
  const response = await makeRequest('POST', '/api/auth/register', {
    name: 'John Doe',
    email: `john_${Date.now()}@example.com`, // unique email
    password: 'password123',
    role: 'CUSTOMER'
  });

  const passed = response.status === 201 && response.body.success === true;
  printResult('Register Customer', passed, response);
  return passed;
}

// ============================================================
// TEST 2: Register a Staff Member
// ============================================================
async function testRegisterStaff() {
  const response = await makeRequest('POST', '/api/auth/register', {
    name: 'Staff Alice',
    email: `alice_${Date.now()}@bank.com`,
    password: 'staff123',
    role: 'STAFF'
  });

  const passed = response.status === 201 && response.body.success === true;
  printResult('Register Staff', passed, response);
  return passed;
}

// ============================================================
// TEST 3: Login as Customer
// ============================================================
async function testLoginCustomer() {
  // First register a customer to login
  const email = `testlogin_${Date.now()}@example.com`;
  await makeRequest('POST', '/api/auth/register', {
    name: 'Test Customer',
    email,
    password: 'test1234',
    role: 'CUSTOMER'
  });

  // Now login
  const response = await makeRequest('POST', '/api/auth/login', {
    email,
    password: 'test1234'
  });

  const passed = response.status === 200 && response.body.data && response.body.data.token;
  if (passed) {
    authToken = response.body.data.token; // Save for future tests
    console.log('   ?? Customer token saved for subsequent tests');
  }

  printResult('Login Customer', passed, response);
  return passed;
}

// ============================================================
// TEST 4: Login as Staff
// ============================================================
async function testLoginStaff() {
  const email = `stafflogin_${Date.now()}@bank.com`;
  await makeRequest('POST', '/api/auth/register', {
    name: 'Staff Bob',
    email,
    password: 'staff1234',
    role: 'STAFF'
  });

  const response = await makeRequest('POST', '/api/auth/login', {
    email,
    password: 'staff1234'
  });

  const passed = response.status === 200 && response.body.data && response.body.data.token;
  if (passed) {
    staffToken = response.body.data.token;
    console.log('   ?? Staff token saved for subsequent tests');
  }

  printResult('Login Staff', passed, response);
  return passed;
}

// ============================================================
// TEST 5: Create a Token (Customer)
// ============================================================
async function testCreateToken() {
  if (!authToken) {
    console.log('\n??  SKIP: Create Token - No customer auth token available');
    return false;
  }

  // Service ID 1 = Cash Deposit (from seed data)
  const response = await makeRequest('POST', '/api/tokens', {
    service_id: 1,
    priority: 'NORMAL'
  }, authToken);

  const passed = response.status === 201 && response.body.data && response.body.data.tokenNumber;
  if (passed) {
    createdTokenId = response.body.data.tokenId;
    console.log(`   ?? Token created: ${response.body.data.tokenNumber} (ID: ${createdTokenId})`);
  }

  printResult('Create Token', passed, response);
  return passed;
}

// ============================================================
// TEST 6: Call Next Token (Staff)
// ============================================================
async function testCallNextToken() {
  if (!staffToken) {
    console.log('\n??  SKIP: Call Next Token - No staff auth token available');
    return false;
  }

  const response = await makeRequest('POST', '/api/staff/tokens/next', null, staffToken);

  const passed = (response.status === 200 || response.status === 404);
  // 404 is acceptable if no tokens exist
  printResult('Call Next Token (Staff)', passed, response);
  return passed;
}

// ============================================================
// TEST 7: Complete a Token (Staff)
// ============================================================
async function testCompleteToken() {
  if (!staffToken || !createdTokenId) {
    console.log('\n??  SKIP: Complete Token - Dependencies not met');
    return false;
  }

  // First mark as serving
  await makeRequest('PUT', `/api/staff/tokens/${createdTokenId}/serving`, null, staffToken);

  // Then complete it
  const response = await makeRequest('PUT', `/api/staff/tokens/${createdTokenId}/complete`, null, staffToken);

  const passed = response.status === 200 && response.body.success === true;
  printResult('Complete Token (Staff)', passed, response);
  return passed;
}

// ============================================================
// TEST 8: Invalid Login (Wrong Password)
// ============================================================
async function testInvalidLogin() {
  const response = await makeRequest('POST', '/api/auth/login', {
    email: 'nobody@example.com',
    password: 'wrongpassword'
  });

  const passed = response.status === 401;
  printResult('Invalid Login (should return 401)', passed, response);
  return passed;
}

// ============================================================
// Run all tests
// ============================================================
async function runAllTests() {
  console.log('='.repeat(60));
  console.log('     TokenX API Test Suite');
  console.log('='.repeat(60));

  let passed = 0;
  let total = 0;

  const tests = [
    testRegisterCustomer,
    testRegisterStaff,
    testLoginCustomer,
    testLoginStaff,
    testCreateToken,
    testCallNextToken,
    testCompleteToken,
    testInvalidLogin
  ];

  for (const test of tests) {
    total++;
    const result = await test();
    if (result) passed++;
  }

  console.log('\n' + '='.repeat(60));
  console.log(`\n?? Results: ${passed}/${total} tests passed`);
  console.log('='.repeat(60));
}

runAllTests().catch(console.error);
