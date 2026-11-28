<div align="center">

# 🎫 TokenX

### Smart Queue Management System

[![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![JWT](https://img.shields.io/badge/JWT-Auth-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

**A production-ready REST API for managing queues at banks, hospitals, and government offices.**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Docs](#-api-endpoints) • [Project Structure](#-project-structure)

</div>

---

## 🌟 Overview

**TokenX** eliminates the chaos of physical queues. Customers generate digital tokens for specific services, track their position in real time, and get estimated wait times — all through a clean REST API.

Staff members get a dedicated interface to manage the queue: call the next token, mark it as serving, complete, or skip — keeping the flow smooth and efficient.

> Built as a full-featured backend project showcasing real-world Node.js development practices.

---

## ✨ Features

| For Customers | For Staff |
|---|---|
| 🎟️ Generate service tokens | 📋 View full waiting queue |
| 📊 Real-time queue position | ⏭️ Call next token |
| ⏱️ Estimated waiting time | ✅ Mark as serving / complete |
| ❌ Cancel tokens | ⏩ Skip tokens |
| 🔐 Secure JWT auth | 🔐 Role-based access |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Runtime** | Node.js | JavaScript server environment |
| **Framework** | Express.js | REST API & routing |
| **Database** | MySQL 8 | Relational data storage |
| **Driver** | mysql2 | Async MySQL with connection pool |
| **Auth** | JSON Web Tokens (JWT) | Stateless authentication |
| **Security** | bcrypt | Password hashing |
| **Validation** | express-validator | Input sanitization & validation |
| **Config** | dotenv | Environment variable management |
| **Dev Tool** | nodemon | Auto-restart on file changes |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MySQL](https://www.mysql.com/) 8.x
- [Git](https://git-scm.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/harishroy9/tokenx.git
cd tokenx
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up the Database

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 4. Configure Environment Variables

```bash
copy .env.example .env
```

Edit `.env` with your credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=tokenx_db
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key
PORT=3000
```

### 5. Start the Server

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

Server runs at: **`http://localhost:3000`**

---

## 📁 Project Structure

```
tokenx/
├── 📂 src/
│   ├── 📂 config/
│   │   └── db.js                   # MySQL connection pool
│   ├── 📂 controllers/
│   │   ├── authController.js       # Register & Login
│   │   ├── serviceController.js    # View services
│   │   ├── tokenController.js      # Token CRUD + wait time
│   │   └── staffController.js      # Queue management
│   ├── 📂 middleware/
│   │   ├── authMiddleware.js       # JWT verification
│   │   ├── roleMiddleware.js       # Role guards (CUSTOMER / STAFF)
│   │   └── errorMiddleware.js      # Centralized error handler
│   ├── 📂 routes/
│   │   ├── authRoutes.js
│   │   ├── serviceRoutes.js
│   │   ├── tokenRoutes.js
│   │   └── staffRoutes.js
│   ├── 📂 validators/
│   │   └── validators.js           # express-validator rules
│   ├── 📂 utils/
│   │   └── tokenGenerator.js       # Token number generation logic
│   └── app.js                      # Express app setup
├── 📂 database/
│   ├── schema.sql                  # Table definitions
│   └── seed.sql                    # Sample data
├── 📂 tests/
│   └── api.test.js                 # API test suite
├── 📂 public/                      # Static frontend
├── TokenX.postman_collection.json  # Postman collection
├── .env.example                    # Environment template
├── server.js                       # Entry point
└── package.json
```

---

## 📡 API Endpoints

### 🔐 Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/register` | Register a new user | ❌ |
| `POST` | `/api/auth/login` | Login & receive JWT | ❌ |

### 🛎️ Services

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/services` | List all services | ✅ Any |
| `GET` | `/api/services/:id` | Get service details | ✅ Any |

### 🎟️ Tokens *(Customer Only)*

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tokens` | Generate a token |
| `GET` | `/api/tokens/my` | View my tokens |
| `GET` | `/api/tokens/:id` | Get token by ID |
| `GET` | `/api/tokens/:id/waiting-time` | Estimated wait time |
| `POST` | `/api/tokens/:id/cancel` | Cancel a token |

### 👨‍💼 Staff Queue *(Staff Only)*

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/staff/queue` | View waiting queue |
| `POST` | `/api/staff/tokens/next` | Call next token |
| `PUT` | `/api/staff/tokens/:id/serving` | Mark as SERVING |
| `PUT` | `/api/staff/tokens/:id/complete` | Mark as COMPLETED |
| `PUT` | `/api/staff/tokens/:id/skip` | Skip a token |

---

## 🔑 Authentication Flow

```
1. POST /api/auth/register   →  Create account
2. POST /api/auth/login      →  Receive JWT token
3. Add header to all requests:
   Authorization: Bearer <your_jwt_token>
```

> JWT tokens expire after **24 hours**.

---

## 📬 Postman Collection

Import `TokenX.postman_collection.json` into Postman for instant API testing.

1. Set the `base_url` variable → `http://localhost:3000`
2. Run **Login Customer** → `customer_token` auto-saves
3. Run **Login Staff** → `staff_token` auto-saves
4. All protected requests use these tokens automatically ✅

---

## 🧪 Running Tests

Ensure the server is running, then:

```bash
node tests/api.test.js
```

---

## 🗄️ Database Schema

<details>
<summary><b>Click to expand schema</b></summary>

### `users`
| Column | Type | Notes |
|--------|------|-------|
| id | INT PK AI | Primary key |
| name | VARCHAR(100) | Full name |
| email | VARCHAR(150) | Unique |
| password | VARCHAR(255) | bcrypt hashed |
| role | ENUM | `CUSTOMER` or `STAFF` |
| created_at | TIMESTAMP | Auto-set |

### `services`
| Column | Type | Notes |
|--------|------|-------|
| id | INT PK AI | |
| name | VARCHAR(100) | e.g., Cash Withdrawal |
| description | TEXT | |
| average_service_time | INT | In minutes |
| is_active | BOOLEAN | `TRUE` = available |

### `counters`
| Column | Type | Notes |
|--------|------|-------|
| id | INT PK AI | |
| counter_number | VARCHAR(20) | e.g., `C1` |
| service_id | INT FK | → services(id) |
| staff_id | INT FK | → users(id) |
| is_active | BOOLEAN | |

### `tokens`
| Column | Type | Notes |
|--------|------|-------|
| id | INT PK AI | |
| token_number | VARCHAR | e.g., `A023` |
| user_id | INT FK | → users(id) |
| service_id | INT FK | → services(id) |
| counter_id | INT FK | → counters(id), nullable |
| priority | ENUM | `NORMAL` or `HIGH` |
| status | ENUM | `WAITING` / `SERVING` / `COMPLETED` / `SKIPPED` |
| created_at | TIMESTAMP | |
| called_at | TIMESTAMP | Set when staff calls token |
| completed_at | TIMESTAMP | Set on completion |

</details>

---

## 💡 Key Concepts Demonstrated

- ✅ **REST API Design** with Express.js
- ✅ **JWT Authentication** with bcrypt password hashing
- ✅ **Role-Based Access Control** (CUSTOMER vs STAFF)
- ✅ **MySQL Connection Pooling** with mysql2
- ✅ **Priority Queue Logic** via SQL ORDER BY
- ✅ **MySQL Transactions** for safe token generation
- ✅ **Request Validation** with express-validator
- ✅ **Centralized Error Handling** middleware
- ✅ **Environment Variable** management with dotenv

---

## 👨‍💻 Author

**Harish Roy**
- GitHub: [@harishroy9](https://github.com/harishroy9)

---

<div align="center">

⭐ **If you find this project useful, please give it a star!** ⭐

</div>
