import api from "../api";

export const getUsers = () => api.get("/User");

export const getUserById = (id) => api.get(`/User/${id}`);

export const createUser = (user) => api.post("/User", user);

export const updateUser = (id, user) => api.put(`/User/${id}`, user);

export const deleteUser = (id) => api.delete(`/User/${id}`);

export const updateUserRole = (id, role) => api.patch(`/User/${id}/role`, role, {
    headers: { "Content-Type": "application/json" }
});
