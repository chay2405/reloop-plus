import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

async function runTest() {
  console.log('--- STARTING PROGRAMMATIC E2E VERIFICATION ---');

  try {
    // 1. Log in User A
    console.log('Logging in User A...');
    const loginARes = await axios.post(`${API_BASE}/auth/login`, {
      email: 'usera@example.com',
      password: 'password123'
    });
    const userA_token = loginARes.data.data.token;
    const userA_id = loginARes.data.data.id;
    console.log(`User A authenticated successfully. ID: ${userA_id}`);

    // 2. Log in User B
    console.log('Logging in User B...');
    const loginBRes = await axios.post(`${API_BASE}/auth/login`, {
      email: 'userb@example.com',
      password: 'password123'
    });
    const userB_token = loginBRes.data.data.token;
    const userB_id = loginBRes.data.data.id;
    console.log(`User B authenticated successfully. ID: ${userB_id}`);

    // 3. User A requests AI recommendation
    console.log('User A requesting AI recommendation...');
    const recommendRes = await axios.post(
      `${API_BASE}/ai/recommend`,
      {
        description: 'Old laptop, 4 years old, works but battery drains fast.',
        category: 'Electronics',
        condition: 'Fair',
        age: '3-5 years'
      },
      { headers: { Authorization: `Bearer ${userA_token}` } }
    );
    const itemId = recommendRes.data.data.itemId;
    console.log(`AI recommended: ${recommendRes.data.data.decision}. Item ID: ${itemId}`);

    // 4. User A lists the item for Resale Hub
    console.log('User A listing item for resale...');
    const listRes = await axios.post(
      `${API_BASE}/resale/items`,
      {
        itemId: itemId,
        title: 'Asus Laptop',
        description: 'Asus laptop with weak battery',
        minimumBid: 5000,
        category: 'Electronics',
        condition: 'Fair'
      },
      { headers: { Authorization: `Bearer ${userA_token}` } }
    );
    const listingId = listRes.data.data.id;
    console.log(`Listing published on Resale Hub. Listing ID: ${listingId}`);

    // 5. User B fetches the marketplace and verifies User A's listing is visible
    console.log('User B fetching global marketplace...');
    const marketplaceRes = await axios.get(
      `${API_BASE}/resale/marketplace`,
      { headers: { Authorization: `Bearer ${userB_token}` } }
    );
    const listings = marketplaceRes.data.data;
    const foundListing = listings.find((l) => String(l.id) === String(listingId));

    if (!foundListing) {
      throw new Error('Verification failed: User B cannot see User A\'s listing in the marketplace.');
    }
    console.log('User B verified listing is visible in marketplace.');

    // 6. User A tries to bid on their own listing (Should Fail)
    console.log('User A attempting self-bidding (should fail)...');
    try {
      await axios.post(
        `${API_BASE}/resale/bid`,
        { listingId: listingId, amount: 6000 },
        { headers: { Authorization: `Bearer ${userA_token}` } }
      );
      throw new Error('Self-bidding test failed: User A was allowed to bid on their own item.');
    } catch (err) {
      if (err.response && err.response.data.message === 'You cannot bid on your own item.') {
        console.log('Self-bidding rejected successfully as expected.');
      } else {
        throw new Error(`Self-bidding test failed with unexpected response: ${err.message}`);
      }
    }

    // 7. User B places a bid of ₹5500
    console.log('User B placing ₹5500 bid...');
    const bidRes = await axios.post(
      `${API_BASE}/resale/bid`,
      { listingId: listingId, amount: 5500 },
      { headers: { Authorization: `Bearer ${userB_token}` } }
    );
    console.log(`Bid placed successfully. Bid status: ${bidRes.data.data.status}`);

    // 8. User B tries to place a lower bid of ₹5200 (Should Fail)
    console.log('User B attempting lower bid (should fail)...');
    try {
      await axios.post(
        `${API_BASE}/resale/bid`,
        { listingId: listingId, amount: 5200 },
        { headers: { Authorization: `Bearer ${userB_token}` } }
      );
      throw new Error('Lower bid enforcement failed: User B was allowed to place a bid lower than the current highest.');
    } catch (err) {
      if (err.response && err.response.data.message.includes('Bid must be higher than the current highest bid')) {
        console.log('Lower bid rejected successfully as expected.');
      } else {
        throw new Error(`Lower bid enforcement failed with unexpected error: ${err.message}`);
      }
    }

    // 9. User A fetches listed items and retrieves the bid ID
    console.log('User A fetching listed items to find User B\'s bid...');
    const myItemsRes = await axios.get(
      `${API_BASE}/resale/my-items`,
      { headers: { Authorization: `Bearer ${userA_token}` } }
    );
    const myListedItem = myItemsRes.data.data.find((l) => String(l.id) === String(listingId));
    if (!myListedItem || !myListedItem.bids || myListedItem.bids.length === 0) {
      throw new Error('Verification failed: User A did not receive User B\'s bid.');
    }
    const bidId = myListedItem.bids[0].id;
    console.log(`User B's bid found. Bid ID: ${bidId}, Amount: ₹${myListedItem.bids[0].amount}`);

    // 10. User A accepts the bid
    console.log('User A accepting User B\'s bid...');
    const acceptRes = await axios.post(
      `${API_BASE}/resale/accept-bid`,
      { listingId: listingId, bidId: bidId },
      { headers: { Authorization: `Bearer ${userA_token}` } }
    );
    console.log(`Bid accepted successfully. Listing status updated to: ${acceptRes.data.data.listing.status}`);

    if (acceptRes.data.data.listing.status !== 'SOLD') {
      throw new Error('Verification failed: listing status is not SOLD after bid acceptance.');
    }

    // 11. User B verifies their bid status is ACCEPTED
    console.log('User B verifying bid status...');
    const myBidsRes = await axios.get(
      `${API_BASE}/resale/my-bids`,
      { headers: { Authorization: `Bearer ${userB_token}` } }
    );
    const acceptedBid = myBidsRes.data.data.find((b) => String(b.itemId) === String(itemId));
    if (!acceptedBid || acceptedBid.status !== 'ACCEPTED') {
      throw new Error('Verification failed: User B\'s bid status is not ACCEPTED in their profile.');
    }
    console.log('User B verified their bid is ACCEPTED.');

    // 12. User B verifies listing has disappeared from active marketplace
    console.log('User B checking if sold listing is hidden from marketplace...');
    const marketCheckRes = await axios.get(
      `${API_BASE}/resale/marketplace`,
      { headers: { Authorization: `Bearer ${userB_token}` } }
    );
    const soldListingCheck = marketCheckRes.data.data.find((l) => String(l.id) === String(listingId));
    if (soldListingCheck) {
      throw new Error('Verification failed: Sold listing is still visible in the active marketplace feed.');
    }
    console.log('User B verified sold item is successfully hidden from marketplace.');

    console.log('\n================================================');
    console.log('🎉 E2E MIGRATION VERIFICATION PASSED SUCCESSFULLY! 🎉');
    console.log('================================================\n');

  } catch (err) {
    console.error('\n❌ E2E VERIFICATION FAILED:');
    if (err.response && err.response.data) {
      console.error(JSON.stringify(err.response.data, null, 2));
    } else {
      console.error(err.message);
    }
    console.error('================================================\n');
    process.exit(1);
  }
}

runTest();
