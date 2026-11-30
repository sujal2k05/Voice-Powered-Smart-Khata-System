# 📖 Boli — Complete User & Operational Guide
### Multilingual Voice-Powered Smart Khata & Shop Management System

---

## 1. What is Boli?

In small Indian retail shops (kirana, general stores, stationery, hardware, mobile shops), shopkeepers traditionally face two frustrating options:
1. **Paper Khata Notebooks**: Prone to arithmetic errors, torn pages, lost records, and hours spent calculating customer dues at night.
2. **Traditional Accounting / POS Software**: Too complex, requiring manual keyboard typing and barcode scanning for every single transaction while customers are waiting in line.

**Boli** solves this by turning natural speech into structured accounting:
> **A shopkeeper speaks naturally in their everyday language (English, Hindi, Marathi, or Hinglish). Boli extracts the customer and products, looks up prices from the database, computes the bill, presents an itemized preview, and updates the customer's ledger upon confirmation.**

---

## 2. Quick Launch Guide

### 🚀 Starting Boli in 1 Click (Windows)
1. Ensure your local MySQL server is running.
2. Double-click the file **`start-all.bat`** in the project folder.
3. This will launch:
   - The Spring Boot backend on `http://localhost:8080`
   - The React Vite frontend on `http://localhost:5173`
   - Automatically open the application in your browser.

### 📱 Opening Boli on an Android Phone or Tablet
1. Connect your phone to the same Wi-Fi network as your computer.
2. Open Chrome on your phone and type your computer's IP address and port (e.g. `http://192.168.1.5:5173`).
3. Boli will load with a dedicated mobile-first interface featuring a sticky bottom bar and a prominent voice button.

---

## 3. The Golden Workflow (How Billing Works)

1. **Shopkeeper taps the Mic button** on screen.
2. **Speaks command naturally** (e.g., *"Rahul ko 2 kilo rice aur 1 litre oil de do"* or *"राहुल के खाते में 2 किलो चावल लिख दो"*).
3. **Recognized transcript appears** on screen (editable if needed).
4. **Boli Backend Engine**:
   - Identifies the Customer from your accounts.
   - Matches Products and multilingual aliases (e.g. `चावल` -> Rice).
   - Fetches prices directly from MySQL.
   - Performs unit conversions (e.g. 500 grams = 0.5 kg).
   - Computes item totals, subtotal, previous balance, and new balance.
5. **Bill Preview Card** is displayed for verification.
6. **Confirmation Safety**:
   - Tap **Cancel**: Discards the draft; no money or ledger is touched.
   - Tap **Confirm & Update Khata**: Atomically updates the customer's balance in MySQL, saves the transaction, and creates line items with price snapshots.
7. **Boli Speaks Success Feedback** in the selected language.

---

## 4. Tour of Application Screens

### 🏠 1. Dashboard (The Shop Command Center)
- **Total Customer Dues (₹)**: Highlighted in terracotta. Shows total outstanding credit owed across all customers.
- **Today's Sales (₹)**: Total value of goods sold on credit today.
- **Payments Received (₹)**: Highlighted in green. Cash or UPI payments received today.
- **Shop Network Count**: Real-time count of active customers and catalog products.
- **Quick Action Buttons**: 1-click access to Voice Khata, Add Customer, Add Product, and Transactions.
- **Customers with Pending Dues**: List of top customers with pending balances with a 1-click **"Reminder"** button to copy or send via WhatsApp.
- **Recent Transactions**: Real-time stream of today's purchases and payments with 1-click digital receipt view.

---

