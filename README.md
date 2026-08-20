# ♻️ Reloop Plus

> **AI-Powered Circular Economy Decision Platform for Resale, Repair & Recycling**

Reloop Plus is an AI-powered circular economy platform that helps households decide what to do with unused, old, or broken products. By describing items in natural language, users receive AI-driven advisory recommendations to **Resell**, **Repair**, or **Recycle**. The final action is decided by the user and tracked through custom circular timelines, backed by persistent database storage, role-based JWT authentication, and worker panels.

---

## 🌍 Problem Statement & Solution

### The Problem
Households often accumulate unused or damaged products because they are unsure whether they should **resell, repair, or recycle** them. Existing circular economy platforms provide these services independently but assume that users already know which option to choose. This uncertainty results in:
- Increased household e-waste and landfills.
- Loss of resale opportunities.
- Premature disposal of repairable products.
- Inefficient recycling and low participation in the circular economy.

### The Solution
Reloop Plus acts as an intelligent decision-support platform. Users describe their unused item in natural language, and the AI analyzes the input to recommend one of three actions:
- 💰 **Resell:** Recover value from usable items by listing them on a global marketplace.
- 🔧 **Repair:** Extend the product's useful life by matching it with specialized repair technicians.
- ♻️ **Recycle:** Recover valuable raw materials responsibly through certified recycling centers.

---

## 🌿 Core Concept & Product Architecture

1. **Natural Description:** The user describes an item naturally (e.g., "Old washing machine, turns on but stops mid-cycle with a grinding noise").
2. **AI Recommendation (Advisory):** The backend leverages the **Groq API** (`llama-3.3-70b-versatile` open LLM) to analyze the item's condition, age, category, and repair feasibility, returning a strict structured JSON recommendation.
3. **User Action:** The AI recommendation is advisory. The user can select any of the three circular paths:
   - **Resale:** Lists the product on the global resale marketplace, allowing other users to bid, while restricting owners from bidding on their own items.
   - **Repair:** Automatically fetches nearby specialized repairers, creates a ticket with estimated costs, and tracks progress through a timeline.
   - **Recycle:** Lists scrap items for recycling centers. Users can choose to recycle responsibly or opt for a cash refund based on estimated material values.
4. **Persistent State Machine:** Every action, bid, request, timeline shift, and simulated payment transaction is validated and saved to **MongoDB** using **Mongoose**, replacing all transient in-memory arrays.

---

## 🎨 Visual Theme: "Living Loop"

The interface has been redesigned to avoid generic admin dashboard layouts. It uses:
- **Colors:** Deep Forest Green (`#1b4332`), Leaf Green (`#2d6a4f`), Sage Green (`#40916c`), Warm Ivory Background (`#faf8f5`), and Sand borders.
- **Components:** Generous whitespace, card shadows, rounded hover translations (`transform: translateY(-4px)`), subtle progress indicators, and sustainability icons.
- **Navigation Tabs:** Home, My Items, Resale Hub, Repair, Recycle, Activity Log, Profile (with circular badges and rank meters).
- **Responsive Drawer:** Features a sliding sidebar overlay menu on mobile and tablet screens, complete with accessible close buttons.

---

## ✨ Key Features

### 🤖 AI Decision Engine
- Accepts natural language item descriptions and understands unstructured English input.
- Provides one advisory recommendation: Resell, Repair, or Recycle.
- Generates: Recommendation, explanation, and confidence level.
- AI is advisory only — the final decision always belongs to the user.

### 🏠 User Module
- **Authentication:** User Registration (with email regex checks and 6+ character password limits) & login.
- **Dashboard Navigation:**
  - **Home:** Submit item and view AI recommendation card with confidence bar.
  - **My Items:** Track active items and their statuses.
  - **Resale Hub:** Browse marketplace, filter by categories, search keywords, sort lists, and accept bids.
  - **Repair:** Select repairer, submit tickets, and track timeline status.
  - **Recycle:** List scrap materials and choose between responsible recycle vs cash back.
  - **Activity Log:** View history logs and simulated payment records.
  - **Profile:** Access user credentials and environmental rank stats.

### 💰 Resale Marketplace
- **Marketplace Browsing:** Find listings belonging to other users.
- **Minimum Bid Validation:** Bids must be equal to or higher than the minimum bid.
- **Bidding Rule Enforcement:** Bids must be higher than the current highest bid.
- **Self-Bidding Block:** Backend rejects bids placed by listing owners on their own items.
- **Offer Management:** Sellers can accept or reject bids. Accepted bids mark the listing as `SOLD` and hide it from the active marketplace.

### 🔧 Repair & Recycle Timelines
- **Repair Status Timeline:** Track ticket progression through `PENDING` ➔ `ACCEPTED` ➔ `IN_PROGRESS` ➔ `COMPLETED`.
- **Recycle Circular Journey:** Track recycling progression through `Collection` ➔ `Sorting` ➔ `Processing` ➔ `Material Recovery`.
- **Responsive Connectors:** Timelines automatically switch to vertical stacking on mobile screens to maintain legibility.
- **Worker Dashboards:** Specialized worker dashboards for Repairers and Recyclers to accept pending jobs and update progress.

---

## 🤖 System Workflows

