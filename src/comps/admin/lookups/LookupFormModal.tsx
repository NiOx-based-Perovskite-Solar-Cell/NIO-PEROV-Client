import React, { useEffect, useState } from "react";
import { IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import { useT } from "@/i18n/LanguageContext";
import { ParamTemplateItem } from "@/utils/interface/lookup.types";
import { FieldErrors, FormValues, LookupRow, LookupTable, toFormValues, toRequestBody } from "./lookupTables";

export interface SelectOption {
    value: string;
    label: string;
}

interface LookupFormModalProps {
    table: LookupTable;
    row: LookupRow | null; // null = เพิ่มใหม่
    options: Record<string, SelectOption[]>; // ตัวเลือกของ select ตาม OptionSource
    saving: boolean;
    onSave: (body: Record<string, unknown>) => void;
    onClose: () => void;
}

const inputClass =
    "w-full h-10 px-3 border border-[#949494] rounded-lg text-[14px] bg-white text-[#1F1F1F] disabled:bg-[#F5F5F5] disabled:text-[#6B6B6B] disabled:border-[#D4D4D4]";

/** ฟอร์มเพิ่ม / แก้ 1 แถวของตาราง dictionary - ช่องสร้างจาก table.fields */
export function LookupFormModal({ table, row, options, saving, onSave, onClose }: LookupFormModalProps) {
    const { t } = useT();
    const isEdit = row !== null;
    const [values, setValues] = useState<FormValues>(() => toFormValues(table, row));
    const [errors, setErrors] = useState<FieldErrors>({});
    // เปิดฟอร์มแล้ว focus ช่องแรกที่แก้ได้
    useEffect(() => {
        const first = table.fields.find((f) => f.type !== "params" && !(row !== null && f.lockedOnEdit));
        if (first) document.getElementById(`lookup-${first.key}`)?.focus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !saving) onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose, saving]);

    const set = (key: string, value: FormValues[string]) => {
        setValues((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const { body, errors } = toRequestBody(table, values, isEdit);
        setErrors(errors);
        if (Object.keys(errors).length === 0) onSave(body);
    };

    const title = isEdit
        ? t("Edit {name}", { name: table.rowName(row) })
        : t("Add to {table}", { table: t(table.label) });

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="lookup-form-title"
                onSubmit={submit}
                noValidate
                className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-xl shadow-xl text-[#1F1F1F]"
            >
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#F0F0F0]">
                    <h2 id="lookup-form-title" className="text-[18px] font-semibold truncate">{title}</h2>
                    <button
                        type="button"
                        aria-label={t("Close")}
                        onClick={onClose}
                        disabled={saving}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-[#6B6B6B] hover:bg-[#F5F5F5] cursor-pointer"
                    >
                        <IconX size={18} />
                    </button>
                </div>

                <div className="flex flex-col gap-4 px-6 py-5 overflow-y-auto">
                    {table.fields.map((f) => {
                        const id = `lookup-${f.key}`;
                        const error = errors[f.key];
                        const locked = isEdit && !!f.lockedOnEdit;
                        const describedBy = [f.hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;

                        if (f.type === "boolean") {
                            return (
                                <div key={f.key} className="flex flex-col gap-1">
                                    <label className="flex items-center gap-2.5 min-h-10 text-[14px] cursor-pointer">
                                        <input
                                            id={id}
                                            type="checkbox"
                                            checked={values[f.key] === true}
                                            onChange={(e) => set(f.key, e.target.checked)}
                                            aria-describedby={describedBy}
                                            className="w-4 h-4 accent-[#2F6FDB]"
                                        />
                                        {t(f.label)}
                                    </label>
                                    {f.hint && <p id={`${id}-hint`} className="text-[12.5px] text-[#6B6B6B]">{t(f.hint)}</p>}
                                </div>
                            );
                        }

                        return (
                            <div key={f.key} className="flex flex-col gap-1.5">
                                <label htmlFor={id} className="text-[13px] font-medium text-[#4A4A4A]">
                                    {t(f.label)}
                                    {f.required && <span className="text-[#B23B3B]"> *</span>}
                                </label>

                                {f.type === "params" ? (
                                    <ParamsEditor
                                        id={id}
                                        params={values[f.key] as ParamTemplateItem[]}
                                        unitOptions={options.units ?? []}
                                        onChange={(params) => set(f.key, params)}
                                    />
                                ) : f.type === "select" ? (
                                    <select
                                        id={id}
                                        value={String(values[f.key])}
                                        disabled={locked}
                                        onChange={(e) => set(f.key, e.target.value)}
                                        aria-invalid={!!error}
                                        aria-describedby={describedBy}
                                        className={inputClass}
                                    >
                                        <option value="">{f.required ? t("Select …") : t("None")}</option>
                                        {(options[f.options ?? ""] ?? []).map((o) => (
                                            <option key={o.value} value={o.value}>{o.label}</option>
                                        ))}
                                        {/* ค่าเดิมที่ไม่อยู่ในรายการ (เช่นตัวเลือกยังโหลดไม่เสร็จ) */}
                                        {values[f.key] !== "" && !(options[f.options ?? ""] ?? []).some((o) => o.value === values[f.key]) && (
                                            <option value={String(values[f.key])}>{String(row?.[f.displayKey ?? f.key] ?? values[f.key])}</option>
                                        )}
                                    </select>
                                ) : (
                                    <input
                                        id={id}
                                        type={f.type === "number" ? "number" : "text"}
                                        inputMode={f.type === "number" ? "decimal" : undefined}
                                        step="any"
                                        min={f.min}
                                        max={f.max}
                                        maxLength={f.maxLength}
                                        placeholder={f.placeholder}
                                        value={String(values[f.key])}
                                        disabled={locked}
                                        onChange={(e) => set(f.key, e.target.value)}
                                        aria-invalid={!!error}
                                        aria-describedby={describedBy}
                                        className={`${inputClass} ${error ? "border-[#B23B3B]" : ""}`}
                                    />
                                )}

                                {f.hint && <p id={`${id}-hint`} className="text-[12.5px] text-[#6B6B6B]">{t(f.hint)}</p>}
                                {error && <p id={`${id}-error`} className="text-[12.5px] text-[#B23B3B]">{t(error.msg, error.vars)}</p>}
                            </div>
                        );
                    })}
                </div>

                <div className="flex justify-end gap-2 px-6 py-4 border-t border-[#F0F0F0]">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="h-10 px-4 rounded-lg border border-[#D4D4D4] bg-white text-[14px] cursor-pointer hover:bg-[#F5F5F5] disabled:opacity-40"
                    >
                        {t("Cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="h-10 px-4 rounded-lg bg-[#1F1F1F] text-white text-[14px] font-medium cursor-pointer hover:bg-[#333] disabled:opacity-40"
                    >
                        {saving ? t("Saving…") : isEdit ? t("Save changes") : t("Add")}
                    </button>
                </div>
            </form>
        </div>
    );
}

interface ParamsEditorProps {
    id: string;
    params: ParamTemplateItem[];
    unitOptions: SelectOption[];
    onChange: (params: ParamTemplateItem[]) => void;
}

/** รายการ parameter ของ process type: ชื่อ + หน่วยเริ่มต้น */
function ParamsEditor({ id, params, unitOptions, onChange }: ParamsEditorProps) {
    const { t } = useT();
    const update = (i: number, patch: Partial<ParamTemplateItem>) =>
        onChange(params.map((p, j) => (j === i ? { ...p, ...patch } : p)));

    return (
        <div id={id} className="flex flex-col gap-2">
            {params.length === 0 && <p className="text-[13px] text-[#6B6B6B]">{t("No parameters")}</p>}
            {params.map((p, i) => (
                <div key={i} className="flex gap-2">
                    <input
                        aria-label={t("Parameter {n} name", { n: i + 1 })}
                        placeholder="speed"
                        value={p.param}
                        maxLength={100}
                        onChange={(e) => update(i, { param: e.target.value })}
                        className={inputClass}
                    />
                    <select
                        aria-label={t("Parameter {n} unit", { n: i + 1 })}
                        value={p.unit}
                        onChange={(e) => update(i, { unit: e.target.value })}
                        className={`${inputClass} max-w-[150px]`}
                    >
                        <option value="">{t("No unit")}</option>
                        {unitOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        {p.unit && !unitOptions.some((o) => o.value === p.unit) && <option value={p.unit}>{p.unit}</option>}
                    </select>
                    <button
                        type="button"
                        aria-label={t("Remove parameter {n}", { n: i + 1 })}
                        onClick={() => onChange(params.filter((_, j) => j !== i))}
                        className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg border border-[#D4D4D4] text-[#B23B3B] hover:bg-[#FBEAEA] cursor-pointer"
                    >
                        <IconTrash size={16} />
                    </button>
                </div>
            ))}
            <button
                type="button"
                onClick={() => onChange([...params, { param: "", unit: "" }])}
                className="self-start h-9 px-3 flex items-center gap-1.5 rounded-lg border border-[#2F6FDB] text-[#2F6FDB] text-[13px] hover:bg-[#EEF4FD] cursor-pointer"
            >
                <IconPlus size={14} /> {t("Add parameter")}
            </button>
        </div>
    );
}
