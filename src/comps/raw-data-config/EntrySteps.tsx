import React from "react";
import Link from "next/link";
import { useT } from "@/i18n/LanguageContext";

// ขั้นตอนกรอกข้อมูล 1 paper (หน้า 07-10 ใน design) + หน้าที่ขั้นนั้นอยู่ (ต่อท้าย basePath)
// Paper & Samples อยู่หน้าเดียวกัน, Results & Stability อยู่หน้าเดียวกัน
const STEPS = [
    { label: "Paper", path: "" },
    { label: "Samples", path: "" },
    { label: "Device stack", path: "/stack" },
    { label: "Results", path: "/results" },
    { label: "Stability", path: "/results" },
    { label: "Review", path: "/review" },
];

interface EntryStepsProps {
    // ขั้นที่ทำอยู่ (index ใน STEPS) - หน้า Paper & samples ทำขั้น 0 และ 1 พร้อมกัน
    current: number[];
    basePath: string; // เช่น /dashboard/raw-data/new
}

/** stepper: กดขั้นไหนก็ไปหน้านั้นได้เลย (ข้อมูลที่กรอกเก็บในเบราว์เซอร์แล้ว ไม่หาย) - ตรวจความครบถ้วนที่ขั้น Review */
export function EntrySteps({ current, basePath }: EntryStepsProps) {
    const { t } = useT();
    return (
        <nav aria-label={t("Steps")}>
            <ol className="flex flex-wrap gap-2 list-none m-0 p-0">
                {STEPS.map(({ label, path }, i) => {
                    const active = current.includes(i);
                    const content = (
                        <>
                            <span
                                className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-[13px] ${active ? "bg-white text-[#1F1F1F]" : "bg-[#F0F0F0]"}`}
                            >
                                {i + 1}
                            </span>
                            {t(label)}
                        </>
                    );
                    const base = "inline-flex items-center gap-2 min-h-10 pl-1.5 pr-3.5 rounded-full text-[14px]";
                    return (
                        <li key={label}>
                            {active ? (
                                <span aria-current="step" className={`${base} bg-[#1F1F1F] text-white font-semibold`}>
                                    {content}
                                </span>
                            ) : (
                                <Link
                                    href={`${basePath}${path}`}
                                    className={`${base} bg-white border border-[#E3E3E3] text-[#4A4A4A] hover:border-[#1F1F1F] hover:text-[#1F1F1F]`}
                                >
                                    {content}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
