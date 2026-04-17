import api from "../api";

export const getTrips = () => api.get("/Trip");
export const createTrip = (trip) => api.post("/Trip", trip);
export const updateTrip = (id, trip) => api.put(`/Trip/${id}`, trip);
export const deleteTrip = (id) => api.delete(`/Trip/${id}`);
