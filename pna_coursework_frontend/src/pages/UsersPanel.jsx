import React, { useState, useEffect } from "react";
import {
    Box, Typography, Button, Paper, TextField, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TableSortLabel,
    Dialog, DialogTitle, DialogContent, DialogActions,
    FormControl, InputLabel, Select, MenuItem
} from "@mui/material";
import {
    getUsers, createUser, updateUser, deleteUser
} from "../api/userApi";

function UsersPanel() {
    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [orderBy, setOrderBy] = useState("fullName");
    const [order, setOrder] = useState("asc");
    const [open, setOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    useEffect(() => {
        getUsers()
            .then(res => setUsers(res.data))
            .catch(err => console.error("Ошибка загрузки пользователей:", err));
    }, []);

    const handleSort = (property) => {
        const isAsc = orderBy === property && order === "asc";
        setOrder(isAsc ? "desc" : "asc");
        setOrderBy(property);
    };

    const sortedUsers = [...users]
        .filter(
            u =>
                (u.fullName ?? "").toLowerCase().includes(search.toLowerCase()) ||
                (u.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
                (u.role ?? "").toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => {
            if (a[orderBy] < b[orderBy]) return order === "asc" ? -1 : 1;
            if (a[orderBy] > b[orderBy]) return order === "asc" ? 1 : -1;
            return 0;
        });

    const handleOpen = (user = { fullName: "", email: "", role: "Driver", passwordHash: "" }) => {
        setEditingUser(user);
        setOpen(true);
    };

    const handleClose = () => {
        setEditingUser(null);
        setOpen(false);
    };

    const handleSave = async () => {
        try {
            if (editingUser?.userId) {
                await updateUser(editingUser.userId, editingUser);
                setUsers(users.map(u => u.userId === editingUser.userId ? editingUser : u));
            } else {
                const res = await createUser(editingUser);
                setUsers([...users, res.data]);
            }
            handleClose();
        } catch (err) {
            console.error("Ошибка сохранения пользователя:", err);
        }
    };

    const handleDelete = async (id) => {
        try {
            await deleteUser(id);
            setUsers(users.filter(u => u.userId !== id));
            handleClose();
        } catch (err) {
            console.error("Ошибка удаления пользователя:", err);
        }
    };

    return (
        <Box display="flex" flexDirection="column" alignItems="center" p={3}>
            <Typography variant="h4" gutterBottom>
                Управление пользователями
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

            <TableContainer component={Paper} sx={{ width: "100%" }}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "fullName"}
                                    direction={orderBy === "fullName" ? order : "asc"}
                                    onClick={() => handleSort("fullName")}
                                >
                                    ФИО
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "email"}
                                    direction={orderBy === "email" ? order : "asc"}
                                    onClick={() => handleSort("email")}
                                >
                                    Email
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={orderBy === "role"}
                                    direction={orderBy === "role" ? order : "asc"}
                                    onClick={() => handleSort("role")}
                                >
                                    Роль
                                </TableSortLabel>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {sortedUsers.map((user) => (
                            <TableRow key={user.userId}>
                                <TableCell>{user.fullName}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell>{user.role}</TableCell>
                                <TableCell align="right">
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        onClick={() => handleOpen(user)}
                                    >
                                        Редактировать
                                    </Button>
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        color="error"
                                        onClick={() => handleDelete(user.userId)}
                                        sx={{ ml: 1 }}
                                    >
                                        Удалить
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={open} onClose={handleClose}>
                <DialogTitle>
                    {editingUser?.userId ? "Редактировать пользователя" : "Добавить пользователя"}
                </DialogTitle>
                <DialogContent>
                    <TextField
                        label="ФИО"
                        value={editingUser?.fullName || ""}
                        onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                        fullWidth
                        margin="normal"
                    />
                    <TextField
                        label="Email"
                        value={editingUser?.email || ""}
                        onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                        fullWidth
                        margin="normal"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Отмена</Button>
                    <Button onClick={handleSave} variant="contained" color="primary">
                        Сохранить
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default UsersPanel;
