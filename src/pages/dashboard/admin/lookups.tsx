import React from "react";
import DashboardLayout from "@/comps/layouts/DashboardLayout";
import { LookupManagement } from "@/comps/admin/lookups/LookupManagement";

export default function DashboardAdminLookupsPage() {
    return (
        <DashboardLayout>
            <LookupManagement />
        </DashboardLayout>
    );
}
