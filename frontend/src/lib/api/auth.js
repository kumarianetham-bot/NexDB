const API_BASE_URL = import.meta.env?.VITE_API_URL || "https://nexdb.onrender.com";

async function request(path, options = {}) {
    const token = localStorage.getItem("access_token");

    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    if (!res.ok) {
        if (res.status === 401) {
            localStorage.removeItem("access_token");
        }

        const errorData = await res.json().catch(() => ({ detail: res.statusText }));

        // Handles FastAPI string errors or array-based validation error objects
        let message = "Request failed";
        if (typeof errorData.detail === "string") {
            message = errorData.detail;
        } else if (Array.isArray(errorData.detail)) {
            message = errorData.detail.map((err) => err.msg).join(", ");
        }

        throw new Error(message);
    }

    return res.json();
}

export const authApi = {
    // Body: { email, username, full_name, password } -> UserRespond
    register: (data) =>
        request("/auth/register", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    // Body: { email_or_username, password } -> Token
    login: (data) =>
        request("/auth/login", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    // Body: { code, redirect_uri } -> Token
    googleCallback: (data) =>
        request("/auth/google/callback", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    // Header: Authorization: Bearer <token> -> UserRespond
    getMe: () =>
        request("/auth/me", {
            method: "GET",
        }),

    logout: () => {
        localStorage.removeItem("access_token");
    },
};