# LapStore Smart Repair & Resale — Complete Project Documentation

---

## 1. Project Overview

**LapStore Smart Repair & Resale** is a full-stack MERN web application that provides an integrated platform for:
- **Buying** new and second-hand laptops
- **Selling** used laptops through a verified workflow
- **Repairing** laptops via certified technicians
- **AI-powered diagnostics** for laptop issues
- **Marketplace** for peer-to-peer laptop resale

The platform supports **three user roles**: **Customer**, **Technician**, and **Admin**, each with dedicated dashboards and workflows.

---

## 2. Technology Stack

### 2.1 Languages Used (3 Languages)

| # | Language | Where Used |
|---|----------|-----------|
| 1 | **JavaScript (ES6+)** | Frontend (React) and Backend (Node.js) — primary language for the entire stack |
| 2 | **HTML5** | JSX templates in React components, page structure, semantic elements |
| 3 | **CSS3** | Styling for all 50+ pages, animations, responsive design, theming system |

---

### 2.2 Frontend Technologies (12 Libraries/Frameworks)

| # | Technology | Version | Purpose |
|---|-----------|---------|---------|
| 1 | **React.js** | 19.1.0 | Core UI library — component-based architecture for building the SPA |
| 2 | **React Router DOM** | 6.30.1 | Client-side routing — handles navigation between 50+ pages without page reloads |
| 3 | **Axios** | 1.10.0 | HTTP client — makes API calls to the backend with interceptors for auth token refresh |
| 4 | **Framer Motion** | 12.38.0 | Animation library — page transitions, carousel animations, hover effects |
| 5 | **React Icons** | 5.5.0 | Icon library — provides Feather Icons (Fi*), Font Awesome (Fa*), Hero Icons (Hi*) |
| 6 | **Formik** | 2.4.6 | Form management — handles complex forms like signup, repair booking, sell laptop |
| 7 | **Yup** | 1.6.1 | Schema validation — validates form inputs (email format, password strength, etc.) |
| 8 | **Socket.IO Client** | 4.8.1 | Real-time communication — live chat between buyers/sellers and inquiry notifications |
| 9 | **jsPDF** | 4.2.1 | PDF generation — generates downloadable payment receipts for users |
| 10 | **DOMPurify** | 3.3.0 | XSS protection — sanitizes any user-generated HTML content to prevent script injection |
| 11 | **React Scripts** | 5.0.1 | Build tooling — CRA (Create React App) configuration for webpack, babel, and dev server |
| 12 | **Web Vitals** | 2.1.4 | Performance monitoring — measures Core Web Vitals (LCP, FID, CLS) |

---

### 2.3 Backend Technologies (16 Libraries/Frameworks)

| # | Technology | Version | Purpose |
|---|-----------|---------|---------|
| 1 | **Node.js** | — | JavaScript runtime — executes server-side code |
| 2 | **Express.js** | 5.2.1 | Web framework — handles API routes, middleware, request/response pipeline |
| 3 | **MongoDB** | — | NoSQL database — stores all application data (users, laptops, orders, repairs) |
| 4 | **Mongoose** | 8.23.0 | MongoDB ODM — defines schemas, models, and database queries with validation |
| 5 | **JSON Web Token (JWT)** | 9.0.3 | Authentication — generates and verifies access/refresh tokens for user sessions |
| 6 | **bcryptjs** | 3.0.3 | Password hashing — securely hashes passwords with salt before storing in DB |
| 7 | **Nodemailer** | 8.0.2 | Email service — sends OTP verification, order confirmations, admin notifications |
| 8 | **Razorpay** | 2.9.6 | Payment gateway SDK — processes online payments for laptop purchases and repairs |
| 9 | **Cloudinary** | 2.5.1 | Cloud image storage — uploads and serves laptop images, profile photos, sell request photos |
| 10 | **Multer** | 2.1.1 | File upload middleware — handles multipart/form-data for image uploads |
| 11 | **multer-storage-cloudinary** | 4.0.0 | Multer-Cloudinary bridge — directly uploads files from Multer to Cloudinary |
| 12 | **Socket.IO** | 4.8.1 | Real-time engine — WebSocket-based chat system for buyer-seller communication |
| 13 | **Helmet** | 8.1.0 | Security headers — sets HTTP headers (CSP, HSTS, X-Frame) to prevent common attacks |
| 14 | **express-rate-limit** | 8.3.1 | Rate limiting — prevents brute force attacks (50 auth attempts / 500 API calls per 15 min) |
| 15 | **express-mongo-sanitize** | 2.2.0 | NoSQL injection prevention — sanitizes user input to prevent MongoDB operator injection |
| 16 | **cookie-parser** | 1.4.7 | Cookie handling — parses cookies for refresh token storage |

