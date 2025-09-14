import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";

function App() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("Connecting...");
  const socketRef = useRef(null);

  // Fetch initial orders with axios
  useEffect(() => {
    let mounted = true;

    axios
      .get("/api/orders")
      .then((res) => {
        if (!mounted) return;
        setOrders(Array.isArray(res.data) ? res.data : []);
        setStatus("Connected (initial list loaded)");
      })
      .catch((err) => {
        console.error("axios error", err);
        setStatus("Failed to load initial orders");
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Socket connection and handlers
  useEffect(() => {
    // If backend runs on a different origin, pass the URL: io("http://localhost:5000")
    const socket = io("http://localhost:5000", {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      withCredentials: true
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus(`Socket connected — id: ${socket.id}`);
    });

    socket.on("disconnect", () => {
      setStatus("Socket disconnected");
    });

    socket.on("connect_error", (err) => {
      console.error("socket connect_error", err);
      setStatus("Socket connection error");
    });

    // handle DB change payloads emitted by the server
    socket.on("orders_change", (payload) => {
      console.log("orders_change", payload);
      const { operationType, fullDocument, documentKey } = payload;

      if (operationType === "insert") {
        setOrders((prev) => {
          const exists = prev.find((o) => String(o._id) === String(fullDocument._id));
          if (exists) return prev;
          return [fullDocument, ...prev];
        });
      } else if (operationType === "update" || operationType === "replace") {
        if (!fullDocument) return;
        setOrders((prev) => {
          const idx = prev.findIndex((o) => String(o._id) === String(fullDocument._id));
          if (idx === -1) return [fullDocument, ...prev];
          const copy = prev.slice();
          copy[idx] = fullDocument;
          // optionally move updated item to top
          copy.splice(idx, 1);
          return [fullDocument, ...copy];
        });
      } else if (operationType === "delete") {
        const id = documentKey && documentKey._id;
        if (!id) return;
        setOrders((prev) => prev.filter((o) => String(o._id) !== String(id)));
      } else {
        console.log("unhandled operationType", operationType);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  function renderOrder(order) {
    return (
      <li key={order._id} id={`order-${order._id}`} className="py-2 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <strong className="block text-gray-900">{order.customer_name}</strong>
            <div className="text-sm text-gray-700">{order.product_name}</div>
          </div>

          <div className="ml-4 text-right">
            <span className="inline-block px-3 py-1 text-sm rounded-full bg-gray-100">{order.status}</span>
            <div className="text-xs text-gray-500 mt-1">{new Date(order.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </li>
    );
  }

  return (
    <div className="min-h-screen bg-white p-6 font-sans">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-semibold mb-2">Real-time Orders</h1>
        <p className="text-sm text-gray-600 mb-4">
          Shows initial list and live updates from MongoDB change stream.
        </p>

        <div className="mb-4 text-sm text-gray-700">{status}</div>

        <ul className="divide-y divide-gray-100 bg-white rounded shadow-sm">
          {orders.length === 0 ? (
            <li className="p-4 text-center text-gray-500">No orders yet</li>
          ) : (
            orders.map((o) => renderOrder(o))
          )}
        </ul>
      </div>
    </div>
  );
}

export default App;
