import axios from "axios";

const Api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || " http://localhost:8000",
});

// Attach JWT to every outgoing request
Api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nexdb_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401s
Api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("nexdb_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default Api;