---

### 2.4 Development Tools (4 Tools)

| # | Tool | Purpose |
|---|------|---------|
| 1 | **Nodemon** | Auto-restarts the backend server on file changes during development |
| 2 | **dotenv** | Loads environment variables from `.env` file for secure configuration |
| 3 | **ESLint** | JavaScript linting — enforces code quality and catches errors |
| 4 | **Express Validator** | Server-side input validation — validates request body, params, and queries |

---

## 3. External APIs & Services (4 APIs)

### 3.1 Razorpay Payment Gateway
| Detail | Value |
|--------|-------|
| **Key** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| **Purpose** | Processes online payments for laptop purchases and repair service payments |
| **How it works** | 1. Backend creates a Razorpay order with amount → 2. Frontend opens Razorpay checkout modal → 3. User completes payment → 4. Backend verifies the payment signature → 5. Order is confirmed |
| **Used in** | `Checkout.js`, `RepairPayment.js`, `paymentController.js`, `repairPaymentController.js` |

### 3.2 Cloudinary Image CDN
| Detail | Value |
|--------|-------|
| **Keys** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Purpose** | Cloud-based image storage and delivery for all product and profile images |
| **How it works** | Images are uploaded via Multer middleware → piped to Cloudinary → returns a public URL stored in MongoDB |
| **Used in** | Profile photos, laptop product images, sell laptop photos, technician repair photos |

### 3.3 Gmail SMTP (via Nodemailer)
| Detail | Value |
|--------|-------|
| **Keys** | `EMAIL_USER`, `EMAIL_PASS` (Gmail App Password) |
| **Purpose** | Sends transactional emails from the platform |
| **Types of emails sent** | OTP verification, password reset, order confirmation, repair status updates, sell request notifications, admin alerts, technician assignment notifications |
| **Used in** | `emailService.js` — centralized email service with 20+ styled HTML email templates |

### 3.4 MongoDB (Local Instance)
| Detail | Value |
|--------|-------|
| **URI** | `mongodb://127.0.0.1:27017/laptopdb` |
| **Purpose** | Primary database storing all application data |
| **Collections** | Users, Laptops, Orders, RepairRequests, SellRequests, Payments, Notifications, Inquiries, CustomOffers, Wallets, Reviews, AccountRequests |

---

## 4. Database Models (12 Models)

| # | Model | File | Key Fields | Purpose |
|---|-------|------|-----------|---------|
| 1 | **User** | `User.js` | name, email, password, role, profileSections, address, isAdmin | Stores all user accounts (customer, technician, admin) |
| 2 | **Laptop** | `Laptop.js` | model, brand, price, specs, images, condition, isListed | Product catalog for new and second-hand laptops |
| 3 | **Order** | `Order.js` | userId, items, totalAmount, status, trackingSteps, paymentStatus | Tracks laptop purchase orders with delivery tracking |
| 4 | **RepairRequest** | `RepairRequest.js` | customerEmail, laptopBrand, issueDescription, status, technicianId, price | Complete repair lifecycle from booking to completion |
| 5 | **SellRequest** | `SellRequest.js` | userId, laptopDetails, images, status, offeredPrice | Sell laptop workflow with physical verification |
| 6 | **Payment** | `Payment.js` | userId, amount, paymentType, transactionId, paymentStatus | Records all financial transactions |
| 7 | **Notification** | `Notification.js` | userId, type, message, status, relatedId | Inbox notifications for repair/sell updates |
| 8 | **Inquiry** | `Inquiry.js` | buyerId, sellerId, laptopId, messages, status | Buyer-seller chat threads for marketplace |
| 9 | **CustomOffer** | `CustomOffer.js` | buyerId, sellerId, laptopId, amount, status | Price negotiation offers on marketplace |
| 10 | **Wallet** | `Wallet.js` | userId, balance, transactions | Seller earnings and withdrawal tracking |
| 11 | **Review** | `Review.js` | userId, userName, rating, text, serviceType, status | Customer reviews with admin moderation |
| 12 | **AccountRequest** | `AccountRequest.js` | userId, type, status | Account deactivation/reactivation requests |