### 🎙️ 2. Voice Khata (Hands-Free Multi-Product Voice Assistant)
- **Wake Word Activation**: Say **"Hey Assistant"**, **"Hey Boli"**, or **"बोली"** to awaken the assistant hands-free.
- **Continuous Multi-Product List Dictation**: Speak multiple products one by one with natural pauses in between (e.g. *"राहुल के नाम 2 किलो आटा ... 1 लीटर तेल ... 2 पैकेट मैगी"*). The mic will not prematurely cut off!
- **"OVER" / "बस" Termination Keyword**: When your list of goods is complete, simply say **"OVER"** (or **"बस"**, **"हो गया"**, **"बस हो गया"**). The system instantly calculates the entire multi-item bill in one shot!
- **Voice Confirmation**: Once the itemized bill preview appears, simply say **"हाँ"** / **"Yes"** / **"कर दो"** to save to MySQL (or say **"रद्द करो"** / **"Cancel"** to discard).
- **Auto-Resume**: As soon as the transaction is saved, the mic re-opens automatically for the next customer.
- **Language Switcher**: Toggle between **English**, **हिंदी**, and **मराठी** at the top right anytime.
- **Editable Transcript Box**: Touch or click **"Edit"** if background shop noise caused a misheard word, or tap **"🏁 ओवर / बिल बनाएं"**.
- **Transaction Preview Card**: Itemized table showing Product, Qty, Unit, Unit Price, Line Total, Grand Total, and New Balance.
- **Audio Feedback**: Speaks aloud the summary in your chosen language using Web SpeechSynthesis.

---

### 👥 3. Customers (Digital Khata Ledger)
- **Search Bar**: Search by name or phone number.
- **"Pending Dues Only" Filter**: Quickly see who owes you money.
- **Customer Cards**: Shows name, phone, address, and color-coded balance badge (Red/Terracotta = Dues, Green = Clear).
- **Customer Profile & Full Ledger History**:
  - Click any customer to open their ledger history.
  - View lifetime statistics: **Total Purchases**, **Total Paid**, and **Current Balance**.
  - Review every past transaction itemized by date and time.
  - **"Record Payment" Button**: Record cash or UPI payments to reduce customer balance.
  - **"WhatsApp" Button**: Opens WhatsApp with pre-filled balance reminder text.
- **Add Customer Modal**: Create new customers with Name, Phone, and Address.

---

### 📦 4. Products (Universal Product Catalog)
Boli is not restricted to grocery shops. Add any product from any retail domain:
- **Search by Name or Alias**: Search "Rice", "Chawal", or "तांदूळ".
- **Category Filter**: Grocery, Stationery, Food & Beverages, Household, Electronics, Hardware, or custom categories.
- **Add Product Form**:
  - **Product Name**: e.g., "Wheat Flour", "Notebook", "Mobile Charger".
  - **Category**: Pick existing or type any new shop category.
  - **Unit**: Supports Kilogram (kg), Gram (g), Litre, Millilitre (ml), Piece, Packet, Box, Bottle, Dozen.
  - **Selling Price**: Base rate per unit.
  - **Aliases Manager**: Add spoken names in Hindi, Marathi, or English (e.g., for Sugar: add `sakhar`, `cheeni`, `चीनी`, `साखर`).
- **Quick Price Changer**: Update rates anytime. Historical receipts always retain the price snapshot from the day of purchase.
- **Active/Inactive Toggle**: Temporarily hide out-of-stock products without deleting transaction history.

---

### 🧾 5. Transactions & Digital Receipts
- **Auditable Ledger**: Filter by All, Credit (Sales) Only, or Payments Only.
- **Digital Receipt Modal**:
  - Traditional Indian shop receipt layout with store header, customer details, receipt number, date, line items, and balances.
  - **Print Receipt**: Formatted print layout for standard or thermal receipt printers.
  - **Share Receipt**: Shares receipt text natively on mobile or via WhatsApp.
  - **Copy Receipt**: Copies structured text to clipboard for SMS.

---

### ⚙️ 6. Settings
- **Shop Profile**: Customize Shop Name, Owner Name, Contact Phone, and Default Language.
- **Voice Preferences**: Toggle voice audio confirmation on or off. Test speech output.
- **Architecture Info**: Live backend connection status and database engine details.

---

## 5. Master Spoken Command Handbook

### A. Credit Purchases (Adding to Customer's Khata)

