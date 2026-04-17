import api from "../api";

export const getRoutes = () => api.get("/BusRoute");
export const getRouteById = (id) => api.get(`/BusRoute/${id}`);
export const createRoute = (route) => api.post("/BusRoute", route);
export const updateRoute = (id, route) => api.put(`/BusRoute/${id}`, route);
export const deleteRoute = (id) => api.delete(`/BusRoute/${id}`);