---

## 5. Complete Application Flow (Frontend → Backend)

### 5.1 Authentication Flow
```
User visits /login or /signup
    → Frontend validates input (Formik + Yup)
    → POST /api/v1/auth/register or /api/v1/auth/login
    → Backend hashes password (bcryptjs) & creates JWT tokens
    → Access token stored in localStorage, Refresh token in HTTP-only cookie
    → OTP sent to email (Nodemailer) for verification
    → User redirected to Dashboard based on role
```

### 5.2 Laptop Purchase Flow
```
User browses /shop-laptops → clicks a laptop → /laptop/:id
    → GET /api/v1/laptops/:id (fetches product details)
    → User clicks "Add to Cart" → Cart stored in localStorage
    → User proceeds to /checkout → fills shipping address
    → POST /api/v1/payment/create-order (Razorpay order created)
    → Razorpay checkout modal opens → User pays
    → POST /api/v1/payment/verify (verifies payment signature)
    → Order created in MongoDB → Email confirmation sent
    → User tracks order in Dashboard → /dashboard (My Orders tab)
```

### 5.3 Repair Booking Flow
```
User visits /book-repair → fills repair form
    → POST /api/v1/repairs (creates RepairRequest)
    → Admin notified via email + dashboard notification
    → Admin assigns a technician
    → Technician receives repair in /technician/dashboard
    → Workflow: Pending → In Progress → Diagnosed → Price Proposed
    → User accepts/rejects price in /inbox
    → Technician completes repair → uploads proof photos
    → POST /api/v1/repair/payment (Razorpay payment for repair)
    → Repair marked complete → User can leave a review
```

### 5.4 Sell Laptop Flow
```
User visits /sell-laptop → fills laptop details + uploads photos
    → POST /api/v1/sell-request (images uploaded to Cloudinary)
    → Admin receives request in dashboard → reviews
    → Admin sends physical verification request to user
    → User agrees/disagrees in /sell-inbox
    → Admin inspects laptop → offers price
    → User accepts offer → laptop listed on /marketplace
    → Buyer can inquire, chat, make offers → purchase via checkout
    → Seller receives amount in /wallet → can request withdrawal
```

### 5.5 AI Diagnostics Flow
```
User visits /ai-diagnostics → selects laptop brand & issue
    → Frontend runs diagnostic algorithm (client-side)
    → Analyzes symptoms → generates diagnosis report
    → Suggests possible solutions + repair cost estimate
    → Option to directly book a repair from diagnostics result
```

### 5.6 Marketplace & Chat Flow
```
Seller lists laptop → appears on /marketplace
    → Buyer clicks "Inquire" → creates Inquiry thread
    → Real-time chat via Socket.IO (buyer ↔ seller)
    → Buyer can make a Custom Offer → seller accepts/rejects
    → Admin monitors all chats → can disable inappropriate ones
    → Purchase completes → seller wallet credited
```

### 5.7 Review System Flow
```
User goes to Dashboard → Reviews tab
    → Fills: Service Type, Star Rating, Title, Review Text
    → POST /api/v1/reviews (saved with status='pending')
    → Admin sees review in "Customer Reviews" tab
    → Admin approves → review appears on homepage carousel
    → Homepage fetches GET /api/v1/reviews/approved
```

---

## 6. API Routes Summary (18 Route Files, 100+ Endpoints)

