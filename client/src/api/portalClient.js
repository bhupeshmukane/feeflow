import axios from "axios";

const portalClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

portalClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("portalToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

portalClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("portalToken");
      window.location.href = "/portal/login";
    }
    return Promise.reject(error);
  },
);

export default portalClient;
