import React, { useEffect, useState } from "react";
import {
    Box, Typography, Button, Paper, TextField, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TableSortLabel,
    Dialog, DialogTitle, DialogContent, DialogActions, List, Select,
    ListItem, ListItemButton, ListItemText, FormControl, InputLabel, MenuItem
} from "@mui/material";
import { getRoutes, createRoute, updateRoute, deleteRoute } from "../api/routeApi";
import { getRouteStopsByRoute, createRouteStop, deleteRouteStop } from "../api/routeStopApi";
import { getStops } from "../api/stopApi";



function RoutesPanel({ role}) {
    const [routes, setRoutes] = useState([]);
    const [stops, setStops] = useState([]);
    const [search, setSearch] = useState("");
    const [orderBy, setOrderBy] = useState("code");
    const [order, setOrder] = useState("asc");
    const [open, setOpen] = useState(false);
    const [editingRoute, setEditingRoute] = useState(null);
    const [selectedRouteStopIndex, setSelectedRouteStopIndex] = useState(null);
    const selectedRouteStop = selectedRouteStopIndex != null
        ? editingRoute?.routeStops?.[selectedRouteStopIndex]
        : null;


    useEffect(() => {
        const fetchStops = async () => {
            try {
                const res = await getStops();
                setStops(res.data);
            } catch (err) {
                console.error("Ошибка загрузки остановок:", err);
            }
        };
        fetchStops();
    }, []);

    useEffect(() => {
        const fetchRoutes = async () => {
            try {
                const res = await getRoutes();
                const routesRaw = res.data;

                const routesFull = await Promise.all(
                    routesRaw.map(async (route) => {
                        try {
                            const rsRes = await getRouteStopsByRoute(route.busRouteId);
                            const enrichedStops = rsRes.data.map(rsItem => {
                                const stop = stops.find(s => s.stopId === rsItem.stopId);
                                return { ...rsItem, stop };
                            });
                            return { ...route, routeStops: enrichedStops };
                        } catch {
                            return { ...route, routeStops: [] };
                        }
                    })
                );

                setRoutes(routesFull);
            } catch (err) {
                console.error("Ошибка загрузки маршрутов:", err);
            }
        };

        if (stops.length > 0) {
            fetchRoutes();
        }
    }, [stops]);

    const handleSort = (property) => {
        const isAsc = orderBy === property && order === "asc";
        setOrder(isAsc ? "desc" : "asc");
        setOrderBy(property);
    };

    const computeStart = (routeStops) =>
        (routeStops && routeStops.length)
            ? [...routeStops].sort((a, b) => a.order - b.order)[0]?.stop?.name ?? ""
            : "";

    const computeEnd = (routeStops) =>
        (routeStops && routeStops.length)
            ? [...routeStops].sort((a, b) => a.order - b.order).slice(-1)[0]?.stop?.name ?? ""
            : "";

    const computeDistance = (routeStops) => {
        if (!routeStops || routeStops.length < 2) return 0;

        const toRad = (deg) => (deg * Math.PI) / 180;
        const R = 6371;
        let total = 0;

        const sorted = [...routeStops].sort((a, b) => a.order - b.order);

        for (let i = 1; i < sorted.length; i++) {
            const prev = sorted[i - 1]?.stop;
            const curr = sorted[i]?.stop;

            if (!prev || !curr) continue;
            if (prev.latitude == null || curr.latitude == null) continue;

            const dLat = toRad(curr.latitude - prev.latitude);
            const dLon = toRad(curr.longitude - prev.longitude);
            const lat1 = toRad(prev.latitude);
            const lat2 = toRad(curr.latitude);

            const a =
                Math.sin(dLat / 2) ** 2 +
                Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            total += R * c;
        }

        return Math.round(total * 100) / 100;
    };


    const filtered = [...routes]
        .map(r => {
            const start = computeStart(r.routeStops) || "";
            const end = computeEnd(r.routeStops) || "";
            const distance = computeDistance(r.routeStops) || 0;
            return { ...r, start, end, distance };
        })
        .filter(r =>
            (r.code || "").toLowerCase().includes((search || "").toLowerCase()) ||
            (r.start || "").toLowerCase().includes((search || "").toLowerCase()) ||
            (r.end || "").toLowerCase().includes((search || "").toLowerCase()) ||
            String(r.distance).includes(search || "")
        )
        .sort((a, b) => {
            if (a[orderBy] < b[orderBy]) return order === "asc" ? -1 : 1;
            if (a[orderBy] > b[orderBy]) return order === "asc" ? 1 : -1;
            return 0;
        });


    const handleOpen = async (route = null) => {
        if (!route) return;
        let routeWithStops = route;

        try {
            if (route.busRouteId && (!route.routeStops || route.routeStops.length === 0)) {
                const rs = await getRouteStopsByRoute(route.busRouteId);

                const enrichedStops = rs.data.map(rsItem => {
                    const stop = stops.find(s => s.stopId === rsItem.stopId);
                    return { ...rsItem, stop };
                });

                routeWithStops = { ...route, routeStops: enrichedStops };

                setRoutes(prev =>
                    prev.map(r => r.busRouteId === route.busRouteId ? routeWithStops : r)
                );
            } else if (route.routeStops) {
                const enrichedStops = route.routeStops.map(rsItem => {
                    const stop = stops.find(s => s.stopId === rsItem.stopId);
                    return { ...rsItem, stop };
                });
                routeWithStops = { ...route, routeStops: enrichedStops };
            }
        } catch (err) {
            console.error("Ошибка загрузки остановок маршрута:", err);
        }

        setEditingRoute(routeWithStops);

        const firstIndex = routeWithStops?.routeStops?.length
            ? routeWithStops.routeStops
                .slice()
                .sort((a, b) => a.order - b.order)
                .map(rs => routeWithStops.routeStops.indexOf(rs))[0]
            : null;

        setSelectedRouteStopIndex(firstIndex);
        setOpen(true);
    };

    const handleClose = () => {
        setSelectedRouteStopIndex(null);
        setEditingRoute(null);
        setOpen(false);
    };

    const prepareRouteData = (routeStops, editingRoute) => {
        const normalizedStops = [...(routeStops || [])]
            .sort((a, b) => a.order - b.order)
            .map((rs, idx) => ({ ...rs, order: idx + 1 }));

        const routeName = `${computeStart(normalizedStops) || ""} - ${computeEnd(normalizedStops) || ""}`;
        const distanceKm = computeDistance(normalizedStops);

        return {
            ...editingRoute,
            routeStops: normalizedStops,
            name: routeName,
            distanceKm
        };
    };

    const saveStops = async (routeId, stops) => {
        try {
            const existingStopsRes = await getRouteStopsByRoute(routeId);
            const existingStops = existingStopsRes.data;

            for (const rs of existingStops) {
                if (rs?.routeStopId) {
                    await deleteRouteStop(rs.routeStopId);
                }
            }

            for (const rs of stops) {
                const sid = rs.stopId ?? rs.stop?.stopId;
                if (!sid) continue;

                await createRouteStop({
                    busRouteId: routeId,
                    stopId: sid,
                    order: rs.order
                });
            }
        } catch (err) {
            console.error("Ошибка сохранения остановок маршрута:", err);
            throw err;
        }
    };

    const handleSave = async () => {
        if (!editingRoute) return;

        const updatedRoute = prepareRouteData(editingRoute.routeStops, editingRoute);
        console.log("Перед сохранением:", editingRoute.routeStops);
        try {
            let routeId = updatedRoute.busRouteId;

            if (routeId) {
                await updateRoute(routeId, {
                    busRouteId: routeId,
                    code: updatedRoute.code,
                    name: updatedRoute.name,
                    distanceKm: updatedRoute.distanceKm,
                    active: updatedRoute.active
                });
                await saveStops(routeId, updatedRoute.routeStops);

                const enrichedStops = updatedRoute.routeStops.map(rs => {
                    const stop = stops.find(s => s.stopId === rs.stopId);
                    return { ...rs, stop };
                });

                const completedRoute = { ...updatedRoute, routeStops: enrichedStops };

                setRoutes(prev =>
                    prev.map(r => (r.busRouteId === routeId ? completedRoute : r))
                );
            } else {
                const createRes = await createRoute({
                    code: updatedRoute.code,
                    name: updatedRoute.name,
                    distanceKm: updatedRoute.distanceKm,
                    active: updatedRoute.active
                });
                const created = createRes.data;
                await saveStops(created.busRouteId, updatedRoute.routeStops);

                const enrichedStops = updatedRoute.routeStops.map(rs => {
                    const stop = stops.find(s => s.stopId === rs.stopId);
                    return { ...rs, stop };
                });

                const completed = { ...created, routeStops: enrichedStops };
                setRoutes(prev => [...prev, completed]);
            }

            handleClose();
        } catch (err) {
            console.error("Ошибка сохранения маршрута:", err);
        }
    };

    const handleAddRouteStop = () => {
        if (!stops || stops.length === 0) {
            alert("Нет остановочных пунктов. Сначала создайте хотя бы одну остановку.");
            return;
        }
        const first = stops[0];
        const newItem = {
            order: (editingRoute.routeStops?.length || 0) + 1,
            stopId: first.stopId,
            stop: first,
            routeStopId: null
        };

        const next = [...(editingRoute.routeStops || []), newItem];
        setEditingRoute(prev => ({ ...prev, routeStops: next }));
        setSelectedRouteStopIndex(next.length - 1);
    };

    const handleUpdateOrder = (newOrder) => {
        if (selectedRouteStopIndex == null) return;

        setEditingRoute(prev => {
            const nextStops = [...prev.routeStops];
            const targetOrder = Math.max(1, newOrder);

            nextStops[selectedRouteStopIndex] = {
                ...nextStops[selectedRouteStopIndex],
                order: targetOrder
            };

            for (let i = 0; i < nextStops.length; i++) {
                if (i !== selectedRouteStopIndex && nextStops[i].order >= targetOrder) {
                    nextStops[i] = { ...nextStops[i], order: nextStops[i].order + 1 };
                }
            }

            nextStops.sort((a, b) => a.order - b.order);

            return { ...prev, routeStops: nextStops };
        });
    };




    const handleUpdateSelectedRouteStop = (partial) => {
        if (selectedRouteStopIndex == null) return;
        setEditingRoute(prev => {
            const next = [...prev.routeStops];
            const current = next[selectedRouteStopIndex] || {};
            next[selectedRouteStopIndex] = { ...current, ...partial };
            return { ...prev, routeStops: next };
        });
    };

    const handleDeleteSelectedRouteStop = async () => {
        if (selectedRouteStopIndex == null) return;

        try {
            const rs = editingRoute.routeStops[selectedRouteStopIndex];

            if (rs?.routeStopId && typeof rs.routeStopId === "number") {
                await deleteRouteStop(rs.routeStopId);
            }

            const updatedStops = editingRoute.routeStops
                .filter((_, idx) => idx !== selectedRouteStopIndex)
                .map(s => (s.order > rs.order ? { ...s, order: s.order - 1 } : s));

            const updatedRoute = { ...editingRoute, routeStops: updatedStops };
            setEditingRoute(updatedRoute);

            setRoutes(prev =>
                prev.map(r => (r.busRouteId === updatedRoute.busRouteId ? updatedRoute : r))
            );

            setSelectedRouteStopIndex(null);
        } catch (err) {
            console.error("Ошибка удаления остановки:", err);
        }
    };



    return (
        <Box display="flex" flexDirection="column" alignItems="center" p={3}>
            <Typography variant="h4" gutterBottom>
                Управление маршрутами
            </Typography>

            <TextField
                label="Поиск"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{
                    mb: 2, width: "50%",
                    "& .MuiInputBase-input": { color: "white" },
                    "& .MuiInputLabel-root": { color: "white" },
                    "& .MuiInputLabel-root.Mui-focused": { color: "lightblue" },
                    "& .MuiOutlinedInput-root":
                    {
                        "& fieldset": { borderColor: "lightblue" },
                        "&:hover fieldset": { borderColor: "lightblue" },
                        "&.Mui-focused fieldset": { borderColor: "lightblue" }
                    }
                }}
            />

            <TableContainer component={Paper} sx={{ width: "100%", maxWidth: "1400px" }}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "code"}
                                    direction={orderBy === "code" ? order : "asc"}
                                    onClick={() => handleSort("code")}
                                >
                                    Номер маршрута
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "start"}
                                    direction={orderBy === "start" ? order : "asc"}
                                    onClick={() => handleSort("start")}
                                >
                                    Начало
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "end"}
                                    direction={orderBy === "end" ? order : "asc"}
                                    onClick={() => handleSort("end")}
                                >
                                    Конец
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "distance"}
                                    direction={orderBy === "distance" ? order : "asc"}
                                    onClick={() => handleSort("distance")}
                                >
                                    Длина (км)
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "status"}
                                    direction={orderBy === "status" ? order : "asc"}
                                    onClick={() => handleSort("status")}
                                >
                                    Статус
                                </TableSortLabel>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filtered.map((route) => (
                            <TableRow key={route.busRouteId}>
                                <TableCell>{route.code}</TableCell>
                                <TableCell>{route.start}</TableCell>
                                <TableCell>{route.end}</TableCell>
                                <TableCell>{route.distanceKm}</TableCell>
                                <TableCell>{route.active ? "Активен" : "Не активен"}</TableCell>
                                <TableCell align="right">
                                    {(role === "Administrator" || role === "Dispatcher") && (
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            onClick={() => handleOpen(routes.find(r => r.busRouteId === route.busRouteId))}
                                        >
                                            Редактировать
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {(role === "Administrator" || role === "Dispatcher") && (
                <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() =>
                        handleOpen({
                            name: "",
                            code: "",
                            distanceKm: 0,
                            active: true,
                            routeStops: []
                        })
                    }
                >
                    Добавить маршрут
                </Button>
            )}

            {/* Модальное окно маршрута со списком остановок */}
            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingRoute?.busRouteId ? `Маршрут №${editingRoute?.code || ""}` : "Новый маршрут"}
                </DialogTitle>
                <DialogContent>
                    <TextField
                        label="Номер маршрута"
                        value={editingRoute?.code || ""}
                        onChange={(e) => setEditingRoute({ ...editingRoute, code: e.target.value })}
                        fullWidth
                        margin="normal"
                    />

                    <FormControl fullWidth margin="normal">
                        <InputLabel>Статус маршрута</InputLabel>
                        <Select
                            value={editingRoute?.active ? "Активен" : "Не активен"}
                            onChange={(e) =>
                                setEditingRoute({ ...editingRoute, active: e.target.value === "Активен" })
                            }
                        >
                            <MenuItem value="Активен">Активен</MenuItem>
                            <MenuItem value="Не активен">Не активен</MenuItem>
                        </Select>
                    </FormControl>

                    <Button
                        variant="contained"
                        color="primary"
                        onClick={handleAddRouteStop}
                    >
                        Добавить остановку
                    </Button>



                    {selectedRouteStopIndex != null && (
                        <Button onClick={handleDeleteSelectedRouteStop} color="error" sx={{ mt: -2 }}>
                            Удалить остановку
                        </Button>
                    )}


                    {/* Список остановок маршрута */}
                    <List sx={{ maxHeight: 200, overflow: "auto", mb: 2 }}>
                        {editingRoute?.routeStops?.map((rs, idx) => (
                            <ListItem key={rs.routeStopId ?? `${rs.order}-${idx}`} disablePadding>
                                <ListItemButton
                                    selected={selectedRouteStopIndex === idx}
                                    onClick={() => setSelectedRouteStopIndex(idx)}
                                >
                                    <ListItemText
                                        primary={`#${rs.order} — ${rs.stop?.name || "Остановка не выбрана"}`}
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>


                    {selectedRouteStop && (
                        <>
                            <TextField
                                label="Порядковый номер"
                                type="number"
                                value={selectedRouteStop.order ?? 1}
                                onChange={(e) => handleUpdateOrder(parseInt(e.target.value || "1", 10))}
                                fullWidth
                                margin="normal"
                            />

                            <TextField
                                select
                                label="Остановка"
                                value={selectedRouteStop.stopId ?? ""}
                                onChange={(e) => {
                                    const stopId = parseInt(e.target.value, 10);
                                    const stop = stops.find(s => s.stopId === stopId);
                                    console.log("Выбор:", { stopId, stop });
                                    if (!stop) return;
                                    handleUpdateSelectedRouteStop({ stopId, stop });
                                }}
                                fullWidth
                                margin="normal"
                            >
                                {stops.map((stop) => (
                                    <MenuItem key={stop.stopId} value={stop.stopId}>
                                        {stop.name}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </>
                    )}

                    <Box mt={2}>
                        <Typography variant="subtitle2">
                            Начало: {computeStart(editingRoute?.routeStops || []) || "-"}
                        </Typography>
                        <Typography variant="subtitle2">
                            Конец: {computeEnd(editingRoute?.routeStops || []) || "-"}
                        </Typography>
                        <Typography variant="subtitle2">
                            Длина (км): {computeDistance(editingRoute?.routeStops || [])}
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Отмена</Button>
                    {editingRoute?.busRouteId && role === "Administrator" && (
                        <Button
                            onClick={async () => {
                                try {
                                    await deleteRoute(editingRoute.busRouteId);
                                    setRoutes(routes.filter(r => r.busRouteId !== editingRoute.busRouteId));
                                    handleClose();
                                } catch (err) {
                                    console.error("Ошибка удаления маршрута:", err);
                                }
                            }}
                            color="error"
                        >
                            Удалить
                        </Button>
                    )}
                    <Button onClick={handleSave} variant="contained" color="primary">
                        Сохранить маршрут
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default RoutesPanel;
