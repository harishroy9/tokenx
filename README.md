# TokenX - Queue Management System

A beginner-to-intermediate level REST API backend built with **Node.js + Express.js + MySQL**.
Designed to demonstrate core backend concepts for a fresher developer resume.

---

## Project Description

TokenX is a backend system for managing queues at places like banks, hospitals, and government offices.
- **Customers** generate tokens for services and check queue status.
- **Staff** call the next token, mark it as serving, and complete or skip it.

---

## Technology Stack

| Technology        | Purpose                        |
|-------------------|--------------------------------|
| Node.js           | Runtime environment            |
| Express.js        | Web framework / REST API       |
| MySQL             | Relational database            |
| mysql2            | MySQL driver with Promise API  |
| bcrypt            | Password hashing               |
| jsonwebtoken      | JWT authentication             |
| express-validator | Request validation             |
| dotenv            | Environment variable management|
| nodemon           | Development auto-restart       |

---

## Project Structure

```
tokenx/
├── src/
│   ├── config/
│   │   └── db.js                  # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js      # Register, Login
│   │   ├── serviceController.js   # View services
│   │   ├── tokenController.js     # Token creation, view, cancel, waiting time
│   │   └── staffController.js     # Queue management for staff
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT verification
│   │   ├── roleMiddleware.js      # customerOnly, staffOnly
│   │   └── errorMiddleware.js     # Centralized error handler
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── serviceRoutes.js
│   │   ├── tokenRoutes.js
│   │   └── staffRoutes.js
│   ├── validators/
│   │   └── validators.js          # express-validator rules
│   ├── utils/
│   │   └── tokenGenerator.js      # Token number generation logic
│   └── app.js                     # Express app setup
├── database/
│   ├── schema.sql                  # CREATE TABLE statements
│   └── seed.sql                    # Initial data (services, counters)
├── tests/
│   └── api.test.js                # Basic API tests (no framework)
├── TokenX.postman_collection.json  # Postman API collection
├── .env.example                    # Environment variable template
├── server.js                       # Entry point
└── package.json
```

---

## Database Schema

### users
| Column     | Type         | Notes                        |
|------------|--------------|------------------------------|
| id         | INT PK AI    | Auto-increment primary key   |
| name       | VARCHAR(100) | User full name               |
| email      | VARCHAR(150) | Unique email                 |
| password   | VARCHAR(255) | bcrypt hashed                |
| role       | ENUM         | CUSTOMER or STAFF            |
| created_at | TIMESTAMP    | Auto set on creation         |

### services
| Column               | Type         | Notes                         |
|----------------------|--------------|-------------------------------|
| id                   | INT PK AI    |                               |
| name                 | VARCHAR(100) | e.g., Cash Withdrawal         |
| description          | TEXT         |                               |
| average_service_time | INT          | In minutes                    |
| is_active            | BOOLEAN      | TRUE = available              |

### counters
| Column         | Type        | Notes                          |
|----------------|-------------|--------------------------------|
| id             | INT PK AI   |                                |
| counter_number | VARCHAR(20) | e.g., "C1"                     |
| service_id     | INT FK      | References services(id)        |
| staff_id       | INT FK      | References users(id)           |
| is_active      | BOOLEAN     |                                |

### tokens
| Column       | Type      | Notes                                   |
|--------------|-----------|-----------------------------------------|
| id           | INT PK AI |                                         |
| token_number | VARCHAR   | e.g., "A023"                            |
| user_id      | INT FK    | References users(id)                    |
| service_id   | INT FK    | References services(id)                 |
| counter_id   | INT FK    | References counters(id), nullable       |
| priority     | ENUM      | NORMAL or HIGH                          |
| status       | ENUM      | WAITING, SERVING, COMPLETED, SKIPPED   |
| created_at   | TIMESTAMP |                                         |
| called_at    | TIMESTAMP | Set when staff calls the token          |
| completed_at | TIMESTAMP | Set when service is completed           |

---

## Setup Instructions

### 1. Clone or download the project

```bash
cd tokenx
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up MySQL database

Open MySQL and run:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 4. Configure environment variables

Copy `.env.example` to `.env`:
```bash
copy .env.example .env
```

Edit `.env` with your MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=tokenx_db
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key
PORT=3000
```

### 5. Start the development server

```bash
npm run dev
```

Server will start at: `http://localhost:3000`

