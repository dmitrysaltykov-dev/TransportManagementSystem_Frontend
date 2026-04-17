import api from "../api";

export const getRouteStopsByRoute = (routeId) => api.get(`/RouteStop/route/${routeId}`);
export const createRouteStop = (routeStop) => api.post("/RouteStop", routeStop);
export const updateRouteStop = (id, routeStop) => api.put(`/RouteStop/${id}`, routeStop);
export const deleteRouteStop = (id) => api.delete(`/RouteStop/${id}`);