| # | Route File | Base Path | Key Endpoints |
|---|-----------|-----------|---------------|
| 1 | `authRoutes.js` | `/api/v1/auth` | POST /register, POST /login, POST /refresh, POST /verify-otp |
| 2 | `userRoutes.js` | `/api/v1/users` | GET /profile, PUT /update-profile, POST /upload-photo, PUT /change-password, POST /request-technician-approval |
| 3 | `laptopRoutes.js` | `/api/v1/laptops` | GET /, GET /:id, POST / (admin), PUT /:id (admin), DELETE /:id (admin) |
| 4 | `repairRoutes.js` | `/api/v1/repairs` | POST /, GET /user/:email, GET /admin/all, PUT /:id/assign |
| 5 | `orderRoutes.js` | `/api/v1/orders` | GET /user/:email, GET /admin/all, PUT /:id/status |
| 6 | `sellRequestRoutes.js` | `/api/v1` | POST /sell-request, GET /sell-requests, PUT /sell-request/:id |
| 7 | `paymentRoutes.js` | `/api/v1/payment` | POST /create-order, POST /verify, GET /history |
| 8 | `adminRoutes.js` | `/api/v1/admin` | GET /stats, GET /users, PUT /users/:id, DELETE /users/:id |
| 9 | `repairPaymentRoutes.js` | `/api/v1/repair` | POST /payment/create, POST /payment/verify |
| 10 | `repairBookingRoutes.js` | `/api/v1/repair-booking` | POST /, PUT /:id/accept, PUT /:id/complete |
| 11 | `inboxRoutes.js` | `/api/v1/user` | GET /inbox, POST /inbox/:id/accept, POST /inbox/:id/cancel |
| 12 | `repairWorkflowRoutes.js` | `/api/v1/repair-workflow` | PUT /:id/status, PUT /:id/propose-price, PUT /:id/complete |
| 13 | `marketplaceRoutes.js` | `/api/v1/marketplace` | GET /laptops, POST /list, PUT /:id/sold |
| 14 | `inquiryRoutes.js` | `/api/v1/marketplace` | POST /inquire, GET /inquiries/:id, POST /inquiries/:id/message |
| 15 | `offerRoutes.js` | `/api/v1/marketplace` | POST /offer, PUT /offer/:id/accept, PUT /offer/:id/reject |
| 16 | `walletRoutes.js` | `/api/v1` | GET /wallet, POST /wallet/withdraw |
| 17 | `reviewRoutes.js` | `/api/v1/reviews` | GET /approved, POST /, GET /my-reviews, PUT /admin/:id/approve |
| 18 | `adminPurchaseRoutes.js` | `/api/v1/admin` | GET /purchases |

---

## 7. Security Measures Implemented

| # | Measure | Implementation |
|---|---------|---------------|
| 1 | **JWT Authentication** | Access token (short-lived) + Refresh token (HTTP-only cookie) |
| 2 | **Password Hashing** | bcryptjs with salt rounds for all stored passwords |
| 3 | **Rate Limiting** | 50 auth attempts / 500 API calls per 15 minutes per IP |
| 4 | **Input Sanitization** | express-mongo-sanitize prevents NoSQL injection |
| 5 | **XSS Protection** | DOMPurify on frontend, Helmet security headers on backend |
| 6 | **CORS** | Whitelist-based origin validation (localhost:3000 only) |
| 7 | **Request Validation** | express-validator on all POST/PUT routes |
| 8 | **Role-Based Access** | AdminRoute, UserRoute, TechnicianRoute guards on frontend + auth middleware on backend |
| 9 | **File Upload Validation** | Multer file type/size restrictions for image uploads |
| 10 | **Token Validation** | JWT format verification + dangerous character detection |

---

## 8. Frontend Page Count & Structure

| Category | Pages | Examples |
|----------|-------|---------|
| **Public Pages** | 12 | Home, Shop, Marketplace, About, Contact, Terms, Privacy, AI Diagnostics Info, Brand Pages, Laptop Details, Login, Signup |
| **Customer Dashboard** | 14 | Dashboard, My Orders, My Bookings, Inbox, Sell Inbox, Track Status, Payments, Reviews, Profile Progress, Profile Dashboard, Change Password, Cart, Checkout, Wallet |
| **Admin Dashboard** | 14 | Dashboard Overview, Inbox, Repair Requests, Inquiry Monitor, Customer Reviews, Add Laptop, Manage Laptops, All Orders, Laptop Purchases, All Purchases, Repair Payments, Manage Users, Technician Requests, Sell Requests |
| **Technician Dashboard** | 6 | Dashboard, Pending Requests, Active Repairs, Repair Requests, Earnings, Profile Progress |
| **Total** | **~46 unique pages** | |

---

## 9. Key Features Summary

