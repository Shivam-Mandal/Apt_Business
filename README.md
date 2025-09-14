# Real-Time Order System

This project is a **real-time order management system** built with **Node.js, Express, MongoDB (Mongoose), and Socket.IO**. It allows customers to place orders, update their status, and receive live updates.

---

## 🚀 Features

* Create and manage orders in MongoDB
* Real-time updates using Socket.IO
* RESTful API with Express
* Error handling for database and socket connection
* Simple setup for local development

---

## 📂 Project Structure

```
real-time-notification/
├── backend/
│   ├── controllers/
│   │   └── orderController.js   # CRUD logic for orders
│   ├── models/
│   │   └── orderModel.js        # Mongoose schema/model
│   ├── routes/
│   │   └── orderRoute.js        # API routes
│   ├── .env                     # Environment variables
|   ├── .gitignore                     
│   ├── package.json             # Backend dependencies
│   ├── package-lock.json
│   └── server.js                # Express + Socket.IO + MongoDB setup
│
├── frontend/
│   ├── public/                  # Static files
│   │   └── index.html           # Main HTML file
│   ├── src/
│   │   ├── assets/              # Images, icons, etc.
│   │   ├── App.css              # App styling
│   │   ├── App.jsx              # Main React component
│   │   ├── index.css            # Global styles
│   │   ├── main.jsx             # React entry point
│   │   └── components/          # (Optional) Split UI into reusable components
│   ├── .gitignore
│   ├── eslint.config.js         # Linting configuration
│   ├── package.json             # Frontend dependencies
│   ├── package-lock.json
│   └── README.md
   


```

---

## ⚙️ Setup Instructions

### 1️⃣ Clone the repository

```bash
git clone <your-repo-url>
cd <your-project>
```

### 2️⃣ Install dependencies

```bash
npm install
```

### 3️⃣ Setup environment variables

Create a `.env` file in the project root:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/orders
```

### 4️⃣ Start MongoDB (if using locally)

```bash
mongod
```

### 5️⃣ Run the server

```bash
npm start or nodemon (first install the nodemon - npm i nodemon)
```

Server runs on: `http://localhost:5000`

---

## 🔗 API Endpoints

### Create Order

```http
POST /api/orders
Content-Type: application/json

{
  "customer_name": "Shivam Mandal",
  "product_name": "Laptop",
  "status": "pending"
}
```

### Get All Orders

```http
GET /api/orders
```

### Update Order Status

```http
PUT /api/orders/:id
Content-Type: application/json

{
  "status": "delivered"
}
```

---

## 🔴 Real-time Events (Socket.IO)

* `orderCreated` → when a new order is placed
* `orderUpdated` → when an order status changes

Example client usage:

```js
const socket = io("http://localhost:5000");

socket.on("orderCreated", (order) => {
  console.log("New Order:", order);
});

socket.on("orderUpdated", (order) => {
  console.log("Order Updated:", order);
});
```
## Design & approach

### Why this approach?

* **Separation of concerns:** REST endpoints provide reliable CRUD operations and a single source of truth for initial data. The change stream + socket.io layer pushes live changes to all clients, keeping UI in sync without polling.
* **MongoDB change streams:** They emit granular DB-level events (insert, update, replace, delete). Using `fullDocument: "updateLookup"` ensures the server can forward the complete updated document to clients (useful for `update` events).
* **socket.io:** Provides robust transport (websocket + polling fallback) and easy broadcasting semantics. The frontend listens to `orders_change` and updates local React state accordingly.

### Handling updates client-side

The client code distinguishes operation types and mutates the local `orders` state:

* `insert` — prepend new doc if it doesn't exist.
* `update` / `replace` — replace existing entry (or prepend if not found); optionally move updated item to top.
* `delete` — remove item by `_id`.

This keeps UI consistent with DB changes while keeping logic simple and deterministic.

---

## 🛠 Troubleshooting

* **MongoDB connection error** → check your `.env` `MONGO_URI`
* **Socket not connecting** → ensure client and server run on the same port or handle CORS
* **Port in use** → change `PORT` in `.env`

---

## 📦 Deployment Notes

* Use **MongoDB Atlas** for production database
* Host server on **Render, Railway, Heroku, or AWS EC2**
* Use **NGINX or PM2** for process management
* Enable **CORS** for frontend connection

---

## ✅ Example Test with cURL

Check server health:

```bash
curl http://localhost:5000
```

Create order:

```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_name":"Shviam Mandal","product_name":"Phone","status":"pending"}'
```
