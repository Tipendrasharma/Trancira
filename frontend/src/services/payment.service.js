import apiClient from "./apiClient";

export const paymentService = {
  getPricingConfig: async () => {
    const response = await apiClient.get("/payment/pricing");
    return response.data;
  },

  createOrder: async (data) => {
    const response = await apiClient.post("/payment/create-order", data);
    return response.data;
  },

  verifyRazorpay: async (data) => {
    const response = await apiClient.post("/payment/verify-razorpay", data);
    return response.data;
  },

  getBillingHistory: async () => {
    const response = await apiClient.get("/payment/history");
    return response.data;
  },


};