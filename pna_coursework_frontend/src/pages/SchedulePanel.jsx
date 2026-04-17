import React, { useState, useEffect, useMemo } from "react";
import {
    Box, Typography, Button, Paper, TextField, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TableSortLabel,
    Dialog, DialogTitle, DialogContent, DialogActions, FormControl,
    InputLabel, Select, MenuItem
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import { getTrips, createTrip, updateTrip, deleteTrip } from "../api/tripApi";
import { getRoutes } from "../api/routeApi";
import { getBuses } from "../api/busApi";
import { getUsers } from "../api/userApi";

function SchedulePanel({ role }) {
    const [trips, setTrips] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [buses, setBuses] = useState([]);
    const [users, setUsers] = useState([]);

    const routeById = useMemo(() => Object.fromEntries(routes.map(r => [r.busRouteId, r])), [routes]);
    const busById = useMemo(() => Object.fromEntries(buses.map(b => [b.busId, b])), [buses]);
    const userById = useMemo(() => Object.fromEntries(users.map(u => [u.userId, u])), [users]);
    const [search, setSearch] = useState("");
    const [orderBy, setOrderBy] = useState("date");
    const [order, setOrder] = useState("asc");
    const [open, setOpen] = useState(false);
    const [editingTrip, setEditingTrip] = useState(null);


    useEffect(() => {
        Promise.all([getTrips(), getRoutes(), getBuses(), getUsers()])
            .then(([tripsRes, routesRes, busesRes, usersRes]) => {
                setTrips(tripsRes.data);
                setRoutes(routesRes.data);
                setBuses(busesRes.data);
                setUsers(usersRes.data);
            })
            .catch(err => console.error("Ошибка загрузки расписания/справочников:", err));
    }, []);

    const handleSort = (property) => {
        const isAsc = orderBy === property && order === "asc";
        setOrder(isAsc ? "desc" : "asc");
        setOrderBy(property);
    };

    const statusMap =
    {
        0: "Запланирован",
        1: "В рейсе",
        2: "Завершён",
        3: "Отменён"
    };

    const viewTrips = trips.map(t => ({
        ...t,
        routeCode: routeById[t.busRouteId]?.code ?? "",
        busPlate: busById[t.busId]?.plateNumber ?? "",
        driverName: userById[t.driverId]?.fullName ?? "",
        conductorName: userById[t.conductorId]?.fullName ?? "",
        date: dayjs(t.plannedDepartureUtc).format("YYYY-MM-DD"),
        time: dayjs(t.plannedDepartureUtc).format("HH:mm"),
        status: statusMap[t.status] ?? t.status
    }));



    const sortedTrips = [...viewTrips]
        .filter(t =>
            (t.routeCode || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.busReg || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.driverName || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.conductorName || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.date || "").includes(search) ||
            (t.time || "").includes(search) ||
            (t.status || "").toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => {
            if (a[orderBy] < b[orderBy]) return order === "asc" ? -1 : 1;
            if (a[orderBy] > b[orderBy]) return order === "asc" ? 1 : -1;
            return 0;
        });

    const handleOpen = (trip = null) => {
        setEditingTrip(trip);
        setOpen(true);
    };

    const handleClose = () => {
        setEditingTrip(null);
        setOpen(false);
    };

    const handleSave = async () => {
        if (!editingTrip) return;

        const statusReverseMap = {
            "Запланирован": 0,
            "В рейсе": 1,
            "Завершён": 2,
            "Отменён": 3
        };

        const payload = {
            busRouteId: Number(editingTrip.busRouteId),
            busId: editingTrip.busId ? Number(editingTrip.busId) : null,
            driverId: editingTrip.driverId ?? null,
            conductorId: editingTrip.conductorId ?? null,
            plannedDepartureUtc: dayjs(`${editingTrip.date} ${editingTrip.time}`).format("YYYY-MM-DDTHH:mm:ss"),
            status: statusReverseMap[editingTrip.status] ?? 0,

            price: Number(editingTrip.price ?? 0),
            soldCount: Number(editingTrip.soldCount ?? 0)
        };

        try {
            if (editingTrip.tripId) {
                await updateTrip(editingTrip.tripId, payload);
                setTrips(prev =>
                    prev.map(t =>
                        t.tripId === editingTrip.tripId ? { ...t, ...payload } : t
                    )
                );
            } else {
                const res = await createTrip(payload);
                setTrips(prev => [...prev, res.data]);
            }
            handleClose();
        } catch (err) {
            console.error("Ошибка сохранения рейса:", err);
        }
    };


    return (
        <Box display="flex" flexDirection="column" alignItems="center" p={3}>
            <Typography variant="h4" gutterBottom>
                Расписание рейсов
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
                                    active={orderBy === "busRouteId"}
                                    direction={orderBy === "busRouteId" ? order : "asc"}
                                    onClick={() => handleSort("busRouteId")}
                                >
                                    Маршрут №
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "busId"}
                                    direction={orderBy === "busId" ? order : "asc"}
                                    onClick={() => handleSort("busId")}
                                >
                                    Автобус
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "date"}
                                    direction={orderBy === "date" ? order : "asc"}
                                    onClick={() => handleSort("date")}
                                >
                                    Дата
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "time"}
                                    direction={orderBy === "time" ? order : "asc"}
                                    onClick={() => handleSort("time")}
                                >
                                    Время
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
                        {sortedTrips.map((trip) => (
                            <TableRow key={trip.tripId ?? trip.id}>
                                <TableCell>{trip.routeCode}</TableCell>
                                <TableCell>{trip.busPlate}</TableCell>
                                <TableCell>{trip.date}</TableCell>
                                <TableCell>{trip.time}</TableCell>
                                <TableCell>{trip.status}</TableCell>
                                <TableCell align="right">
                                    {(
                                        role === "Administrator" ||
                                        role === "Dispatcher" ||
                                        (role === "Driver" && trip.driverId === Number(localStorage.getItem("userId"))) ||
                                        (role === "Conductor" && trip.conductorId === Number(localStorage.getItem("userId")))
                                    ) && (
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                onClick={() => handleOpen(trip)}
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
                            busRouteId: null,
                            busId: null,
                            driverId: null,
                            conductorId: null,
                            date: dayjs().format("YYYY-MM-DD"),
                            time: "00:00",
                            status: "Запланирован",
                            price: 0,
                            soldCount: 0
                        })
                    }
                >
                    Добавить рейс
                </Button>
            )}

            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingTrip?.tripId || editingTrip?.id ? "Редактировать рейс" : "Добавить рейс"}
                </DialogTitle>
                <DialogContent>
                    {(role === "Administrator" || role === "Dispatcher") && (
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Маршрут</InputLabel>
                            <Select
                                value={editingTrip?.busRouteId ?? ""}
                                onChange={(e) =>
                                    setEditingTrip({ ...editingTrip, busRouteId: Number(e.target.value) })
                                }
                            >
                                {routes.map(r => (
                                    <MenuItem key={r.busRouteId} value={r.busRouteId}>
                                        Маршрут №{r.code} — {r.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Автобус</InputLabel>
                            <Select
                                value={editingTrip?.busId ?? ""}
                                onChange={(e) =>
                                    setEditingTrip({ ...editingTrip, busId: Number(e.target.value) })
                                }
                            >
                                {buses.map(b => (
                                    <MenuItem key={b.busId} value={b.busId}>
                                        {b.plateNumber} — {b.model}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Водитель</InputLabel>
                            <Select
                                value={editingTrip?.driverId ?? ""}
                                onChange={(e) =>
                                    setEditingTrip({ ...editingTrip, driverId: Number(e.target.value) })
                                }
                            >
                                {users.filter(u => u.role === "Driver").map(u => (
                                    <MenuItem key={u.userId} value={u.userId}>
                                        {u.fullName ?? u.email}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Кондуктор</InputLabel>
                            <Select
                                value={editingTrip?.conductorId ?? ""}
                                onChange={(e) =>
                                    setEditingTrip({ ...editingTrip, conductorId: Number(e.target.value) })
                                }
                            >
                                {users.filter(u => u.role === "Conductor").map(u => (
                                    <MenuItem key={u.userId} value={u.userId}>
                                        {u.fullName ?? u.email}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <DatePicker
                            label="Дата"
                            value={dayjs(editingTrip?.date)}
                            onChange={(newValue) =>
                                setEditingTrip({ ...editingTrip, date: newValue.format("YYYY-MM-DD") })
                            }
                            slotProps={{ textField: { fullWidth: true, margin: "normal" } }}
                        />
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <TextField
                            label="Время"
                            type="time"
                            value={editingTrip?.time || ""}
                            onChange={(e) => setEditingTrip({ ...editingTrip, time: e.target.value })}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                        />
                    )}

                    {(role === "Administrator" || role === "Dispatcher" || role === "Driver") && (
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Статус рейса</InputLabel>
                            <Select
                                value={editingTrip?.status || "Запланирован"}
                                onChange={(e) =>
                                    setEditingTrip({ ...editingTrip, status: e.target.value })
                                }
                            >
                                <MenuItem value="Запланирован">Запланирован</MenuItem>
                                <MenuItem value="В рейсе">В рейсе</MenuItem>
                                <MenuItem value="Завершён">Завершён</MenuItem>
                                <MenuItem value="Отменён">Отменён</MenuItem>
                            </Select>
                        </FormControl>
                    )}

                    {(role === "Administrator" || role === "Dispatcher") && (
                        <TextField
                            label="Стоимость билета (BYN)"
                            type="number"
                            value={editingTrip?.price ?? ""}
                            onChange={(e) => {
                                let val = parseFloat(e.target.value);
                                if (isNaN(val) || val < 0) val = 0;
                                val = Math.round(val * 100) / 100;
                                setEditingTrip({ ...editingTrip, price: val });
                            }}
                            fullWidth
                            margin="normal"
                            inputProps={{ step: "0.05", min: "0" }}
                        />
                    )}

                    {(role === "Administrator" || role === "Dispatcher" || role === "Conductor") && (
                        <TextField
                            label="Продано билетов"
                            type="number"
                            value={editingTrip?.soldCount || ""}
                            onChange={(e) =>
                                setEditingTrip({
                                    ...editingTrip,
                                    soldCount: parseInt(e.target.value),
                                    lastUpdate: dayjs().format("YYYY-MM-DD HH:mm:ss")
                                })
                            }
                            fullWidth
                            margin="normal"
                        />
                    )}

                    <Box mt={2}>
                        <Typography variant="subtitle2">
                            Водитель (ID): {editingTrip?.driverId ?? "-"}
                        </Typography>
                        <Typography variant="subtitle2">
                            Кондуктор (ID): {editingTrip?.conductorId ?? "-"}
                        </Typography>
                        <Typography variant="subtitle2">
                            Общая сумма:{" "}
                            {editingTrip?.price && editingTrip?.soldCount
                                ? Math.round(editingTrip.price * editingTrip.soldCount * 100) / 100
                                : 0}{" "}
                            BYN
                        </Typography>
                        <Typography variant="subtitle2">
                            Обновлено: {editingTrip?.lastUpdate || "-"}
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Отмена</Button>
                    {(role === "Administrator") && editingTrip?.tripId && (
                        <Button
                            onClick={async () => {
                                try {
                                    await deleteTrip(editingTrip.tripId);
                                    setTrips(prev => prev.filter(t => t.tripId !== editingTrip.tripId));
                                    handleClose();
                                } catch (err) {
                                    console.error("Ошибка удаления рейса:", err);
                                }
                            }}
                            color="error"
                        >
                            Удалить
                        </Button>
                    )}
                    <Button onClick={handleSave} variant="contained" color="primary">
                        Сохранить
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default SchedulePanel;