---

## Environment Variables

| Variable    | Description                         | Example                      |
|-------------|-------------------------------------|------------------------------|
| DB_HOST     | MySQL host                          | localhost                    |
| DB_USER     | MySQL username                      | root                         |
| DB_PASSWORD | MySQL password                      | yourpassword                 |
| DB_NAME     | Database name                       | tokenx_db                    |
| DB_PORT     | MySQL port                          | 3306                         |
| JWT_SECRET  | Secret key for signing JWT tokens   | mysecretkey123               |
| PORT        | Server port                         | 3000                         |

---

## API Endpoints

### Authentication

| Method | Endpoint              | Description         | Auth Required |
|--------|-----------------------|---------------------|---------------|
| POST   | /api/auth/register    | Register a user     | No            |
| POST   | /api/auth/login       | Login, get JWT      | No            |

### Services

| Method | Endpoint              | Description          | Auth Required  |
|--------|-----------------------|----------------------|----------------|
| GET    | /api/services         | List all services    | Yes (any role) |
| GET    | /api/services/:id     | Get service by ID    | Yes (any role) |

### Tokens (Customer Only)

| Method | Endpoint                       | Description               |
|--------|-------------------------------|---------------------------|
| POST   | /api/tokens                   | Generate a token          |
| GET    | /api/tokens/my                | Get my tokens             |
| GET    | /api/tokens/:id               | Get token by ID           |
| GET    | /api/tokens/:id/waiting-time  | Get estimated wait time   |
| POST   | /api/tokens/:id/cancel        | Cancel a token            |

### Staff (Staff Only)

| Method | Endpoint                          | Description               |
|--------|----------------------------------|---------------------------|
| GET    | /api/staff/queue                 | View WAITING queue        |
| POST   | /api/staff/tokens/next           | Call next token           |
| PUT    | /api/staff/tokens/:id/serving    | Mark token as SERVING     |
| PUT    | /api/staff/tokens/:id/complete   | Mark token as COMPLETED   |
| PUT    | /api/staff/tokens/:id/skip       | Skip a token              |

---

## Authentication Instructions

1. Register a user via `POST /api/auth/register`
2. Login via `POST /api/auth/login` — you will receive a JWT token
3. Include the token in every protected request header:

```
Authorization: Bearer <your_jwt_token>
```

JWT tokens expire after **24 hours**.

---

## Example Requests & Responses

### Register

**Request:**
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "CUSTOMER"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully.",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "CUSTOMER"
  }
}
```

---

### Generate Token

**Request:**
```json
POST /api/tokens
Authorization: Bearer <customer_token>

{
  "service_id": 2,
  "priority": "NORMAL"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Token generated successfully.",
  "data": {
    "tokenId": 5,
    "tokenNumber": "A023",
    "service": "Cash Withdrawal",
    "status": "WAITING",
    "priority": "NORMAL"
  }
}
```

---

### Get Waiting Time

**Response:**
```json
{
  "success": true,
  "data": {
    "tokenNumber": "A023",
    "service": "Cash Withdrawal",
    "peopleAhead": 5,
    "averageServiceTime": 10,
    "estimatedWaitingTime": 50
  }
}
```

---

### Call Next Token (Staff)

**Response:**
```json
{
  "success": true,
  "message": "Now serving token: A001",
  "data": {
    "tokenId": 1,
    "tokenNumber": "A001",
    "service": "Cash Deposit",
    "priority": "HIGH",
    "status": "SERVING"
  }
}
```

---

## Running Tests

Make sure the server is running, then in a new terminal:

```bash
node tests/api.test.js
```

---

## Postman Collection

Import `TokenX.postman_collection.json` into Postman.
- Set `base_url` variable to `http://localhost:3000`
- Run **Login Customer** first — the token auto-saves to collection variable `customer_token`
- Run **Login Staff** first — the token auto-saves to collection variable `staff_token`

---

## Key Concepts Demonstrated

- **REST API Design** with Express.js
- **JWT Authentication** with bcrypt password hashing
- **Role-Based Access Control** (CUSTOMER vs STAFF)
- **MySQL Transactions** for safe token generation
- **Priority Queue Logic** using SQL ORDER BY
- **Request Validation** with express-validator
- **Centralized Error Handling** middleware
- **Connection Pooling** with mysql2
- **Environment Variables** with dotenv
