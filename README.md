
# 🏟️ CourtNest — Court Booking Web App

## 🚀 Live Project Link
[![Live Demo](https://img.shields.io/badge/Live%20Demo-%20-%2300C853?style=for-the-badge&logo=appveyor)](https://courtnest.netlify.app/)

---

## 📌 Project Overview

The backend powers a role-based booking system and handles secure data flow between users and the frontend. It uses **JWT authentication**, **Firebase Admin SDK**, **MongoDB**, and **Stripe** for seamless booking and payment experience.

---

## 👤 Admin Access

To access the Admin Dashboard:

- **Email:** `admin@gmail.com`  
- **Password:** `123456`

---

## 🖼️ Project Banner

![CourtNest Banner](https://github.com/Programming-Hero-Web-Course4/b11a12-server-side-saidebinsabid/blob/main/courtnest.png)

---

# 🛠️ CourtNest Server

This is the backend for the **CourtNest** court booking platform, built with Express.js and MongoDB. It provides APIs for user management, court bookings, Stripe payments, announcements, coupons, and authentication.

---

## ⚙️ Key Features

- JWT-based secure login system
- Firebase Admin SDK for user verification
- Role-based API access (User, Member, Admin)
- Stripe payment gateway integration
- Coupon management system
- Admin dashboard data statistics
- RESTful endpoints for court, booking, announcement, and user operations
- Vercel serverless deployment-ready

---

## 📁 Server-Side Folder Structure

```bash
courtnest-server/
├── .vercel/
├── node_modules/
├── .env
├── .gitignore
├── courtnest-client-firebase-adminsdk-*.json
├── index.js
├── vercel.json
├── package.json
├── package-lock.json
```

## 🧪 Challenges Faced

- Creating and verifying **JWT tokens** stored in cookies.
- Handling **role-based route protection** across APIss.
- Integrating **Stripe server-side payment handling**
- Managing state and request lifecycle for bookings
- Deploying to Vercel with serverless functions

---

## 🛠 Tech Stack

### 💻 Frontend

- **React** `^19.1.0`
- **React Router DOM** `^7.6.3`
- **Tailwind CSS** + **DaisyUI**
- **TanStack React Query**
- **Axios**
- **React Hook Form**
- **Firebase**
- **Stripe** (`@stripe/react-stripe-js`, `@stripe/stripe-js`)
- **React Icons**
- **AOS** (Animate On Scroll)
- **Lottie React**
- **Leaflet** & **React Leaflet**
- **SweetAlert2**

---

### 🌐 Backend

- **Node.js**
- **Express.js**
- **MongoDB**
- **Stripe**
- **dotenv**
- **cookie-parser**
- **Stripe**
- **jsonwebtoken**
- **CORS**
---

## 🚀 How to Run Backend Locally

Follow the steps below to set up and run the backend server on your local machine.

### 🧾 Prerequisites

- Node.js (v18 or higher)
- MongoDB Atlas or local MongoDB server
- Firebase project (for admin authentication)
- Stripe account (for payment gateway)

---

### 🛠 Setup Instructions

```bash
# Clone the backend repository
git clone https://github.com/yourusername/courtnest-server.git
cd courtnest-server

# Install dependencies
npm install

# Create environment file
touch .env
```
---

### ▶️ Start the Server
```
node index.js
```

### ✍️ Add the necessary environment variables inside the .env file:
```
MONGODB_URI

JWT_SECRET

STRIPE_SECRET_KEY

Firebase credentials (e.g., FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, etc.)
```

---
## 🙌 Thank You for Visiting CourtNest!

Thank you for exploring **CourtNest**

If you have any questions, feedback, or collaboration ideas —  
**feel free to reach out!**

📧 **Email:** ssaidebin1@gmail.com

---