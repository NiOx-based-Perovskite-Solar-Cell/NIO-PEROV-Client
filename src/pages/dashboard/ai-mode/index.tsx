import React from 'react'
import DashboardLayout from "@/comps/layouts/DashboardLayout";
import { SectionHeading } from "@/comps/layouts/SectionHeading";

function PageContent() {
    return (
        <div className="w-full">
            <SectionHeading base="AI " accent="Mode" />
        </div>
    );
}

export default function DashboardAIModePage() {
    return (
        <DashboardLayout>
            <PageContent></PageContent>
        </DashboardLayout>
    );
}
