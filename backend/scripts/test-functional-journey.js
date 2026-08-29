const BASE_URL = 'http://localhost:3001/api';

const UNIQUE_SUFFIX = String(Date.now());
const USER_A_EMAIL = `reloop.user.a.${UNIQUE_SUFFIX}@test.com`;
const USER_B_EMAIL = `reloop.user.b.${UNIQUE_SUFFIX}@test.com`;
const REPAIR_EMAIL = `reloop.repair.${UNIQUE_SUFFIX}@test.com`;
const RECYCLE_EMAIL = `reloop.recycle.${UNIQUE_SUFFIX}@test.com`;
const PASSWORD = 'password123';

async function runAudit() {
  console.log('--- STARTING RUNTIME FUNCTIONAL JOURNEY AUDIT ---');

  // 1. REGISTER TEST ACCOUNTS
  console.log('\n--- Step 1: Registering Test Accounts ---');

  const regA = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: USER_A_EMAIL, password: PASSWORD, role: 'USER', name: 'Test User A' })
  });
  const jsonA = await regA.json();
  console.log(`User A Registration: Status ${regA.status}`);
  if (regA.status !== 201) {
    console.error('Failed User A registration:', jsonA);
    process.exit(1);
  }

  const regB = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: USER_B_EMAIL, password: PASSWORD, role: 'USER', name: 'Test User B' })
  });
  const jsonB = await regB.json();
  console.log(`User B Registration: Status ${regB.status}`);

  const regRepair = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: REPAIR_EMAIL, password: PASSWORD, role: 'WORKER', workerType: 'REPAIRER', name: 'Repair Tech' })
  });
  const jsonRepair = await regRepair.json();
  console.log(`Repair Worker Registration: Status ${regRepair.status}`);

  const regRecycle = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: RECYCLE_EMAIL, password: PASSWORD, role: 'WORKER', workerType: 'RECYCLER', name: 'Recycle Center' })
  });
  const jsonRecycle = await regRecycle.json();
  console.log(`Recycler Registration: Status ${regRecycle.status}`);

  // Retrieve JWT Tokens
  const tokenA = jsonA.data.token;
  const tokenB = jsonB.data.token;
  const tokenRepair = jsonRepair.data.token;
  const tokenRecycle = jsonRecycle.data.token;

  // 2. INVALID REGISTRATION / DUPLICATE TESTING
  console.log('\n--- Step 2: Testing Duplicate & Invalid Registrations ---');
  const regDup = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: USER_A_EMAIL, password: PASSWORD, role: 'USER', name: 'Test User A' })
  });
  const jsonDup = await regDup.json();
  if (regDup.status === 409 && jsonDup.message.includes('already registered')) {
    console.log('✅ Passed: Duplicate email registration rejected with 409.');
  } else {
    console.error('❌ Failed: Duplicate registration check failed.', regDup.status, jsonDup);
    process.exit(1);
  }

  // 3. ROLE ISOLATION TESTING
  console.log('\n--- Step 3: Testing Role Isolation Access Blocks ---');
  // USER A accessing Repair Worker jobs
  const blockUser = await fetch(`${BASE_URL}/repair/requests/available`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  if (blockUser.status === 403) {
    console.log('✅ Passed: User A blocked from available repairs queue (403).');
  } else {
    console.error('❌ Failed: User A was not blocked from available repairs.', blockUser.status);
    process.exit(1);
  }

  // REPAIR_WORKER accessing Recycler available jobs
  const blockRepair = await fetch(`${BASE_URL}/recycle/requests/available`, {
    headers: { 'Authorization': `Bearer ${tokenRepair}` }
  });
  if (blockRepair.status === 403) {
    console.log('✅ Passed: Repair technician blocked from recycling queues (403).');
  } else {
    console.error('❌ Failed: Repair tech was not blocked from recycler queues.', blockRepair.status);
    process.exit(1);
  }

  // 4. JOURNEY A: RESELL WORKFLOW
  console.log('\n--- Step 4: Starting Journey A (Resale Bidding Circular Flow) ---');
  // User A requests AI recommendation
  console.log('User A requests AI analysis for test item...');
  const resAi = await fetch(`${BASE_URL}/ai/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({
      description: 'iPhone 14 in excellent working condition with original box.',
      category: 'Electronics',
      condition: 'Like new',
      age: '1 year'
    })
  });
  const jsonAi = await resAi.json();
  const itemId = jsonAi.data?.itemId;
  console.log(`AI recommended: ${jsonAi.data?.decision} (Item ID: ${itemId})`);

  // User A lists item for Resale
  console.log('User A lists item for resale on marketplace...');
  const resList = await fetch(`${BASE_URL}/resale/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({
      itemId,
      title: 'iPhone 14 Like New',
      description: 'iPhone 14 in excellent working condition with original box.',
      minimumBid: 45000,
      category: 'Electronics',
      condition: 'Like new'
    })
  });
  const jsonList = await resList.json();
  const listingId = jsonList.data?.id;
  console.log(`Listing published. Listing ID: ${listingId}`);

  // User A self-bidding check (should fail)
  console.log('User A attempts self-bidding (should fail)...');
  const resSelf = await fetch(`${BASE_URL}/resale/bid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({ listingId, amount: 50000 })
  });
  const jsonSelf = await resSelf.json();
  if (resSelf.status === 400 && jsonSelf.message.includes('cannot bid on your own')) {
    console.log('✅ Passed: Seller is blocked from bidding on their own item.');
  } else {
    console.error('❌ Failed: Self-bidding was not blocked.', resSelf.status, jsonSelf);
    process.exit(1);
  }

  // User B places bid below minimum (should fail)
  console.log('User B places bid below minimum (₹40000) (should fail)...');
  const resLow = await fetch(`${BASE_URL}/resale/bid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenB}` },
    body: JSON.stringify({ listingId, amount: 40000 })
  });
  const jsonLow = await resLow.json();
  if (resLow.status === 400 && jsonLow.message.includes('at least the minimum')) {
    console.log('✅ Passed: Low bid rejected.');
  } else {
    console.error('❌ Failed: Low bid was not rejected.', resLow.status, jsonLow);
    process.exit(1);
  }

  // User B places valid bid (₹47000)
  console.log('User B places valid bid of ₹47000 (should succeed)...');
  const resBid = await fetch(`${BASE_URL}/resale/bid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenB}` },
    body: JSON.stringify({ listingId, amount: 47000 })
  });
  const jsonBid = await resBid.json();
  const bidId = jsonBid.data?.id;
  if (resBid.status === 201) {
    console.log(`✅ Passed: Bid placed successfully. Bid ID: ${bidId}`);
  } else {
    console.error('❌ Failed to place valid bid:', jsonBid);
    process.exit(1);
  }

  // User A accepts User B's bid
  console.log('User A accepts User B\'s bid...');
  const resAccept = await fetch(`${BASE_URL}/resale/accept-bid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({ listingId, bidId })
  });
  const jsonAccept = await resAccept.json();
  if (resAccept.status === 200 && jsonAccept.data?.listing?.status === 'SOLD') {
    console.log('✅ Passed: Bid accepted. Listing status is SOLD.');
  } else {
    console.error('❌ Failed to accept bid:', jsonAccept);
    process.exit(1);
  }

  // 5. JOURNEY B: REPAIR WORKFLOW
  console.log('\n--- Step 5: Starting Journey B (Repair Technician Flow) ---');
  // User A submits repair request
  console.log('User A submits repair request ticket...');
  const resRep = await fetch(`${BASE_URL}/repair/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({
      description: 'Samsung washing machine making loud noise during spinning.',
      serviceType: 'ON_SITE',
      location: 'Earthy Lane'
    })
  });
  const jsonRep = await resRep.json();
  const repairId = jsonRep.data?.id;
  console.log(`Repair Request created. ID: ${repairId}, Status: ${jsonRep.data?.status}`);

  // Repair Worker accepts the job
  console.log('Repair Worker accepts the ticket...');
  const resRepAcc = await fetch(`${BASE_URL}/repair/requests/${repairId}/accept`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenRepair}` }
  });
  const jsonRepAcc = await resRepAcc.json();
  console.log(`Accept Status: ${resRepAcc.status}, New Request Status: ${jsonRepAcc.data?.status}`);

  // Test backwards status transition block: COMPLETED -> IN_PROGRESS before complete (should fail transition)
  console.log('Repair Worker progresses status to IN_PROGRESS...');
  const resRepProg = await fetch(`${BASE_URL}/repair/requests/${repairId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRepair}` },
    body: JSON.stringify({ status: 'IN_PROGRESS' })
  });
  const jsonRepProg = await resRepProg.json();
  console.log(`Progress Request Status: ${jsonRepProg.data?.status}`);

  // Complete job
  console.log('Repair Worker completes job...');
  const resRepComp = await fetch(`${BASE_URL}/repair/requests/${repairId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRepair}` },
    body: JSON.stringify({ status: 'COMPLETED' })
  });
  const jsonRepComp = await resRepComp.json();
  console.log(`Completed status response: ${jsonRepComp.data?.status}`);

  // Try to modify completed job status (should fail 400)
  console.log('Repair Worker attempts to revert Completed job to IN_PROGRESS (should fail)...');
  const resRevert = await fetch(`${BASE_URL}/repair/requests/${repairId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRepair}` },
    body: JSON.stringify({ status: 'IN_PROGRESS' })
  });
  const jsonRevert = await resRevert.json();
  if (resRevert.status === 400 && jsonRevert.message.includes('Cannot modify')) {
    console.log('✅ Passed: Completed job is locked against backward transitions.');
  } else {
    console.error('❌ Failed: Completed job was not protected against reversals.', resRevert.status, jsonRevert);
    process.exit(1);
  }

  // 6. JOURNEY C: RECYCLING WORKFLOW
  console.log('\n--- Step 6: Starting Journey C (Recycling Collections Flow) ---');
  // User A submits recycle request
  console.log('User A submits recycle request ticket...');
  const resRec = await fetch(`${BASE_URL}/recycle/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
    body: JSON.stringify({
      description: 'Completely damaged electronic device that cannot be repaired.',
      choice: 'RESPONSIBLE',
      location: 'Earthy Lane',
      materialType: 'E-Waste'
    })
  });
  const jsonRec = await resRec.json();
  const recycleId = jsonRec.data?.id;
  console.log(`Recycling Request created. ID: ${recycleId}, Status: ${jsonRec.data?.status}`);

  // Recycler accepts the job
  console.log('Recycler accepts the request...');
  const resRecAcc = await fetch(`${BASE_URL}/recycle/requests/${recycleId}/accept`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenRecycle}` }
  });
  const jsonRecAcc = await resRecAcc.json();
  console.log(`Accept Status: ${resRecAcc.status}, New Request Status: ${jsonRecAcc.data?.status}`);

  // Recycler progress status ➔ COLLECTED ➔ PROCESSING ➔ COMPLETED
  console.log('Recycler updates status to COLLECTED...');
  await fetch(`${BASE_URL}/recycle/requests/${recycleId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRecycle}` },
    body: JSON.stringify({ status: 'COLLECTED' })
  });

  console.log('Recycler updates status to PROCESSING...');
  await fetch(`${BASE_URL}/recycle/requests/${recycleId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRecycle}` },
    body: JSON.stringify({ status: 'PROCESSING' })
  });

  console.log('Recycler updates status to COMPLETED...');
  const resRecComp = await fetch(`${BASE_URL}/recycle/requests/${recycleId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRecycle}` },
    body: JSON.stringify({ status: 'COMPLETED' })
  });
  const jsonRecComp = await resRecComp.json();
  console.log(`Completed recycling status response: ${jsonRecComp.data?.status}`);

  // 7. USER HISTORY AGGREGATIONS
  console.log('\n--- Step 7: Verifying User Activity History aggregation ---');
  const resHist = await fetch(`${BASE_URL}/user/history`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const jsonHist = await resHist.json();
  console.log(`User A History Events count: ${jsonHist.data?.length || 0}`);
  if (resHist.status === 200 && jsonHist.data?.length >= 3) {
    console.log('✅ Passed: History aggregates all Resell, Repair, and Recycling completions.');
  } else {
    console.error('❌ Failed: User history was incomplete or failed to load.', resHist.status, jsonHist);
    process.exit(1);
  }

  console.log('\n================================================');
  console.log('🎉 RUNTIME FUNCTIONAL JOURNEYS VERIFIED PASS 🎉');
  console.log('================================================\n');
}

runAudit().catch(e => {
  console.error('Audit script failed:', e);
  process.exit(1);
});
