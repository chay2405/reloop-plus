# ♻️ Reloop Plus

> **AI-Powered Circular Economy Platform for Resale, Repair & Recycling**

Reloop Plus is a **Generative AI-powered web application** that helps households make informed decisions about unused or broken items. Instead of leaving items unused or disposing of them prematurely, the platform intelligently recommends whether an item should be **resold, repaired, or recycled** based on its condition and usability.

Unlike traditional resale or repair platforms, Reloop Plus introduces an **AI-driven decision layer** before execution, reducing user confusion and enabling sustainable resource management.

---

# 🌍 Problem Statement

Households often accumulate unused or damaged products because they are unsure whether they should **resell, repair, or recycle** them. Existing platforms provide these services independently but assume that users already know which option to choose.

This uncertainty results in:

- Increased household waste
- Loss of resale opportunities
- Premature disposal of repairable products
- Inefficient recycling
- Reduced participation in the circular economy

Reloop Plus addresses this gap by helping users make the right decision before taking action.

---

# 💡 Solution

Reloop Plus acts as an intelligent decision-support platform.

Users simply describe their unused item in natural language, and the AI analyzes the input to recommend one of three actions:

- ♻️ Recycle
- 🔧 Repair
- 💰 Resell

The recommendation includes an explanation and confidence level, after which the user can choose whether to follow the recommendation or select another option.

Once the user confirms their choice, the platform initiates the corresponding workflow.

---

# ✨ Key Features

## 🤖 AI Decision Engine

- Accepts natural language item descriptions
- Understands unstructured English input
- Provides one recommendation:
  - Resell
  - Repair
  - Recycle
- Generates:
  - Recommendation
  - Explanation
  - Confidence Level
- AI is advisory only — the final decision always belongs to the user.

---

## 🏠 User Module

### Authentication
- User Registration
- User Login

### Dashboard
- Submit Item
- AI Recommendation
- Resale Marketplace
- My Listed Items
- Repair Requests
- Recycling Requests
- Activity History

---

## 💰 Resale Marketplace

After choosing **Resell**:

- Seller lists the item
- Seller sets a minimum bid
- Item appears in:
  - Global Marketplace (for other users)
  - My Listed Items (seller only)

Marketplace Features:

- Browse available items
- View item details
- View current highest bid
- Place bids
- Minimum bid validation
- Ownership protection (no self-bidding)

Seller Features:

- View all bids
- Accept or reject bids
- Mark item as sold
- Sold items automatically disappear from marketplace

---

## 🔧 Repair Workflow

Users can:

- Submit repair request
- Describe repair issue
- Track repair status

Repair Workers can:

- View available repair jobs
- Accept jobs
- Update status

Status Flow

Pending

↓

Accepted

↓

In Progress

↓

Completed

---

## ♻️ Recycling Workflow

Users can:

- Request recycling
- Choose responsible disposal
- View estimated recycle value

Recyclers can:

- Accept recycle requests
- Update request status
- Complete recycling jobs

---

## 👷 Worker Module

Workers can register as:

- Repair Technician
- Recycler

Worker Dashboard provides:

- Available Jobs
- Accepted Jobs
- Status Updates
- Job History

---

# 🤖 AI Workflow

```
User enters item description
            │
            ▼
 Backend validates input
            │
            ▼
      AI Decision Engine
            │
            ▼
AI analyses:
• Usability
• Condition
• Repair feasibility
• Resale value
• Sustainability impact
            │
            ▼
Returns JSON

{
  decision,
  reason,
  confidence
}
            │
            ▼
Backend validates response
            │
            ▼
Recommendation displayed
            │
            ▼
User selects:

Resell
Repair
Recycle
```

---

# 🧠 AI Integration

The platform uses an **Open-source Large Language Model (LLM)** for contextual reasoning.

The AI:

- Understands natural language
- Infers missing information
- Reasons over multiple factors
- Produces explainable recommendations

### Defensive AI Integration

The AI is constrained using:

- Strict prompt engineering
- Structured JSON responses
- Backend validation
- Safe error handling
- Human-in-the-loop decision making

The AI **never executes actions automatically**.

---

# 🔄 Complete System Workflow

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
Marketplace      Repair Jobs     Recycler Jobs
      │               │               │
Workers/Buyers   Repair Worker   Recycler
      │               │               │
Status Updates   Status Updates  Status Updates
      │               │               │
Completed      Completed       Completed
```

---

# 🛠️ Tech Stack

## Frontend

- React.js (Vite)
- JavaScript
- CSS
- Responsive UI

## Backend

- Node.js
- Express.js
- REST APIs
- In-memory Storage

## Artificial Intelligence

- Ollama
- Llama 3.x
- Rule-based fallback
- Prompt Engineering

---

# 📂 Project Structure

```
reloop-plus/
│
├── backend/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── README.md
└── .gitignore
```

---

# 🚀 Getting Started

## Clone Repository

```bash
git clone https://github.com/<your-username>/reloop-plus.git

cd reloop-plus
```

---

## Backend

```bash
cd backend
npm install
npm start
```

Runs on

```
http://localhost:3001
```

---

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on

```
http://localhost:5173
```

---

# 🔐 Authentication

Two Roles

### 👤 User

- Submit Items
- Receive AI Recommendation
- List Products
- Bid Products
- Request Repair
- Request Recycling

### 👷 Worker

- Repair Technician
- Recycler

Workers can accept and manage service requests.

---

# 📌 Current Scope

Implemented

- AI Recommendation Engine
- User Authentication
- Worker Authentication
- Resale Marketplace
- Bidding System
- Repair Workflow
- Recycling Workflow
- Worker Dashboard
- User Dashboard
- Status Tracking
- Green Sustainability UI

---

# 🔮 Future Scope

- Live Payment Gateway
- GPS-based Worker Matching
- Live Location Tracking
- Push Notifications
- Carbon Credit Rewards
- AI Price Estimation
- Image-based Item Analysis
- Real Recycler & Repair Shop Integrations
- Cloud Database
- Mobile Application

---

# 🎯 Project Objectives

- Reduce household waste
- Increase product lifecycle
- Promote repair culture
- Improve recycling participation
- Enable informed decision making
- Support circular economy practices

---

# 📸 Project Demo

The application demonstrates the complete journey:

✅ User Login

↓

✅ Item Submission

↓

✅ AI Recommendation

↓

✅ User Decision

↓

✅ Resale / Repair / Recycle Workflow

↓

✅ Worker Acceptance

↓

✅ Status Updates

↓

✅ Completion

---

# 🌱 One-Line Summary

**Reloop Plus is a Generative AI-powered circular economy platform that intelligently recommends whether unused household items should be resold, repaired, or recycled, enabling sustainable decision-making through an integrated marketplace and service ecosystem.**
