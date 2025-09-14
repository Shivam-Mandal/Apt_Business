import {OrderModel,ORDER_STATUS} from "../models/orderModel.js";

// List orders
export const listOrders = async (req, res) => {
  try {
    const docs = await OrderModel.find().sort({ updated_at: -1 }).lean();
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create order
export const createOrder = async (req, res) => {
  try {
    const { customer_name, product_name, status } = req.body;
    const order = await OrderModel.create({ customer_name, product_name, status });
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Update order
export const updateOrder = async (req, res) => {
  try {
    const id = req.params.id;
    const update = { ...req.body, updated_at: new Date() };
    const result = await OrderModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();
    if (!result) return res.status(404).json({ error: "Order not found" });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Delete order
export const deleteOrder = async (req, res) => {
  try {
    const id = req.params.id;
    const result = await OrderModel.findByIdAndDelete(id).lean();
    if (!result) return res.status(404).json({ error: "Order not found" });
    res.json({ deleted: true, id: result._id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
