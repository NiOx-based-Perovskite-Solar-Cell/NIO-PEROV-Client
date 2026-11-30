import React from "react";
import { Lang, useT } from "@/i18n/LanguageContext";
import { NIO_PEROV_COLORS } from "./NioPerovLogo";

const OPTIONS: { value: Lang; label: string }[] = [
    { value: "en", label: "EN" },
    { value: "th", label: "TH" },
];

/** ปุ่มสลับภาษา EN / TH */
export function LanguageToggle() {
    const { lang, setLang, t } = useT();

    return (
        <div
            role="group"
            aria-label={t("Language")}
            className="inline-flex shrink-0 rounded-md border p-0.5 text-[12px] font-semibold"
            style={{ borderColor: NIO_PEROV_COLORS.border, backgroundColor: "#FFFFFF" }}
        >
            {OPTIONS.map((o) => {
                const active = lang === o.value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLang(o.value)}
                        className="px-2 py-0.5 rounded cursor-pointer"
                        style={{
                            backgroundColor: active ? NIO_PEROV_COLORS.ink : "transparent",
                            color: active ? "#FFFFFF" : NIO_PEROV_COLORS.muted,
                        }}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
