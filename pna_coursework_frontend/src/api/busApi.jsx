import api from "../api";

export const getBuses = () => api.get("/Bus");

export const getBusById = (id) => api.get(`/Bus/${id}`);

export const createBus = (bus) => api.post("/Bus", bus);

export const updateBus = (id, bus) => api.put(`/Bus/${id}`, bus);

export const deleteBus = (id) => api.delete(`/Bus/${id}`);
