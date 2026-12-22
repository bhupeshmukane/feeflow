import portalClient from "./portalClient";

export const portalLogin = (studentCode, phone) =>
  portalClient.post("/portal/login", { studentCode, phone });

export const getPortalProfile = () => portalClient.get("/portal/me");

export const verifyPortalReceipt = (receiptNumber) =>
  portalClient.get(`/portal/verify-receipt/${encodeURIComponent(receiptNumber)}`);
