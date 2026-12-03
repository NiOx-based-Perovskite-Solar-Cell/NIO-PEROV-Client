import {
    IconChartBar,
    IconDatabaseCog,
    IconAdjustmentsHorizontal,
    IconRobot,
    IconUserShield,
    IconDatabaseEdit,
} from "@tabler/icons-react";

export const tabDashboard = [
    {
        label: "Statistics",
        route: "/dashboard/visualize",
        icon: <IconChartBar size={18} stroke={1.8} />,
    },
    {
        label: "Raw Data Config",
        route: "/dashboard/raw-data",
        icon: <IconDatabaseCog size={18} stroke={1.8} />,
    },
    {
        label: "AI Mode",
        route: "/dashboard/ai-mode",
        icon: <IconRobot size={18} stroke={1.8} />,
    }
    // {
    //     label: "Feature Data Config",
    //     route: "/dashboard/feature-data",
    //     icon: <IconAdjustmentsHorizontal size={18} stroke={1.8} />,
    // },
    // {
    //     label: "Method Prediction",
    //     route: "/dashboard/methods",
    //     icon: <IconRobot size={18} stroke={1.8} />,
    // },
];

// หมวด Admin - แสดงเฉพาะคนที่มีสิทธิ์ access.users.read (ดู useSidebarUser)
export const tabAdmin = [
    {
        label: "Users & Roles",
        route: "/dashboard/admin/users",
        icon: <IconUserShield size={18} stroke={1.8} />,
    },
    {
        label: "Reference Data",
        route: "/dashboard/admin/lookups",
        icon: <IconDatabaseEdit size={18} stroke={1.8} />,
    },
];
