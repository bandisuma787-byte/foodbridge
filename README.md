# FoodBridge – AI-Based Food Donation Management System

> **Share Food, Spread Happiness**  
> *Connecting surplus food with people who need it. Together, let's reduce food waste.*

FoodBridge is a full-stack web application built with **React + Vite**, **Java 21 + Spring Boot 3.x**, **MySQL 8**, and **Google Gemini AI**. It connects food donors (restaurants, hotels, hostels, caterers, and individuals) with verified NGOs and administrators to rescue surplus food efficiently.

---

## Key Features

### 1. Authentication & Role-Based Access Control
- JWT-based stateless authentication (`POST /api/auth/register`, `POST /api/auth/login`)
- BCrypt password hashing
- Three roles with protected routes and dedicated dashboards: **DONOR**, **NGO**, **ADMIN**

### 2. Donor Module
- Donor registration and dashboard analytics
- Add surplus food donations with image upload (`multipart/form-data`)
- **AI Food Description Generator** powered by Google Gemini
- View personal donations, edit/cancel eligible listings, and track pickup history

### 3. NGO Module
- NGO registration, profile management, and admin verification status
- Search available food donations by location, category, keyword, and status
- Accept or reject donation requests, mark pickups as `PICKED_UP`, and mark deliveries as `DELIVERED`

### 4. Admin Module
- Live dashboard stats (total donors, total NGOs, total donations, pending donations, completed donations)
- Verify or revoke NGO accounts
- Manage platform users (enable/disable accounts) and manage food listings
- View category distribution and status breakdown reports

### 5. Google Gemini AI Integration (Backend-Only Key)
- **AI NGO Matching** (`POST /api/ai/match-ngos`): Analyzes donation location, category, quantity, and NGO capacity/service areas to recommend top NGOs with match scores and explanations.
- **AI Food Description Generator** (`POST /api/ai/generate-description`): Generates clear, NGO-ready food descriptions from food name and category.
- **AI Donation Priority** (`POST /api/ai/donation-priority`): Evaluates expiry window, food perishability, and quantity to suggest `CRITICAL` / `HIGH` / `MEDIUM` / `LOW` priority.
- If `GEMINI_API_KEY` is not set, the backend returns a clear configuration notice and never fakes AI output.

---

## Project Structure

```text
FoodBridge/
├── frontend/          # React + Vite + Axios + React Router
├── backend/           # Java 21 + Spring Boot 3.x + Spring Security + JPA + MySQL
├── database/
│   └── foodbridge.sql # MySQL 8 schema & initial demo records
├── README.md
└── .gitignore
```

---

## Prerequisites

- **Java 21 (JDK 21)**
- **Maven 3.9+** (or Spring Tool Suite / VS Code Java Extension Pack)
- **Node.js 18+** and **npm**
- **MySQL 8.0**

---

## Step 1: Database Setup (MySQL 8)

1. Ensure your MySQL 8 server is running on port `3306`.
2. Import `database/foodbridge.sql` using MySQL Workbench or the MySQL CLI:

```sql
SOURCE C:/Users/Suma/FoodBridge/database/foodbridge.sql;
```

Or via terminal:
```bash
mysql -u root -p < database/foodbridge.sql
```

> **Note:** Spring Boot also includes `DataInitializer.java` and `spring.jpa.hibernate.ddl-auto=update`, so if the `foodbridge` database is empty on first startup, sample accounts and donations are seeded automatically.

---

## Step 2: Configure Environment Variables (Backend & Gemini AI)

### Google Gemini API Configuration
1. Create a Gemini API key from Google AI Studio (`https://aistudio.google.com/`).
2. Set it as an environment variable **only on the backend** (never put it in `frontend/`):

**PowerShell (Windows):**
```powershell
$env:GEMINI_API_KEY="your-gemini-api-key-here"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
```

**Command Prompt (CMD):**
```cmd
set GEMINI_API_KEY=your-gemini-api-key-here
set GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
set DB_USERNAME=root
set DB_PASSWORD=your-mysql-password
```

### Google Maps API Configuration (For GPS Routing & Live Maps)
1. In Google Cloud Console, create/select a project and enable:
   - **Maps JavaScript API** (for rendering interactive Donor/NGO maps)
   - **Directions API** (for driving routes, turn-by-turn steps, and polylines)
   - **Distance Matrix API** (for driving distance and estimated travel time)
2. Create an API key and set `GOOGLE_MAPS_API_KEY` **only on the backend** (in STS Run Configurations → Environment tab, or shell environment variables). Never expose it in `frontend/` source code.

Default database settings in `backend/src/main/resources/application.properties`:
- `DB_URL`: `jdbc:mysql://localhost:3306/foodbridge?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC`
- `DB_USERNAME`: `root`
- `DB_PASSWORD`: `root`

---

## Step 3: Run the Spring Boot Backend

### Option A: Spring Tool Suite (STS)
1. Open STS -> **File** -> **Import...** -> **Maven** -> **Existing Maven Projects**.
2. Browse to `FoodBridge/backend` and click **Finish**.
3. Right-click the project -> **Run As** -> **Run Configurations...** -> **Spring Boot App** -> add `GEMINI_API_KEY`, `DB_USERNAME`, `DB_PASSWORD` under the **Environment** tab.
4. Click **Run** (`FoodBridgeApplication`). Backend starts at `http://localhost:8080`.

### Option B: VS Code / Terminal
1. Open `FoodBridge` in VS Code (with the **Extension Pack for Java** and **Spring Boot Extension Pack**).
2. Or run from terminal inside `FoodBridge/backend`:
```bash
mvn spring-boot:run
```

---

## Step 4: Run the React Frontend

1. Copy `frontend/.env.example` to `frontend/.env` (optional; defaults to `http://localhost:8080/api`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open the Vite URL shown in the terminal (default: `http://localhost:5173`).

---

## Sample Login Accounts

| Role  | Email                  | Password    | Notes |
|-------|------------------------|-------------|-------|
| ADMIN | `admin@foodbridge.org` | `Admin@123` | Full platform oversight & NGO verification |
| DONOR | `donor@foodbridge.org` | `Donor@123` | Green Spice Restaurant |
| DONOR | `hotel@foodbridge.org` | `Donor@123` | Grand Palace Hotel |
| NGO   | `ngo@foodbridge.org`   | `Ngo@123`   | Feeding Hands Foundation (Verified) |
| NGO   | `care@foodbridge.org`  | `Ngo@123`   | Care & Share Trust (Verified) |
| NGO   | `hope@foodbridge.org`  | `Ngo@123`   | Hope Kitchen Collective (Pending verification) |

---

## REST API Endpoints Summary

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Donations:** `POST /api/donations`, `GET /api/donations`, `GET /api/donations/my`, `GET /api/donations/{id}`, `PUT /api/donations/{id}`, `DELETE /api/donations/{id}`
- **NGOs:** `GET /api/ngos`, `GET /api/ngos/profile`, `PUT /api/ngos/profile`
- **Donation Requests:** `POST /api/requests`, `GET /api/requests`, `PUT /api/requests/{id}/status`
- **Admin:** `GET /api/admin/dashboard`, `GET /api/admin/users`, `PUT /api/admin/users/{id}/status`, `GET /api/admin/ngos`, `PUT /api/admin/ngos/{id}/verify`
- **AI (Gemini):** `GET /api/ai/status`, `POST /api/ai/match-ngos`, `POST /api/ai/generate-description`, `POST /api/ai/donation-priority`