| Language | Spoken Example | What Boli Does |
|---|---|---|
| **English** | `"Add 2 kg rice and 1 litre oil to Rahul's account"` | Extracts Rahul. Fetches Rice (₹60) and Oil (₹140). Previews ₹260 bill. |
| **Hindi** | `"राहुल के खाते में 2 किलो चावल और 1 लीटर तेल लिख दो"` | Matches `राहुल` -> Rahul, `चावल` -> Rice. Computes ₹260. |
| **Marathi** | `"राहुलच्या खात्यात 2 किलो तांदूळ आणि 1 लिटर तेल लिहून ठेवा"` | Matches `राहुलच्या` -> Rahul, `तांदूळ` -> Rice. Computes ₹260. |
| **Hinglish** | `"Rahul ke account mein 2 kilo rice, 1 kilo sugar aur 1 litre oil add karo"` | Extracts 3 items: 2kg Rice (₹120) + 1kg Sugar (₹45) + 1L Oil (₹140) = ₹305. |
| **Fractions** | `"Rahul ko aadha kilo sugar aur pav kilo chawal de do"` | Converts `aadha` to 0.5 kg (₹22.50) and `pav` to 0.25 kg (₹15.00). |
| **Gram Conversion**| `"Rahul ko 500 gram sugar aur 250 gram rice de do"` | Automatically converts 500g -> 0.5 kg and 250g -> 0.25 kg. |

### B. Recording Customer Payments

| Language | Spoken Example | What Boli Does |
|---|---|---|
| **English** | `"Rahul paid 500 rupees"` | Identifies Rahul. Previews ₹500 payment. Reduces outstanding balance by ₹500. |
| **Hindi** | `"राहुल ने 500 रुपये दिए"` or `"राहुल के 300 रुपये जमा करो"` | Sets intent `RECORD_PAYMENT`, amount ₹500, previews updated balance. |
| **Marathi** | `"राहुलने 500 रुपये दिले"` or `"राहुलने 300 रुपये जमा केले"` | Sets intent `RECORD_PAYMENT`, amount ₹500, previews updated balance. |

### C. Checking Customer Balance

| Language | Spoken Example | What Boli Does |
|---|---|---|
| **English** | `"Show Rahul's balance"` or `"How much does Rahul owe?"` | Displays Rahul's current balance and speaks it aloud. |
| **Hindi** | `"राहुल का बकाया बताओ"` or `"राहुल के खाते में कितने पैसे बाकी हैं?"` | Shows and speaks: *"राहुल का बकाया ₹505 है।"* |
| **Marathi** | `"राहुलचे बाकी पैसे किती आहेत?"` or `"राहुलच्या खात्यात किती बाकी आहे?"` | Shows and speaks: *"राहुलचे बाकी ₹505 आहे."* |

### D. Daily Shop Summary

| Language | Spoken Example | What Boli Does |
|---|---|---|
| **English** | `"Show today's sales"` or `"How much money did I receive today?"` | Pulls today's total credit sales, payments, and transaction count. |
| **Hindi** | `"आज का हिसाब बताओ"` or `"आज कितनी बिक्री हुई?"` | Speaks today's total sales and payments received in Hindi. |
| **Marathi** | `"आजचा हिशोब सांगा"` or `"आज किती विक्री झाली?"` | Speaks today's total sales and payments received in Marathi. |

---

## 6. How Boli Handles Real-World Shop Scenarios

1. **Two Customers Have the Same First Name (Ambiguity)**:
   - If you say *"Rahul ko 1 litre oil de do"* and you have "Rahul Sharma" and "Rahul Verma", Boli asks you to choose by displaying both customer cards with their phone numbers and current balances.
2. **Product Not in Catalog**:
   - If you speak an item not yet in your catalog, Boli displays an instant **"Quick Add Product"** popup right on screen. You enter the rate and unit, tap Add, and Boli immediately recalculates the bill.
3. **Customer Pays More Than Their Due Balance**:
   - Boli displays a helpful alert stating that the payment exceeds dues, and records the extra as an advance balance.
4. **Accidental Double-Click**:
   - Previews use unique, single-use draft IDs. Duplicate confirm submissions are rejected to prevent double charges.