1. **Multi-Role Authentication** — Customer, Technician, Admin with separate dashboards
2. **E-Commerce** — Buy laptops with Razorpay payments, order tracking, delivery status
3. **Repair Booking System** — 10-step repair lifecycle from booking to payment
4. **Sell Laptop Workflow** — Photo upload, admin review, physical verification, marketplace listing
5. **Peer-to-Peer Marketplace** — User-listed second-hand laptops with chat and offer system
6. **Real-Time Chat** — Socket.IO powered buyer-seller messaging
7. **AI Diagnostics** — Symptom-based laptop problem diagnosis tool
8. **Payment System** — Razorpay integration for purchases and repair payments
9. **PDF Receipt Generation** — Downloadable payment receipts via jsPDF
10. **Profile Completion System** — 5-section progress tracker (30+20+20+15+15=100%)
11. **Review System** — Customer reviews with admin moderation, homepage display
12. **Email Notifications** — 20+ styled HTML email templates for all events
13. **Admin Panel** — Complete management of users, orders, repairs, reviews, inquiries
14. **Wallet System** — Seller earnings tracking with withdrawal requests
15. **Theme System** — Multiple color themes (dark mode, light mode, custom themes)
16. **Responsive Design** — Mobile-first approach, works on all screen sizes

---

## 10. How to Explain the Project to External Examiner

### Opening Statement (30 seconds)
> "LapStore Smart Repair & Resale is a full-stack MERN web application that I built to solve the problem of fragmented laptop services. Instead of visiting separate platforms to buy, sell, or repair a laptop, users can do everything from one platform. It has three types of users — customers, technicians, and admins — each with their own dashboard and workflow."

### Technical Walkthrough (3-4 minutes)

**Step 1 — Show the Homepage:**
> "The frontend is built with React 19 using component-based architecture. This is the landing page with an animated hero section, a marketplace banner carousel that auto-rotates through listed laptops, service cards, brand sections, and a real customer review section that pulls data from our MongoDB database."

**Step 2 — Demonstrate Authentication:**
> "I've implemented JWT-based authentication with access and refresh tokens. The access token is short-lived and stored in localStorage, while the refresh token is in an HTTP-only cookie. When a user signs up, an OTP is sent to their email using Nodemailer with Gmail SMTP. I use bcryptjs for password hashing."

**Step 3 — Show a Purchase Flow:**
> "When a user buys a laptop, the backend creates a Razorpay order. The frontend opens Razorpay's checkout modal. After payment, the signature is verified server-side to prevent tampering. The order gets tracked through 5 stages — Placed, Processing, Shipped, Out for Delivery, Delivered."

**Step 4 — Show the Repair Workflow:**
> "The repair system has a 10-step lifecycle. A customer books a repair, the admin assigns a technician, the technician diagnoses the issue, proposes a price, and upon acceptance, repairs the laptop. Real-time status updates are sent via email and dashboard notifications."

**Step 5 — Show the Sell & Marketplace Flow:**
> "Users can sell their old laptops by uploading photos to Cloudinary. The admin verifies the laptop physically, offers a price, and lists it on the marketplace. Other users can browse, inquire via real-time Socket.IO chat, make counter-offers, and purchase."

**Step 6 — Show the Admin Dashboard:**
> "The admin has a comprehensive dashboard to manage everything — users, orders, repairs, sell requests, marketplace inquiries, customer reviews, payments, and technician approvals. This gives complete oversight of the platform."

**Step 7 — Mention Security:**
> "I've implemented multiple security layers — Helmet for HTTP headers, rate limiting to prevent brute force, MongoDB sanitization to prevent NoSQL injection, DOMPurify for XSS prevention, and role-based access control on both frontend and backend."

---

## 11. Potential External Questions & Answers (15 Questions)

---

### Q1: What is the architecture of your application?
**Answer:** The project follows a **MERN Stack architecture** — MongoDB as the database, Express.js as the backend framework, React.js for the frontend, and Node.js as the runtime. The frontend is a Single Page Application (SPA) that communicates with the backend REST API. The architecture follows the **MVC pattern** — Models (Mongoose schemas), Controllers (business logic), and Routes (API endpoints). The frontend uses React's component-based architecture with Context API for state management (AuthContext and ThemeContext).

---

### Q2: How does your authentication system work?
**Answer:** I use **JWT (JSON Web Token) dual-token authentication**. When a user logs in, the server generates two tokens: an **access token** (short-lived, stored in localStorage, sent via Authorization header) and a **refresh token** (longer-lived, stored in HTTP-only cookie). When the access token expires, the frontend's Axios interceptor automatically calls the `/auth/refresh` endpoint to get a new access token without user interruption. Passwords are hashed using **bcryptjs** with salt rounds before storing in MongoDB. For signup, **email OTP verification** is required using Nodemailer.

