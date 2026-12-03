import React from "react";
import Link from "next/link";
import { IconHistory } from "@tabler/icons-react";
import { SectionHeading } from "@/comps/layouts/SectionHeading";
import { useNotification } from "@/comps/noti/notiComp";
import { draftSavedAtText } from "@/utils/entryDraft";
import { useT } from "@/i18n/LanguageContext";
import { EntryDraft } from "@/utils/interface/entryDraft.types";
import { EntrySteps } from "./EntrySteps";

interface EntryHeaderProps {
    draft: EntryDraft;
    crumb: string; // ต่อท้าย "Raw Data Config / "
    title: { base: string; accent: string };
    step: number[]; // ขั้นที่ทำอยู่ใน EntrySteps
    restored: boolean;
    onClear: () => Promise<void> | void;
}

/** ส่วนหัวของทุกขั้นการกรอก: breadcrumb, สถานะ draft ในเครื่อง, ปุ่มล้างค่า, stepper */
export function EntryHeader({ draft, crumb, title, step, restored, onClear }: EntryHeaderProps) {
    const { showNotification } = useNotification();
    const { t, lang } = useT();
    const basePath = `/dashboard/raw-data/${draft.paper_id ?? "new"}`;

    const handleClear = async () => {
        if (!window.confirm(t("Clear everything entered for this paper? (all steps, all samples)"))) return;
        await onClear();
        showNotification(t("Cleared"), t("The saved draft has been deleted"), "success");
    };

    return (
        <>
            <div className="flex flex-wrap gap-4 items-end justify-between">
                <div className="flex flex-col gap-1">
                    <div className="text-[13px] text-[#6B6B6B]">
                        <Link href="/dashboard/raw-data" className="text-[#6B6B6B] underline">Raw Data Config</Link>
                        {" / "}{crumb}
                    </div>
                    <SectionHeading base={title.base} accent={title.accent} />
                </div>
                <div className="flex items-center gap-3 text-[13px] text-[#6B6B6B]">
                    {/* ไม่มีปุ่ม save - ทุกการแก้ถูกบันทึกในเบราว์เซอร์ทันที */}
                    <span role="status">
                        {t("Auto-saved in this browser {time}", { time: draftSavedAtText(draft.updated_at, lang) })}
                    </span>
                    <button
                        type="button"
                        onClick={handleClear}
                        className="h-9 px-3 rounded-lg border border-[#D4D4D4] bg-white text-[#B23B3B] hover:bg-[#FBEAEA] cursor-pointer"
                    >
                        {t("Clear")}
                    </button>
                </div>
            </div>

            {restored && (
                <div className="flex gap-2.5 items-start bg-[#EEF4FD] rounded-[10px] px-4 py-3 text-[14px] leading-[22px] text-[#1F4F9E]">
                    <IconHistory size={18} className="shrink-0 mt-0.5" />
                    <span>
                        {t("Restored your saved draft · it is stored only in this browser and kept until you click Clear.")}{" "}
                        {t("Nothing is sent to the database until you submit it in the Review step.")}
                    </span>
                </div>
            )}

            <EntrySteps current={step} basePath={basePath} />
        </>
    );
}

/** ข้อความระหว่างโหลด draft / โหลดไม่สำเร็จ */
export function DraftLoading({ error }: { error: boolean }) {
    const { t } = useT();
    return error
        ? <div className="py-20 text-center text-[#B23B3B]">{t("Failed to load the paper")}</div>
        : <div className="py-20 text-center text-[#6B6B6B]">{t("Loading…")}</div>;
}
