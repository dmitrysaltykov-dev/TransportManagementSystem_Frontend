import api from "../api";

export const getRecordsByBus = (busId) => api.get(`/MaintenanceRecord/bus/${busId}`);
export const createRecord = (record) => api.post("/MaintenanceRecord", record);
export const updateRecord = (id, record) => api.put(`/MaintenanceRecord/${id}`, record);
export const deleteRecord = (id) => api.delete(`/MaintenanceRecord/${id}`);
