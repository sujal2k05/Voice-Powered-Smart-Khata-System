# Boli — Multilingual Voice-Powered Smart Khata & Shop Management System

> **"A shopkeeper speaks naturally. Boli understands the command, identifies the customer and products, retrieves their prices from the database, calculates the bill, shows a confirmation preview, and updates the customer's account after confirmation."**

---

## 1. Project Overview

**Boli** is a complete, production-minded, full-stack voice-first smart billing, customer ledger (Khata), and retail management system designed specifically for small Indian shopkeepers (kirana stores, general retailers, stationery, hardware, electronics, etc.). 

Instead of typing everything manually into complex accounting software or paper khata diaries:
1. The shopkeeper speaks naturally in **English, Hindi, Marathi, or mixed-language speech (Hinglish / Marathi-English)**.
2. Boli extracts the customer, recognizes products & quantities, and converts units (e.g. 500 grams = 0.5 kg).
3. Product prices are retrieved directly from the **MySQL database** (no hardcoded prices).
4. A **Digital Receipt & Bill Preview** is displayed with item rates, line totals, and previous balance.
5. Once confirmed, Boli atomically updates the customer's balance and ledger with full price snapshot preservation.
6. Boli speaks back confirmation in the shopkeeper's selected language using speech synthesis.

---

## 2. Technology Stack

- **Backend**: Java 21, Spring Boot 3.3.4, Spring Data JPA, Hibernate ORM, Bean Validation, Maven
- **Database**: MySQL 8.0, UTF8MB4 charset for Devanagari script, relational integrity, atomic transactions (`@Transactional`), `BigDecimal` financial calculations
- **Frontend**: React 18, Vite, React Router v6, Lucide Icons
- **Design System**: *Modern Khata Theme* (Ledger Teal `#24594B`, Ledger Ivory `#F7F4EC`, Paper White `#FFFEFA`, Receipt Terracotta `#C96B43`, Khata Sand `#E8DDC9`)
- **Voice Engine**: Browser Web Speech API for recognition + SpeechSynthesis API for voice feedback + Java Rule-Based Multilingual NLP Parser

---

## 3. Project Structure

```
Shopkeeper_Project/
├── backend/                                # Spring Boot 3 + Java 21 Backend
│   ├── pom.xml
│   ├── src/main/java/com/boli/
│   │   ├── BoliApplication.java            # Main runner & CORS configuration
│   │   ├── config/
│   │   │   └── DataInitializer.java        # Seeds initial shop, products & customers
│   │   ├── controller/
│   │   │   ├── CustomerController.java     # /api/customers
│   │   │   ├── ProductController.java      # /api/products
│   │   │   ├── TransactionController.java  # /api/transactions
│   │   │   ├── VoiceController.java        # /api/voice
│   │   │   ├── DashboardController.java    # /api/dashboard
│   │   │   └── ShopController.java         # /api/shop
│   │   ├── service/
│   │   │   ├── CustomerService.java
│   │   │   ├── ProductService.java
│   │   │   ├── TransactionService.java
│   │   │   ├── BillingService.java         # Unit conversion & price calculation
│   │   │   ├── VoiceCommandService.java    # Multilingual parser & intent detection
│   │   │   └── DashboardService.java
│   │   ├── repository/
│   │   │   ├── CustomerRepository.java
│   │   │   ├── ProductRepository.java
│   │   │   ├── ProductAliasRepository.java
│   │   │   ├── LedgerTransactionRepository.java
│   │   │   ├── TransactionItemRepository.java
│   │   │   └── ShopRepository.java
│   │   ├── entity/
│   │   │   ├── Shop.java
│   │   │   ├── Customer.java
│   │   │   ├── Product.java
│   │   │   ├── ProductAlias.java
│   │   │   ├── LedgerTransaction.java
│   │   │   └── TransactionItem.java
│   │   ├── dto/                            # Clean Request & Response DTOs
│   │   ├── enums/
│   │   │   ├── ProductUnit.java            # KG, G, LITRE, ML, PIECE, PACKET, BOX, etc.
│   │   │   ├── TransactionType.java        # CREDIT, PAYMENT, ADJUSTMENT
│   │   │   └── VoiceIntent.java            # ADD_CREDIT, RECORD_PAYMENT, CHECK_BALANCE, etc.
│   │   └── exception/
│   │       ├── GlobalExceptionHandler.java
│   │       └── ...
│   └── src/main/resources/
│       └── application.properties          # MySQL configuration & encoding
├── frontend/                               # React + Vite Frontend
│   ├── package.json
│   ├── vite.config.js                      # Configured with proxy to :8080
│   ├── src/
│   │   ├── App.jsx                         # Main router & layout
│   │   ├── index.css                       # Modern Khata theme stylesheet
│   │   ├── context/
│   │   │   └── LanguageContext.jsx         # English, Hindi, Marathi state & TTS
│   │   ├── utils/
│   │   │   └── translations.js             # Multilingual dictionary
│   │   ├── services/                       # API clients (customer, product, voice, etc.)
│   │   ├── components/
│   │   │   ├── Navbar.jsx                  # Top desktop navigation & language switcher
│   │   │   ├── MobileNav.jsx               # Mobile bottom bar with floating mic button
│   │   │   └── ReceiptModal.jsx            # Traditional Indian shop digital bill
│   │   └── pages/
│   │       ├── Dashboard.jsx               # Real stats, dues list & recent transactions
│   │       ├── VoiceKhata.jsx              # Smart Voice Assistant centerpiece
│   │       ├── Customers.jsx               # Customer Khata accounts & profiles
│   │       ├── Products.jsx                # Universal catalog & alias manager
│   │       ├── Transactions.jsx            # Ledger history & printable receipts
│   │       └── Settings.jsx                # Shop info & voice preferences
├── database_schema.sql                     # Full MySQL DDL & Seed Script
├── test_suite.ps1                          # Automated integration test runner
├── run-backend.bat                         # Windows launcher for Backend
├── run-frontend.bat                        # Windows launcher for Frontend
└── start-all.bat                           # 1-Click launcher for both services
```

