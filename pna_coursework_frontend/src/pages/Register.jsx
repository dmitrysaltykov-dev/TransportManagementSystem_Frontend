import React, { useState } from "react";
import {
    Box, TextField, Button, Typography, Paper,
    FormControl, InputLabel, Select, MenuItem
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import api from "../api";

function Register() {
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        role: "Driver"
    });
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post("/Auth/register", {
                email: form.email,
                password: form.password,
                role: form.role,
                fullName: form.fullName,
                licenseNumber: form.role === "Driver" ? form.licenseNumber : null
            });
            alert("Регистрация успешна!");
            navigate("/login");
        } catch {
            alert("Ошибка при регистрации");
        }
    };

    return (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
            <Paper elevation={3} sx={{ padding: 4, width: 400 }}>
                <Typography variant="h5" align="center" gutterBottom>
                    Регистрация
                </Typography>
                <form onSubmit={handleSubmit}>
                    <TextField
                        label="ФИО"
                        name="fullName"
                        value={form.fullName}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                    />
                    <TextField
                        label="Email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                    />
                    <TextField
                        label="Пароль"
                        name="password"
                        type="password"
                        value={form.password}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                    />
                    {form.role === "Driver" && (
                        <TextField
                            label="Номер лицензии"
                            name="licenseNumber"
                            value={form.licenseNumber || ""}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                    )}
                    <FormControl fullWidth margin="normal">
                        <InputLabel>Роль</InputLabel>
                        <Select
                            name="role"
                            value={form.role}
                            onChange={handleChange}
                        >
                            <MenuItem value="Administrator">Администратор</MenuItem>
                            <MenuItem value="Dispatcher">Диспетчер</MenuItem>
                            <MenuItem value="Driver">Водитель</MenuItem>
                            <MenuItem value="Conductor">Кондуктор</MenuItem>
                        </Select>
                    </FormControl>
                    <Button type="submit" variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
                        Зарегистрироваться
                    </Button>
                    <Button onClick={() => navigate("/login")} fullWidth sx={{ mt: 1 }}>
                        Уже есть аккаунт? Войти
                    </Button>
                </form>
            </Paper>
        </Box>
    );
}

export default Register;
