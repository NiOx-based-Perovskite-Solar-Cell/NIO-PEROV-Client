import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { th } from "./th";

/**
 * เปลี่ยนภาษา TH / EN ทั้งเว็บ
 *
 * ใช้ข้อความภาษาอังกฤษเป็น key:  t("Add paper")  -> ภาษาไทยดึงจาก th.ts
 * ไม่เจอใน th.ts = แสดงภาษาอังกฤษ (หน้าไม่มีวันว่าง)
 * แทนค่าตัวแปรด้วย {ชื่อ}:  t("Showing {n} of {total} papers", { n: 10, total: 42 })
 *
 * ภาษาที่เลือกเก็บใน localStorage - server render เป็นภาษาอังกฤษเสมอ แล้วเปลี่ยนตอนโหลดฝั่ง client
 */

export type Lang = "en" | "th";
export type TFunction = (text: string, vars?: Record<string, string | number>) => string;

const STORAGE_KEY = "nio-perov:lang";
const CHANGE_EVENT = "nio-perov:lang-change";

function readLang(): Lang {
    try {
        return localStorage.getItem(STORAGE_KEY) === "th" ? "th" : "en";
    } catch {
        return "en";
    }
}

function subscribe(onChange: () => void) {
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange); // เปลี่ยนจากอีกแท็บ
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onChange);
    };
}

const fill = (text: string, vars?: Record<string, string | number>) =>
    vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;

/** แปลนอก component (เช่น review.ts) - ส่ง lang มาเอง */
export const translate = (lang: Lang, text: string, vars?: Record<string, string | number>) =>
    fill(lang === "th" ? th[text] ?? text : text, vars);

/** locale สำหรับวันที่ / ตัวเลข (th ใช้ปี ค.ศ. ให้ตรงกับข้อมูล paper) */
export const dateLocale = (lang: Lang) => (lang === "th" ? "th-TH-u-ca-gregory" : "en-GB");

interface LanguageContextValue {
    lang: Lang;
    setLang: (lang: Lang) => void;
    t: TFunction;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Lang);

    const setLang = useCallback((next: Lang) => {
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // เก็บไม่ได้ (private mode) - เปลี่ยนแค่หน้านี้
        }
        window.dispatchEvent(new Event(CHANGE_EVENT));
    }, []);

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    const value = useMemo<LanguageContextValue>(
        () => ({ lang, setLang, t: (text, vars) => translate(lang, text, vars) }),
        [lang, setLang],
    );

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useT(): LanguageContextValue {
    const ctx = useContext(LanguageContext);
    if (!ctx) throw new Error("useT() must be used inside <LanguageProvider>");
    return ctx;
}
