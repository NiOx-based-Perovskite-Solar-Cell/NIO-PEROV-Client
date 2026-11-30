import React from "react";
import DashboardLayout from "@/comps/layouts/DashboardLayout";
import { UserManagement } from "@/comps/admin/UserManagement";

export default function DashboardAdminUsersPage() {
    return (
        <DashboardLayout>
            <UserManagement />
        </DashboardLayout>
    );
}