---

### Q3: How does the payment system work?
**Answer:** I integrated **Razorpay payment gateway**. The flow is: (1) User initiates checkout → (2) Backend calls Razorpay SDK to create an Order with amount in paisa → (3) Frontend receives the order ID and opens Razorpay's checkout modal → (4) User completes payment using UPI/card/net banking → (5) Razorpay sends payment details back → (6) Backend **verifies the payment signature** using HMAC-SHA256 to prevent tampering → (7) On successful verification, the Order status is updated to 'paid' and a confirmation email is sent. This is used for both laptop purchases and repair payments.

---

### Q4: How do you handle file uploads (images)?
**Answer:** I use **Multer** as the file upload middleware combined with **multer-storage-cloudinary** to directly upload images to **Cloudinary's cloud storage**. When a user uploads a laptop photo or profile picture, Multer parses the multipart/form-data, validates the file type (only images allowed) and size limit, then streams it directly to Cloudinary. Cloudinary returns a public URL which is stored in MongoDB. This approach avoids storing files on the server and provides CDN-based delivery with automatic optimization.

---

### Q5: How does the real-time chat work?
**Answer:** The chat system uses **Socket.IO** for real-time bidirectional communication. When a buyer inquires about a marketplace laptop, an Inquiry document is created in MongoDB. Both buyer and seller connect to the Socket.IO server, which maintains persistent WebSocket connections. When either party sends a message, it's emitted through the socket, delivered instantly to the other user, and simultaneously persisted to MongoDB. The Socket.IO server is initialized alongside the Express HTTP server using `http.createServer()`.

---

### Q6: What security measures have you implemented?
**Answer:** Multiple layers: (1) **Helmet** sets HTTP security headers (Content-Security-Policy, X-Frame-Options, etc.) (2) **Rate limiting** — 50 auth attempts and 500 API calls per 15 minutes per IP to prevent brute force (3) **express-mongo-sanitize** prevents NoSQL injection by removing MongoDB operators ($gt, $eq) from user input (4) **DOMPurify** on frontend sanitizes any HTML to prevent XSS (5) **JWT validation** checks token format and dangerous characters (6) **bcryptjs** for password hashing (7) **CORS whitelist** — only localhost:3000 is allowed (8) **Role-based middleware** — `auth`, `isAdmin`, `isApprovedTechnician` guards on routes.

---

### Q7: Explain the role-based access control in your project.
**Answer:** There are **three roles**: Customer, Technician, and Admin. On the **backend**, the `auth` middleware extracts the JWT from the Authorization header, verifies it, and attaches the user info (userId, role, isAdmin) to `req.user`. Then role-specific middleware like `isAdmin` or `isApprovedTechnician` checks the user's role before allowing access. On the **frontend**, wrapper components like `<AdminRoute>`, `<UserRoute>`, and `<TechnicianRoute>` check the user's role from AuthContext and redirect unauthorized users. This creates a double protection layer — API calls fail even if someone bypasses the frontend guards.

---

### Q8: How does the repair workflow function end-to-end?
**Answer:** The repair lifecycle has **10 states**: (1) Customer submits repair request → (2) Admin receives notification, reviews, and assigns a technician → (3) Technician accepts the repair in their dashboard → (4) Status moves to 'In Progress' → (5) Technician diagnoses the issue → (6) Proposes a repair price to the customer → (7) Customer accepts/rejects in their inbox → (8) If accepted, technician starts repairing → (9) Repair completed, proof photos uploaded → (10) Customer makes repair payment via Razorpay → (11) Repair marked as 'Closed'. At each step, **email notifications** are sent and **dashboard status** is updated in real-time.

---

### Q9: What is the purpose of the AI Diagnostics feature?
**Answer:** The AI Diagnostics tool allows users to **self-diagnose laptop issues** before booking a repair. Users select their laptop brand, describe symptoms (e.g., overheating, screen flickering, slow boot), and the system analyzes the input against a knowledge base of common laptop problems. It generates a **diagnosis report** with possible causes, severity level, estimated repair cost, and suggested solutions. Users can then directly book a repair from the results page. This reduces unnecessary repair bookings and helps users understand their laptop's condition.

---

