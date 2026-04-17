import api from "../api";

export const getStops = () => api.get("/Stop");
export const getStopById = (id) => api.get(`/Stop/${id}`);
export const createStop = (stop) => api.post("/Stop", stop);
export const updateStop = (id, stop) => api.put(`/Stop/${id}`, stop);
export const deleteStop = (id) => api.delete(`/Stop/${id}`);
