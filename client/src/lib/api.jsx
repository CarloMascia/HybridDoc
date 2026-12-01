const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:3000/api";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);

  let data;

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      `HTTP error ${response.status}`
    );
  }

  return data;
}

export function getToken() {
  return localStorage.getItem("hybriddoc_token");
}

export function setToken(token) {
  localStorage.setItem("hybriddoc_token", token);
}

export function removeToken() {
  localStorage.removeItem("hybriddoc_token");
}