---

## 4. Key Architectural & Financial Safeguards

1. **Database-Driven Pricing**:
   - Product rates are **always queried from the backend database**. The frontend is never trusted with prices or line total calculations.
2. **Historical Price Snapshotting**:
   - Each transaction item stores `priceSnapshot`, `productNameSnapshot`, and `lineTotal`. If the shopkeeper changes the catalog price of Rice from ₹60 to ₹65 later, historical receipts retain their original ₹60 rate.
3. **Draft Idempotency & Confirmation Safety**:
   - No financial transaction is recorded without an explicit confirmation action.
   - Previews generate a unique `draftId`. Duplicate confirmation requests (e.g. from network retries or double clicks) are safely rejected with `400 Bad Request`.
4. **Unit Conversion & Validation**:
   - Automatically converts compatible units: `500 g -> 0.5 kg`, `1000 ml -> 1 litre`.
   - Rejects incompatible conversions (e.g. attempting to sell Rice in pieces).
5. **Precision Arithmetic**:
   - All monetary amounts and quantities use `java.math.BigDecimal` with `RoundingMode.HALF_UP`. `double` is never used for financial data.

---

## 5. How to Run Locally

### Prerequisites
- **Java 21** installed (`java -version`)
- **Node.js 18+** & npm installed (`node -v`, `npm -v`)
- **MySQL 8.0** running locally with database `boli_db`

### Database Configuration (Secure & Safe)
1. Create the database in MySQL:
   ```sql
   CREATE DATABASE boli_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Copy `backend/src/main/resources/application-local.properties.example` to `backend/src/main/resources/application-local.properties` (or set environment variables `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`):
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/boli_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata&characterEncoding=UTF-8
   spring.datasource.username=root
   spring.datasource.password=your_mysql_password
   ```
   *(Note: `application-local.properties` is protected by `.gitignore` and will never be committed or uploaded to GitHub).*

### Quick Start (Windows)
Double-click:
```cmd
start-all.bat
```
This will launch:
1. Spring Boot Backend on `http://localhost:8080`
2. React Vite Frontend on `http://localhost:5173`
3. Automatically open `http://localhost:5173` in your default browser.

### Manual Commands

#### 1. Backend
```bash
cd backend
mvn spring-boot:run
```

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 6. Voice Commands Tested & Supported

### Credit / Purchase on Account
- **English**: `"Add 2 kg rice and 1 litre oil to Rahul's account"`
- **Hindi**: `"राहुल के खाते में 2 किलो चावल और 1 लीटर तेल लिख दो"`
- **Marathi**: `"राहुलच्या खात्यात 2 किलो तांदूळ आणि 1 लिटर तेल लिहून ठेवा"`
- **Mixed Hinglish**: `"Rahul ke account mein 2 kilo rice, 1 kilo sugar aur 1 litre oil add karo"`
  - *Result*: Identifies Rahul (prev balance: ₹200) -> Rice (₹120) + Sugar (₹45) + Oil (₹140) -> Total: ₹305 -> New Balance: ₹505.

### Payments
- **Hindi**: `"राहुल ने 500 रुपये दिए"`
- **Marathi**: `"राहुलने 500 रुपये दिले"`
- **English**: `"Rahul paid 500 rupees"`
  - *Result*: Balance reduces by ₹500.

### Check Balance
- **Hindi**: `"राहुल का बकाया बताओ"`
- **Marathi**: `"राहुलची बाकी किती आहे?"`
- **English**: `"Show Rahul's balance"`

### Daily Summary
- **Hindi**: `"आज का हिसाब बताओ"`
- **Marathi**: `"आजचा हिशोब सांगा"`
- **English**: `"Show today's sales"`

---

## 7. Automated Test Suite Verification

Run the included verification suite:
```powershell
powershell -ExecutionPolicy Bypass -File test_suite.ps1
```

All 6 core verification tests pass automatically:
- Hindi Voice Command with Alias (`चावल` -> Rice): **PASSED**
- Marathi Voice Command (`तांदूळ` -> Rice): **PASSED**
- Mixed Language Hinglish (`Maggi 2 packets`): **PASSED**
- Voice Payment Recording (`Rahul ne 300 rupaye diye`): **PASSED**
- Missing Product Detection (`kaju badam mix`): **PASSED**
- Historical Catalog Price Snapshot Auditing: **PASSED**
