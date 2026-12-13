import apiClient from "./apiClient";

export const dashboardService = {
  async getCredits() {
    const { data } = await apiClient.get("/dashboard/credits");
    return data.data;
  },
};