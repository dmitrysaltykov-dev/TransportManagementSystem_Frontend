import React, { useState } from "react";
import { Tabs, Tab, Box } from "@mui/material";
import UsersPanel from "./UsersPanel";
import BusesPanel from "./BusesPanel";
import RoutesPanel from "./RoutesPanel";
import SchedulePanel from "./SchedulePanel";
import StopsPanel from "./StopsPanel"

function Home() {
    const [tab, setTab] = useState(0);

    const role = localStorage.getItem("role");

    const handleChange = (event, newValue) => {
        setTab(newValue);
    };

    const tabsByRole = {
        Administrator: [
            { label: "Пользователи", component: <UsersPanel role={role} /> },
            { label: "Автобусы", component: <BusesPanel role={role} /> },
            { label: "Маршруты", component: <RoutesPanel role={role} /> },
            { label: "Расписание", component: <SchedulePanel role={role} /> },
            { label: "Остановки", component: <StopsPanel role={role} /> }
        ],
        Dispatcher: [
            { label: "Автобусы", component: <BusesPanel role={role} /> },
            { label: "Маршруты", component: <RoutesPanel role={role} /> },
            { label: "Расписание", component: <SchedulePanel role={role} /> },
            { label: "Остановки", component: <StopsPanel role={role} /> }
        ],
        Driver: [
            { label: "Расписание", component: <SchedulePanel role={role} /> }
        ],
        Conductor: [
            { label: "Расписание", component: <SchedulePanel role={role} /> }
        ],
    };

    const tabs = tabsByRole[role] || [];

    return (
        <Box>
            <Tabs
                value={tab}
                onChange={handleChange}
                centered
                variant="fullWidth"
                sx={{
                    "& .MuiTab-root": {
                        color: "white",
                    },
                    "& .MuiTab-root.Mui-selected": {
                        color: "royalblue",
                    },
                    "& .MuiTabs-indicator": {
                        backgroundColor: "royalblue"
                    }
                }}
            >
                {tabs.map((t, index) => (
                    <Tab key={index} label={t.label} />
                ))}
            </Tabs>
            <Box p={3}>{tabs[tab]?.component}</Box>
        </Box>
    );
}

export default Home;
