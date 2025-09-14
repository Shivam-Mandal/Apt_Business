// server.js
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import orderRoute from "./routes/orderRoute.js";

const app = express();
const server = http.createServer(app);

// socket.io setup with cors
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://127.0.0.1:3000", "*"], // allow dev react client
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// fix __dirname in esm
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// keep reference to changeStream for cleanup
let changeStream = null;

// middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public"))); // serve frontend build or static files

// routes
app.use("/api/orders", orderRoute);

// root fallback
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// socket.io logging
io.engine.on("connection_error", (err) => {
  console.error("engine connection_error:", err);
});

// socket.io middleware (can use for auth later)
io.use((socket, next) => {
  try {
    console.log("socket handshake:", {
      address: socket.handshake.address,
      origin: socket.handshake.headers?.origin,
      auth: socket.handshake.auth,
    });
    return next();
  } catch (err) {
    console.error("io middleware error:", err);
    return next(err);
  }
});

// socket.io connection
io.on("connection", (socket) => {
  console.log("client connected:", socket.id);

  socket.on("disconnect", (reason) => {
    console.log("client disconnected:", socket.id, "reason:", reason);
  });
});

// shutdown util
async function shutdown(signal) {
  console.log("shutting down:", signal);
  try {
    if (changeStream) {
      try {
        await changeStream.close();
        console.log("changeStream closed");
      } catch (e) {
        console.warn("error closing changeStream:", e);
      }
    }
    try {
      await mongoose.disconnect();
      console.log("mongoose disconnected");
    } catch (e) {
      console.warn("error disconnecting mongoose:", e);
    }
    server.close(() => {
      console.log("http server closed");
      process.exit(0);
    });
    setTimeout(() => {
      console.warn("forcing shutdown");
      process.exit(1);
    }, 5000).unref();
  } catch (err) {
    console.error("shutdown error:", err);
    process.exit(1);
  }
}

// handle kill signals and errors
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (r) => console.error("unhandledRejection:", r));
process.on("uncaughtException", (err) => console.error("uncaughtException:", err));

// main startup
async function main() {
  try {
    if (!MONGODB_URI) {
      console.error("MONGODB_URI missing in .env");
      process.exit(1);
    }

    // connect db
    await mongoose.connect(MONGODB_URI);
    console.log("connected to mongodb");

    // raw collection for change streams
    const ordersColl = mongoose.connection.db.collection("orders");

    try {
      // watch with full document on updates
      changeStream = ordersColl.watch([], { fullDocument: "updateLookup" });

      changeStream.on("change", (change) => {
        const payload = {
          operationType: change.operationType,
          documentKey: change.documentKey,
          fullDocument: change.fullDocument || null,
          updateDescription: change.updateDescription || null,
          clusterTime: change.clusterTime || null,
        };
        console.log("db change =>", payload.operationType, payload.documentKey);

        // send to all clients
        io.emit("orders_change", payload);
      });

      changeStream.on("error", (err) => {
        console.error("change stream error:", err);
      });

      changeStream.on("close", () => {
        console.log("change stream closed");
      });
    } catch (err) {
      console.error("failed to start change stream (need replica set):", err);
    }

    // start server
    server.listen(PORT, () => {
      console.log(`server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("startup error:", err);
    if (changeStream) {
      try {
        await changeStream.close();
      } catch {}
    }
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("startup error:", err);
  process.exit(1);
});
