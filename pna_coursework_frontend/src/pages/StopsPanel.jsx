import React, { useState, useEffect } from "react";
import {
    Box, Typography, Button, Paper, TextField, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TableSortLabel,
    Dialog, DialogTitle, DialogContent, DialogActions
} from "@mui/material";
import { getStops, createStop, updateStop, deleteStop } from "../api/stopApi";

function StopsPanel({ role }) {
    const [stops, setStops] = useState([]);
    const [search, setSearch] = useState("");
    const [orderBy, setOrderBy] = useState("name");
    const [order, setOrder] = useState("asc");
    const [openEdit, setOpenEdit] = useState(false);
    const [editingStop, setEditingStop] = useState(null);

    useEffect(() => {
        getStops()
            .then(res => setStops(res.data))
            .catch(err => console.error("Ошибка загрузки остановок:", err));
    }, []);

    const handleSort = (property) => {
        const isAsc = orderBy === property && order === "asc";
        setOrder(isAsc ? "desc" : "asc");
        setOrderBy(property);
    };

    const sortedStops = [...stops]
        .filter(
            s =>
                s.name.toLowerCase().includes(search.toLowerCase()) ||
                String(s.latitude).includes(search) ||
                String(s.longitude).includes(search)
        )
        .sort((a, b) => {
            if (a[orderBy] < b[orderBy]) return order === "asc" ? -1 : 1;
            if (a[orderBy] > b[orderBy]) return order === "asc" ? 1 : -1;
            return 0;
        });

    const handleOpenEdit = (stop = null) => {
        setEditingStop(stop || { name: "", latitude: 0, longitude: 0 });
        setOpenEdit(true);
    };

    const handleClose = () => {
        setEditingStop(null);
        setOpenEdit(false);
    };

    const handleDeleteStop = async (id) => {
        try {
            await deleteStop(id);
            setStops(stops.filter(s => s.stopId !== id));
            handleClose();
        } catch (err) {
            console.error("Ошибка удаления остановки:", err);
        }
    };

    const handleSaveStop = async () => {
        try {
            const payload = {
                name: editingStop.name,
                latitude: Number(editingStop.latitude),
                longitude: Number(editingStop.longitude)
            };

            if (editingStop?.stopId) {
                await updateStop(editingStop.stopId, { stopId: editingStop.stopId, ...payload });
                setStops(stops.map(s => s.stopId === editingStop.stopId ? { ...s, ...payload } : s));
            } else {
                const res = await createStop(payload);
                setStops([...stops, res.data]);
            }

            handleClose();
        } catch (err) {
            console.error("Ошибка сохранения остановки:", err);
        }
    };

    return (
        <Box display="flex" flexDirection="column" alignItems="center" p={3}>
            <Typography variant="h4" gutterBottom>
                Управление остановками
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
                                    active={orderBy === "name"}
                                    direction={orderBy === "name" ? order : "asc"}
                                    onClick={() => handleSort("name")}
                                >
                                    Название
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "latitude"}
                                    direction={orderBy === "latitude" ? order : "asc"}
                                    onClick={() => handleSort("latitude")}
                                >
                                    Широта
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "longitude"}
                                    direction={orderBy === "longitude" ? order : "asc"}
                                    onClick={() => handleSort("longitude")}
                                >
                                    Долгота
                                </TableSortLabel>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {sortedStops.map((stop) => (
                            <TableRow key={stop.stopId}>
                                <TableCell>{stop.name}</TableCell>
                                <TableCell>{stop.latitude}</TableCell>
                                <TableCell>{stop.longitude}</TableCell>
                                <TableCell align="right">
                                    {(role === "Administrator" || role === "Dispatcher") && (
                                        <Box display="flex" flexDirection="row" justifyContent="flex-end">
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                onClick={() => handleOpenEdit(stop)}
                                            >
                                                Редактировать
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                color="error"
                                                sx={{ ml: 1 }}
                                                onClick={() => handleDeleteStop(stop.stopId)}
                                            >
                                                Удалить
                                            </Button>
                                        </Box>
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
                    onClick={() => handleOpenEdit({ name: "", latitude: 0, longitude: 0 })}
                >
                    Добавить остановку
                </Button>
            )}

            {/* Модальное окно редактирования остановки */}
            <Dialog open={openEdit} onClose={handleClose}>
                <DialogTitle>{editingStop?.stopId ? "Редактировать остановку" : "Добавить остановку"}</DialogTitle>
                <DialogContent>
                    <TextField
                        label="Название"
                        value={editingStop?.name || ""}
                        onChange={(e) => setEditingStop({ ...editingStop, name: e.target.value })}
                        fullWidth
                        margin="normal"
                    />
                    <TextField
                        label="Широта"
                        type="number"
                        value={editingStop?.latitude || 0}
                        onChange={(e) => setEditingStop({ ...editingStop, latitude: parseFloat(e.target.value) })}
                        fullWidth
                        margin="normal"
                    />
                    <TextField
                        label="Долгота"
                        type="number"
                        value={editingStop?.longitude || 0}
                        onChange={(e) => setEditingStop({ ...editingStop, longitude: parseFloat(e.target.value) })}
                        fullWidth
                        margin="normal"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Отмена</Button>
                    {editingStop?.stopId && role === "Administrator" && (
                        <Button onClick={() => handleDeleteStop(editingStop.stopId)} color="error">
                            Удалить
                        </Button>
                    )}
                    <Button onClick={handleSaveStop} variant="contained" color="primary">
                        Сохранить
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default StopsPanel;