### AI Decision Flow
```
User enters item description
            │
            ▼
 Backend validates input
            │
            ▼
  Groq AI Decision Engine (llama-3.3-70b-versatile)
            │
            ▼
AI analyses: usability, condition, repair feasibility, resale value, sustainability
            │
            ▼
Strict structured JSON response validation
            │
            ▼
Recommendation displayed with 3 action overrides
            │
            ├───────────────┼───────────────┐
            ▼               ▼               ▼
         Resell          Repair          Recycle
```

### Complete System Workflow
```
User Login
      │
      ▼
Submit Item Description
      │
      ▼
AI Recommendation
      │
      ▼
User Chooses Action
      │
      ├───────────────┬───────────────┐
      ▼               ▼               ▼
   Resell         Repair          Recycle
      │               │               │
      ▼               ▼               ▼
Marketplace      Repair Jobs     Recycler Jobs
      │               │               │
Workers/Buyers   Repair Worker   Recycler
      │               │               │
Status Updates   Status Updates  Status Updates
      │               │               │
Completed      Completed       Completed
```

---

## 🗄️ Database Models & Indexes

The application implements Mongoose models representing the system architecture:
- **User:** Email (indexed, unique), passwordHash, role (`USER` | `WORKER`), phone, address.
- **Worker:** Relates to User. Type (`REPAIRER` | `RECYCLER`), specialization, acceptedMaterials, location, availability, rating, estimatedCost, estimatedValue.
- **Item:** Description, category, condition, age, imageUrl, aiRecommendation, selectedAction, and full LLM configuration audits.
- **ResaleListing:** Item reference, sellerId (indexed), minimumBid, highestBid, status (`AVAILABLE` | `SOLD` | `CANCELLED`, indexed).
- **Bid:** Listing reference (indexed), bidderId (indexed), amount, status (`ACTIVE` | `ACCEPTED` | `REJECTED`).
- **RepairRequest:** User (indexed), worker (indexed), serviceType (`ON_SITE` | `WORKSHOP`), status (`PENDING` | `ACCEPTED` | `IN_PROGRESS` | `COMPLETED` | `CANCELLED`, indexed), estimatedCost.
- **RecycleRequest:** User (indexed), worker (indexed), materialType, userChoice (`RECYCLE_RESPONSIBLY` | `RECEIVE_ESTIMATED_VALUE`), status (`PENDING` | `ACCEPTED` | `COLLECTED` | `PROCESSING` | `COMPLETED` | `CANCELLED`, indexed), estimatedValue.
- **Transaction:** Listing/Request reference, buyer, seller, amount, type, status (`SIMULATED`).
- **Activity:** Aggregates audit logs of all recommendations, bids, listings, and ticket updates.
- **Notification:** User alerts (indexed on `userId` and `read` status) with live indicator counts in the dashboard header.

---

## 🛠️ Technical Stack

- **Frontend:** React + Vite, Tailwind-free CSS variables system.
- **Backend:** Node.js, Express.js.
- **Database:** MongoDB, Mongoose ODM.
- **AI Integrations:** Groq API (`llama-3.3-70b-versatile` open model).
- **Security:** Bcrypt (hashing), jsonwebtoken (JWT validation).

---

## 🚀 Getting Started

### Prerequisites
- Install **Node.js** (v18+)
- Start local **MongoDB** (e.g., `mongodb://localhost:27017/reloop_plus`) or configure a MongoDB Atlas cluster URI.
- Get a **Groq API Key** from [Groq Console](https://console.groq.com/).

### Backend Configuration
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Add your database URI, JWT secret, and Groq API Key:
   ```env
   PORT=3001
   MONGODB_URI=mongodb://localhost:27017/reloop_plus
   JWT_SECRET=reloop_plus_secret_key_12345
   GROQ_API_KEY=YOUR_GROQ_API_KEY_HERE
   GROQ_MODEL=llama-3.3-70b-versatile
   ```
4. Install dependencies and start in watch/development mode:
   ```bash
   npm install
   npm run dev
   ```

### Seed Demo Data
Pre-populate the database with demo users, workers, active listings, and repair/recycle requests:
```bash
node scripts/seed.js
```
*Note: This script wipes existing database state and seeds `usera@example.com` and `userb@example.com` (password for both is `password123`).*

### Frontend Configuration
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the web interface at `http://localhost:5173`.

---

## 🧪 Testing and Verification

### 1. Functional Journey & Role Security Tests
Verify role-based isolation (standard users blocked from worker available request lists, repair workers blocked from recycler queues), input length bounds, and state transition machine blocks:
```bash
cd backend
node scripts/test-hardening.js
node scripts/test-functional-journey.js
```

### 2. Programmatic E2E Verification
Verify all circular economy workflows, self-bidding constraints, and database transactions with the automated script:
```bash
cd backend
node scripts/test-e2e.js
```
The test verifies:
- Token-based registration and logins.
- AI analysis saves details correctly.
- Sellers are blocked from bidding on their own listings.
- Out-of-bounds bids (e.g., below minimum or current highest bid) are rejected.
- Bid acceptance updates listings to `SOLD` and hides them from the active marketplace.

---

## 🔮 Future Scope
1. **Payment Gateway Integration:** Upgrade simulated transactions with Stripe or Razorpay.
2. **Geographical Distance Mapping:** Integrate Leaflet/Google Maps API to retrieve workers based on real coordinate distances.
3. **Identity Verification (KYC):** Add verified badges for workers and sellers to build marketplace trust.