### Q10: How is the sell laptop marketplace working?
**Answer:** The sell flow has multiple stages: (1) **User submits** a sell request with laptop details + photos (uploaded to Cloudinary) → (2) **Admin reviews** the request in their dashboard → (3) Admin sends a **physical verification request** → (4) User **agrees/disagrees** in their sell inbox → (5) If agreed, admin inspects the laptop and **offers a price** → (6) User **accepts** the offer → (7) Admin **lists the laptop** on the marketplace with a condition badge (Good/Excellent/Fair) → (8) Other users can browse, chat with the seller, make counter-offers → (9) Upon sale, the **seller's wallet is credited**. The seller can then request withdrawal of the amount.

---

### Q11: How do you manage state in your React application?
**Answer:** I use a combination of: (1) **React Context API** for global state — `AuthContext` manages login/logout/role info, `ThemeContext` manages the theme (dark mode, light mode, etc.) (2) **Local component state** (useState) for page-specific data like form inputs, loading states, and API responses (3) **localStorage** for persisting the JWT access token and cart items (4) **HTTP-only cookies** for the refresh token. I chose Context API over Redux because the app's global state needs are simple (auth + theme), and most data is fetched and used within individual components.

---

### Q12: Explain how the email notification system works.
**Answer:** I built a centralized **emailService.js** with 20+ HTML email templates. It uses **Nodemailer** configured with Gmail SMTP (using an App Password for secure authentication). Different events trigger different emails: signup OTP, password reset, order confirmation, repair status updates, sell request notifications, admin alerts, technician assignment, and review approvals. Each email has a professionally styled HTML template with the LapStore branding. The admin also receives email notifications for critical events like new repair requests and sell requests via the `ADMIN_NOTIFY_EMAIL` env variable.

---

### Q13: What database design patterns did you use?
**Answer:** (1) **Referenced relationships** — the User model is referenced by Orders, Repairs, SellRequests via ObjectId (instead of embedding all data) (2) **Pre-save hooks** — OrderSchema has a `pre('save')` hook to auto-initialize tracking steps (3) **Indexing** — Review model has compound indexes on `{ status, showOnHomepage }` for fast homepage queries (4) **Schema validation** — Mongoose enums restrict fields to valid values (e.g., status can only be 'pending'|'approved'|'rejected') (5) **Timestamps** — `{ timestamps: true }` auto-adds createdAt/updatedAt to all models (6) **Virtuals & computed fields** — Profile completion is dynamically calculated from user data, not stored as a static field.

---

### Q14: How does the responsive design work?
**Answer:** I use **vanilla CSS** with CSS variables for theming, media queries for responsiveness, and CSS Grid/Flexbox for layouts. The theme system defines CSS variables (--bg-primary, --text-primary, --border-color, etc.) that change based on the selected theme stored in ThemeContext. For responsive design, I use **mobile-first media queries** that progressively enhance for larger screens. Key breakpoints are at 768px (tablet) and 480px (mobile). Animations use CSS `@keyframes` and Framer Motion for React-specific transitions.

---

### Q15: If you were to deploy this project, what would you need?
**Answer:** For deployment, I would need: (1) **Frontend** — Deploy the React build to a service like Vercel or Netlify (run `npm run build` to create static files) (2) **Backend** — Deploy the Node.js/Express server on a platform like Render, Railway, or AWS EC2 (3) **Database** — Move from local MongoDB to **MongoDB Atlas** (cloud-hosted cluster) (4) **Environment** — Update all environment variables (MongoDB URI, Razorpay production keys, allowed CORS origins, etc.) (5) **Domain** — Point a custom domain to both frontend and backend (6) **SSL** — HTTPS would be handled by the hosting platform. The `.env.example` file already documents all required configuration for deployment.

---

## 12. Project File Statistics

| Metric | Count |
|--------|-------|
| Frontend Pages (.js) | ~46 |
| Frontend CSS Files | ~35 |
| React Components | 19 |
| Backend Models | 12 |
| Backend Route Files | 18 |
| Backend Controllers | 19 |
| Backend Middleware | 7 |
| Backend Services | 3 |
| Total API Endpoints | 100+ |
| Total Files | 200+ |

---

*Document prepared for academic submission — LapStore Smart Repair & Resale Platform*
*Technology: MERN Stack (MongoDB, Express.js, React.js, Node.js)*
