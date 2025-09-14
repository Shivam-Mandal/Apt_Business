// models/Order.js
import mongoose from "mongoose";

// Order statuses
export const ORDER_STATUS = ["pending", "shipped", "delivered"];

// Order schema
const OrderSchema = new mongoose.Schema({
  customer_name: { type: String, required: true, trim: true, maxlength: 200 },
  product_name: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ORDER_STATUS, default: "pending", required: true },
  updated_at: { type: Date, required: true, default: () => new Date() },
});

// index for sorting by updated_at
OrderSchema.index({ updated_at: -1 });

// update updated_at before save
OrderSchema.pre("save", function (next) {
  this.updated_at = new Date();
  next();
});

// update updated_at before findOneAndUpdate
OrderSchema.pre("findOneAndUpdate", function (next) {
  this.set({ updated_at: new Date() });
  next();
});


export const OrderModel = mongoose.model("Order", OrderSchema);
