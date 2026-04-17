import React, { useState, useEffect } from "react";
import {
    Box, Typography, Button, Paper, TextField, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TableSortLabel,
    Dialog, DialogTitle, DialogContent, DialogActions,
    FormControl, InputLabel, Select, MenuItem, List, ListItem, ListItemText, ListItemButton
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import {
    getBuses, createBus, updateBus, deleteBus
} from "../api/busApi";
import {
    getRecordsByBus, createRecord, updateRecord, deleteRecord
} from "../api/maintenanceApi";

function BusesPanel({ role }) {
    const [buses, setBuses] = useState([]);
    const [search, setSearch] = useState("");
    const [orderBy, setOrderBy] = useState("plateNumber");
    const [order, setOrder] = useState("asc");
    const [openEdit, setOpenEdit] = useState(false);
    const [openService, setOpenService] = useState(false);
    const [editingBus, setEditingBus] = useState(null);
    const [selectedRecord, setSelectedRecord] = useState(null);

    useEffect(() => {
        getBuses()
            .then(res => setBuses(res.data))
            .catch(err => console.error("Ошибка загрузки автобусов:", err));
    }, []);

    const handleSort = (property) => {
        const isAsc = orderBy === property && order === "asc";
        setOrder(isAsc ? "desc" : "asc");
        setOrderBy(property);
    };

    const sortedBuses = [...buses]
        .filter(
            b =>
                b.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
                b.model.toLowerCase().includes(search.toLowerCase()) ||
                String(b.capacity).includes(search)
        )
        .sort((a, b) => {
            if (a[orderBy] < b[orderBy]) return order === "asc" ? -1 : 1;
            if (a[orderBy] > b[orderBy]) return order === "asc" ? 1 : -1;
            return 0;
        });

    const handleOpenEdit = (bus = null) => {
        setEditingBus(bus);
        setOpenEdit(true);
    };

    const handleOpenService = async (bus) => {
        setEditingBus(bus);
        try {
            const res = await getRecordsByBus(bus.busId);
            setEditingBus({ ...bus, serviceRecords: res.data });
        } catch (err) {
            console.error("Ошибка загрузки записей обслуживания:", err);
        }
        setOpenService(true);
    };


    const handleClose = () => {
        setEditingBus(null);
        setOpenEdit(false);
        setOpenService(false);
    };

    const handleDeleteBus = async (id) => {
        try {
            await deleteBus(id);
            setBuses(buses.filter(b => b.busId !== id));
            handleClose();
        } catch (err) {
            console.error("Ошибка удаления автобуса:", err);
        }
    };

    const handleSaveBus = async () => {
        try {
            const payload = {
                plateNumber: editingBus.plateNumber,
                model: editingBus.model,
                capacity: Number(editingBus.capacity),
                active: editingBus.active ?? false,
                serviceable: editingBus.serviceable ?? true
            };

            if (editingBus?.busId) {
                await updateBus(editingBus.busId, payload);
                setBuses(buses.map(b => b.busId === editingBus.busId ? { ...b, ...payload } : b));
            } else {
                const res = await createBus(payload);
                setBuses([...buses, res.data]);
            }

            handleClose();
        } catch (err) {
            console.error("Ошибка сохранения автобуса:", err);
        }
    };

    const handleSaveRecord = async () => {
        if (!selectedRecord) return;

        const updatedRecord = {
            maintenanceRecordId: selectedRecord.maintenanceRecordId,
            busId: selectedRecord.busId,
            type: selectedRecord.type,
            amount: selectedRecord.amount,
            dateUtc: dayjs(selectedRecord.dateUtc).toISOString(),
            note: selectedRecord.note
        };

        try {
            await updateRecord(updatedRecord.maintenanceRecordId, updatedRecord);

            const updatedRecords = editingBus.serviceRecords.map(r =>
                r.maintenanceRecordId === updatedRecord.maintenanceRecordId ? updatedRecord : r
            );

            setEditingBus({ ...editingBus, serviceRecords: updatedRecords });
            setSelectedRecord(updatedRecord);
            setOpenService(false);
        } catch (err) {
            console.error("Ошибка сохранения записи:", err);
        }
    };

    return (
        <Box display="flex" flexDirection="column" alignItems="center" p={3}>
            <Typography variant="h4" gutterBottom>
                Управление автобусами
            </Typography>

            <TextField
                label="Поиск"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{
                    mb: 2, width: "40%",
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
                                    active={orderBy === "plateNumber"}
                                    direction={orderBy === "plateNumber" ? order : "asc"}
                                    onClick={() => handleSort("plateNumber")}
                                >
                                    Регистрационный знак
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "model"}
                                    direction={orderBy === "model" ? order : "asc"}
                                    onClick={() => handleSort("model")}
                                >
                                    Модель
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "capacity"}
                                    direction={orderBy === "capacity" ? order : "asc"}
                                    onClick={() => handleSort("capacity")}
                                >
                                    Вместимость
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "active"}
                                    direction={orderBy === "active" ? order : "asc"}
                                    onClick={() => handleSort("active")}
                                >
                                    Активность
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "serviceable"}
                                    direction={orderBy === "serviceable" ? order : "asc"}
                                    onClick={() => handleSort("serviceable")}
                                >
                                    Состояние
                                </TableSortLabel>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {sortedBuses.map((bus) => (
                            <TableRow key={bus.busId}>
                                <TableCell>{bus.plateNumber}</TableCell>
                                <TableCell>{bus.model}</TableCell>
                                <TableCell>{bus.capacity}</TableCell>
                                <TableCell>
                                    {bus.active ? "В рейсе" : "Не в рейсе"}
                                </TableCell>
                                <TableCell>
                                    {bus.serviceable ? "Исправен" : "Неисправен"}
                                </TableCell>
                                <TableCell align="right">
                                    {(role === "Administrator" || role === "Dispatcher") && (
                                        <Button variant="outlined" size="small" onClick={() => handleOpenEdit(bus)}>
                                            Редактировать
                                        </Button>
                                    )}
                                </TableCell>
                                <TableCell align="right">
                                    {(role === "Administrator" || role === "Dispatcher") && (
                                        <Button variant="outlined" size="small" sx={{ ml: 1 }} onClick={() => handleOpenService(bus)}>
                                            Обслуживание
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
                        handleOpenEdit({
                            plateNumber: "",
                            model: "",
                            capacity: "",
                            active: false,
                            serviceable: true
                        })
                    }
                >
                    Добавить автобус
                </Button>
            )}

            {/* Модальное окно редактирования автобуса */}
            <Dialog open={openEdit} onClose={handleClose}>
                <DialogTitle>{editingBus?.busId ? "Редактировать автобус" : "Добавить автобус"}</DialogTitle>
                <DialogContent>
                    <TextField
                        label="Регистрационный знак"
                        value={editingBus?.plateNumber || ""}
                        onChange={(e) => setEditingBus({ ...editingBus, plateNumber: e.target.value })}
                        fullWidth
                        margin="normal"
                    />
                    <TextField
                        label="Модель"
                        value={editingBus?.model || ""}
                        onChange={(e) => setEditingBus({ ...editingBus, model: e.target.value })}
                        fullWidth
                        margin="normal"
                    />
                    <TextField
                        label="Вместимость"
                        type="number"
                        value={editingBus?.capacity || ""}
                        onChange={(e) => setEditingBus({ ...editingBus, capacity: e.target.value })}
                        fullWidth
                        margin="normal"
                    />

                    <FormControl fullWidth margin="normal">
                        <InputLabel>Активность</InputLabel>
                        <Select
                            value={editingBus?.active ? "В рейсе" : "Не в рейсе"}
                            onChange={(e) =>
                                setEditingBus({ ...editingBus, active: e.target.value === "В рейсе" })
                            }
                        >
                            <MenuItem value="В рейсе">В рейсе</MenuItem>
                            <MenuItem value="Не в рейсе">Не в рейсе</MenuItem>
                        </Select>
                    </FormControl>

                    <FormControl fullWidth margin="normal">
                        <InputLabel>Состояние</InputLabel>
                        <Select
                            value={editingBus?.serviceable ? "Исправен" : "Неисправен"}
                            onChange={(e) =>
                                setEditingBus({ ...editingBus, serviceable: e.target.value === "Исправен" })
                            }
                        >
                            <MenuItem value="Исправен">Исправен</MenuItem>
                            <MenuItem value="Неисправен">Неисправен</MenuItem>
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Отмена</Button>
                    {editingBus?.busId && role === "Administrator" && (
                        <Button
                            onClick={() => handleDeleteBus(editingBus.busId)}
                            color="error"
                        >
                            Удалить
                        </Button>
                    )}
                    <Button onClick={handleSaveBus} variant="contained" color="primary">
                        Сохранить
                    </Button>
                </DialogActions>
            </Dialog>


            {/* Модальное окно обслуживания */}
            <Dialog open={openService} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>Обслуживание автобуса</DialogTitle>
                <DialogContent>
                    <Typography variant="subtitle1" gutterBottom>
                        {editingBus?.plateNumber} — {editingBus?.model}
                    </Typography>

                    <Button
                        variant="contained"
                        color="primary"
                        sx={{ mb: 2 }}
                        onClick={async () => {
                            const newRecord = {
                                busId: editingBus.busId,
                                type: "Обслуживание",
                                amount: 0,
                                dateUtc: dayjs().toISOString(),
                                note: ""
                            };
                            try {
                                const res = await createRecord(newRecord);
                                const updatedRecords = [...(editingBus.serviceRecords || []), res.data];
                                setEditingBus({ ...editingBus, serviceRecords: updatedRecords });
                                setSelectedRecord(res.data);
                            } catch (err) {
                                console.error("Ошибка добавления записи:", err);
                            }
                        }}
                    >
                        Добавить запись
                    </Button>


                    {/* Список записей обслуживания/ремонта */}
                    <List sx={{ maxHeight: 200, overflow: "auto", mb: 2 }}>
                        {editingBus?.serviceRecords?.map((record) => (
                            <ListItem key={record.maintenanceRecordId} disablePadding>
                                <ListItemButton
                                    selected={selectedRecord?.maintenanceRecordId === record.maintenanceRecordId}
                                    onClick={() => setSelectedRecord({ ...record, dateUtc: dayjs(record.dateUtc) })}
                                >
                                    <ListItemText
                                        primary={`${record.type} — ${record.amount} BYN`}
                                        secondary={dayjs(record.dateUtc).format("YYYY-MM-DD")}
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>

                    {/* Редактирование выбранной записи */}
                    {selectedRecord && (
                        <>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Тип</InputLabel>
                                <Select
                                    value={selectedRecord.type}
                                    onChange={(e) =>
                                        setSelectedRecord({ ...selectedRecord, type: e.target.value })
                                    }
                                >
                                    <MenuItem value="Обслуживание">Обслуживание</MenuItem>
                                    <MenuItem value="Ремонт">Ремонт</MenuItem>
                                </Select>
                            </FormControl>

                            <TextField
                                label="Сумма"
                                type="number"
                                value={selectedRecord.amount}
                                onChange={(e) => {
                                    let val = parseFloat(e.target.value);
                                    if (isNaN(val) || val < 0) val = 0;
                                    val = Math.round(val * 100) / 100;
                                    setSelectedRecord({ ...selectedRecord, amount: val });
                                }}
                                fullWidth
                                margin="normal"
                                inputProps={{ step: "0.10", min: "0" }}
                            />

                            <DatePicker
                                label="Дата"
                                value={selectedRecord?.dateUtc ? dayjs(selectedRecord.dateUtc) : null}
                                onChange={(newValue) =>
                                    setSelectedRecord({
                                        ...selectedRecord,
                                        dateUtc: newValue ? newValue.toISOString() : null
                                    })
                                }
                                slotProps={{ textField: { fullWidth: true, margin: "normal" } }}
                            />

                            <TextField
                                label="Заметка"
                                value={selectedRecord.note}
                                onChange={(e) =>
                                    setSelectedRecord({ ...selectedRecord, note: e.target.value })
                                }
                                fullWidth
                                margin="normal"
                            />
                        </>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Закрыть</Button>
                    {selectedRecord && (
                        <Button
                            onClick={async () => {
                                try {
                                    await deleteRecord(selectedRecord.maintenanceRecordId);
                                    const updatedRecords = editingBus.serviceRecords.filter(r => r.maintenanceRecordId !== selectedRecord.maintenanceRecordId);
                                    setEditingBus({ ...editingBus, serviceRecords: updatedRecords });
                                    setSelectedRecord(null);
                                } catch (err) {
                                    console.error("Ошибка удаления записи:", err);
                                }
                            }}
                            color="error"
                        >
                            Удалить запись
                        </Button>

                    )}

                    <Button onClick={handleSaveRecord} variant="contained" color="primary">
                        Сохранить запись
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default BusesPanel;