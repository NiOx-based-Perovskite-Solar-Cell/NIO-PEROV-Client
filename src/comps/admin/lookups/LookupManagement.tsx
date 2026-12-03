import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { IconChevronLeft, IconChevronRight, IconInfoCircle, IconPencil, IconPlus, IconSearch, IconTrash } from "@tabler/icons-react";
import { SectionHeading } from "@/comps/layouts/SectionHeading";
import { useSidebarUser } from "@/comps/layouts/_mainLink";
import { useNotification } from "@/comps/noti/notiComp";
import { clearLookupsCache } from "@/comps/raw-data-config/stack/useLookups";
import { createLookup, deleteLookup, searchLookup, updateLookup } from "@/utils/api/lookup";
import { useT } from "@/i18n/LanguageContext";
import { LOOKUP_TABLES, LookupRow, LookupTable, OptionSource, cellText } from "./lookupTables";
import { LookupFormModal, SelectOption } from "./LookupFormModal";

const PAGE_SIZE = 20;

// ข้อความ error จาก server (NestJS ส่ง message มาเป็น string หรือ array)
const errorText = (res: { message?: unknown } | null | undefined) =>
    Array.isArray(res?.message) ? res.message.join(", ") : String(res?.message ?? "Server error");

// ตัวเลือกของ select โหลดจากตารางไหน
const OPTION_LOADERS: Record<OptionSource, { endpoint: string; sort: string; toOption: (r: LookupRow) => SelectOption }> = {
    units: { endpoint: "unit", sort: "unit_code", toOption: (r) => ({ value: String(r.unit_code), label: `${r.unit_code} · ${r.quantity}` }) },
    materials: { endpoint: "material", sort: "name", toOption: (r) => ({ value: String(r.material_id), label: r.formula && r.formula !== r.name ? `${r.name} (${r.formula})` : String(r.name) }) },
    vendors: { endpoint: "vendor", sort: "name", toOption: (r) => ({ value: String(r.vendor_id), label: String(r.name) }) },
};

// แก้ตารางนี้แล้ว ตัวเลือกชุดไหนต้องโหลดใหม่
const SOURCE_OF_TABLE: Record<string, OptionSource> = { unit: "units", material: "materials", vendor: "vendors" };

// ตารางนี้ใช้ตัวเลือกชุดไหนบ้าง
const sourcesOf = (table: LookupTable): OptionSource[] =>
    Array.from(new Set(table.fields.flatMap((f) => (f.type === "params" ? ["units" as const] : f.options ? [f.options] : []))));

/** Admin · เพิ่ม / แก้ / ลบข้อมูลตั้งต้น (unit, property, process type, material, vendor, material source) */
export function LookupManagement() {
    const router = useRouter();
    const { showNotification } = useNotification();
    const { t } = useT();
    const me = useSidebarUser();
    const canEdit = me?.canManageLookups ?? false;

    // แท็บที่เลือกเก็บใน URL (?table=vendor) แชร์ลิงก์ / รีเฟรชแล้วอยู่ที่เดิม
    const table = LOOKUP_TABLES.find((x) => x.id === router.query.table) ?? LOOKUP_TABLES[0];

    const [rows, setRows] = useState<LookupRow[]>([]);
    const [rowsTable, setRowsTable] = useState<string | null>(null); // rows เป็นของแท็บไหน (กันแถวของแท็บเก่าโผล่ตอนสลับ)
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [keyword, setKeyword] = useState(""); // search ที่หน่วงแล้ว
    const [page, setPage] = useState(0);
    const [reloadTick, setReloadTick] = useState(0);

    const [options, setOptions] = useState<Partial<Record<OptionSource, SelectOption[]>>>({});
    const [editing, setEditing] = useState<LookupRow | "new" | null>(null);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    // loading = ผลที่แสดงอยู่ยังไม่ใช่ของ filter ปัจจุบัน
    const queryKey = JSON.stringify({ table: table.id, keyword, page, reloadTick });
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const loading = loadedKey !== queryKey;

    const selectTable = (id: string) => {
        if (id === table.id) return;
        setSearch("");
        setKeyword("");
        setPage(0);
        router.replace({ pathname: router.pathname, query: { table: id } }, undefined, { shallow: true });
    };

    // พิมพ์ค้นหาแล้วรอ 300ms ค่อยยิง
    useEffect(() => {
        const timer = setTimeout(() => {
            const next = search.trim();
            if (next !== keyword) { setKeyword(next); setPage(0); }
        }, 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    useEffect(() => {
        if (!router.isReady) return;
        let cancelled = false; // ทิ้งผลของ request เก่าถ้า filter เปลี่ยนระหว่างรอ
        searchLookup(table.endpoint, {
            keyword: keyword || undefined,
            sort_by: table.defaultSort,
            sort_order: "ASC",
            limit: PAGE_SIZE,
            offset: page * PAGE_SIZE,
        })
            .then((res) => {
                if (cancelled) return;
                if (!res?.success) {
                    showNotification(t("Failed to load data"), errorText(res), "error");
                    setRows([]);
                    setTotal(0);
                    setRowsTable(table.id);
                    return;
                }
                const data: LookupRow[] = res.data;
                setRows(data);
                setTotal(data.length ? Number(data[0].total_count) : 0);
                setRowsTable(table.id);
            })
            .catch(() => {
                if (!cancelled) showNotification(t("Failed to load data"), t("Could not reach the server"), "error");
            })
            .finally(() => {
                if (!cancelled) setLoadedKey(queryKey);
            });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey, router.isReady]);

    // โหลดตัวเลือกของ select ที่ตารางนี้ใช้ (ครั้งเดียว จนกว่าจะมีการแก้ตารางต้นทาง)
    useEffect(() => {
        if (!canEdit) return;
        for (const source of sourcesOf(table).filter((s) => !options[s])) {
            const loader = OPTION_LOADERS[source];
            searchLookup(loader.endpoint, { sort_by: loader.sort, sort_order: "ASC", limit: 5000 })
                .then((res) => {
                    if (res?.success) setOptions((prev) => ({ ...prev, [source]: (res.data as LookupRow[]).map(loader.toOption) }));
                })
                .catch(() => { /* select ยังแสดงค่าเดิมได้ */ });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [table.id, canEdit]);

    // หลังเพิ่ม / แก้ / ลบ: โหลดตารางใหม่ + ล้าง cache ของฟอร์มกรอกข้อมูล + ตัวเลือกที่มาจากตารางนี้
    const afterChange = () => {
        clearLookupsCache();
        setReloadTick((n) => n + 1);
        const source = SOURCE_OF_TABLE[table.id];
        if (source) setOptions((prev) => ({ ...prev, [source]: undefined }));
    };

    const save = async (body: Record<string, unknown>) => {
        const row = editing === "new" ? null : editing;
        setSaving(true);
        try {
            const res = row
                ? await updateLookup(table.endpoint, String(row[table.idKey]), body)
                : await createLookup(table.endpoint, body);
            if (!res?.success) {
                showNotification(t("Save failed"), errorText(res), "error");
                return;
            }
            const name = table.rowName(res.data ?? row ?? {});
            showNotification(t("Saved"), row ? t("{name} has been updated", { name }) : t("{name} has been added", { name }), "success");
            setEditing(null);
            afterChange();
        } catch {
            showNotification(t("Save failed"), t("Could not reach the server"), "error");
        } finally {
            setSaving(false);
        }
    };

    const remove = async (row: LookupRow) => {
        const name = table.rowName(row);
        if (!window.confirm(t("Delete \"{name}\" from {table}? This cannot be undone.", { name, table: t(table.label) }))) return;
        const id = String(row[table.idKey]);
        setDeletingId(id);
        try {
            const res = await deleteLookup(table.endpoint, id);
            if (!res?.success) {
                // 409 = ยังถูกใช้อยู่ในข้อมูลของ paper / ตารางอื่น
                const inUse = res?.statusCode === 409;
                showNotification(
                    t("Delete failed"),
                    inUse ? t("\"{name}\" is still used by other data, so it cannot be deleted.", { name }) : errorText(res),
                    "error",
                );
                return;
            }
            showNotification(t("Deleted"), t("{name} has been deleted", { name }), "success");
            // ลบแถวสุดท้ายของหน้า -> ถอยไปหน้าก่อน
            if (rows.length === 1 && page > 0) setPage((p) => p - 1);
            afterChange();
        } catch {
            showNotification(t("Delete failed"), t("Could not reach the server"), "error");
        } finally {
            setDeletingId(null);
        }
    };

    // สิทธิ์ของคนที่เปิดหน้านี้ (จาก token)
    if (me && !me.canReadUsers) {
        return <div className="py-20 text-center text-[#6B6B6B]">{t("You do not have permission to manage reference data.")}</div>;
    }

    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const visibleRows = rowsTable === table.id ? rows : [];
    const th = "px-5 py-3 text-[12px] font-semibold whitespace-nowrap";
    const td = "px-5 py-3";

    return (
        <div className="flex flex-col gap-6 text-[#1F1F1F]">
            <div className="flex flex-col gap-1">
                <div className="text-[13px] text-[#6B6B6B]">{t("Admin")} / {t("Reference Data")}</div>
                <SectionHeading base={t("Reference ")} accent={t("Data")} />
            </div>

            <div className="flex gap-2.5 items-start bg-[#EEF4FD] rounded-[10px] px-4 py-3 text-[14px] leading-[22px] text-[#1F4F9E]">
                <IconInfoCircle size={18} className="shrink-0 mt-0.5" />
                <span>
                    {t("These lists are the choices in the data entry form. Add what is missing, or fix wrong entries.")}{" "}
                    {t("Rows that are already used by papers cannot be deleted.")}
                    {me && !canEdit && ` ${t("Your role can view this data but not change it.")}`}
                </span>
            </div>

            <div role="tablist" aria-label={t("Reference tables")} className="flex flex-wrap gap-1">
                {LOOKUP_TABLES.map((x) => {
                    const active = x.id === table.id;
                    return (
                        <button
                            key={x.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => selectTable(x.id)}
                            className={`min-h-10 px-3.5 rounded-lg text-[14px] cursor-pointer ${active ? "bg-[#1F1F1F] text-white" : "text-[#4A4A4A] hover:bg-[#F5F5F5]"}`}
                        >
                            {t(x.label)}
                        </button>
                    );
                })}
            </div>

            <section role="tabpanel" aria-label={t(table.label)} className="bg-white border border-[#ECECEC] rounded-xl flex flex-col">
                <div className="flex flex-wrap gap-3 items-center justify-between px-5 py-4 border-b border-[#F0F0F0]">
                    <p className="text-[14px] text-[#4A4A4A] max-w-xl">{t(table.description)}</p>

                    <div className="flex flex-wrap gap-2 items-center">
                        <label className="flex items-center gap-2 h-10 px-3 border border-[#949494] rounded-lg text-[#6B6B6B]">
                            <IconSearch size={14} />
                            <input
                                aria-label={t("Search {table}", { table: t(table.label) })}
                                placeholder={t(table.searchPlaceholder)}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="border-0 outline-none text-[14px] w-[220px] bg-transparent text-[#1F1F1F]"
                            />
                        </label>
                        {canEdit && (
                            <button
                                type="button"
                                onClick={() => setEditing("new")}
                                className="h-10 px-4 flex items-center gap-1.5 rounded-lg bg-[#1F1F1F] text-white text-[14px] font-medium cursor-pointer hover:bg-[#333]"
                            >
                                <IconPlus size={16} /> {t("Add")}
                            </button>
                        )}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse text-[14px]">
                        <thead>
                            <tr className="text-left text-[#6B6B6B]">
                                {table.fields.map((f) => <th key={f.key} className={th}>{t(f.label)}</th>)}
                                {canEdit && <th className={th}><span className="sr-only">{t("Actions")}</span></th>}
                            </tr>
                        </thead>
                        <tbody className={loading ? "opacity-50" : undefined}>
                            {visibleRows.map((row) => {
                                const id = String(row[table.idKey]);
                                const deleting = deletingId === id;
                                const name = table.rowName(row);
                                return (
                                    <tr key={id} className="border-t border-[#F0F0F0] hover:bg-[#FAFAFA]">
                                        {table.fields.map((f, i) => {
                                            const text = cellText(f, row);
                                            return (
                                                <td key={f.key} className={`${td} ${i === 0 ? "font-medium" : "text-[#4A4A4A]"} ${f.type === "params" ? "max-w-[360px]" : "whitespace-nowrap"}`}>
                                                    {f.type === "boolean" ? t(text) : text}
                                                </td>
                                            );
                                        })}
                                        {canEdit && (
                                            <td className={`${td} text-right whitespace-nowrap`}>
                                                <div className="inline-flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        aria-label={t("Edit {name}", { name })}
                                                        title={t("Edit")}
                                                        onClick={() => setEditing(row)}
                                                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D4D4D4] bg-white text-[#2F6FDB] hover:bg-[#EEF4FD] cursor-pointer"
                                                    >
                                                        <IconPencil size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={t("Delete {name}", { name })}
                                                        title={t("Delete")}
                                                        disabled={deleting}
                                                        onClick={() => remove(row)}
                                                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D4D4D4] bg-white text-[#B23B3B] hover:bg-[#FBEAEA] cursor-pointer disabled:opacity-40 disabled:cursor-default"
                                                    >
                                                        <IconTrash size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {!loading && visibleRows.length === 0 && (
                        <p className="py-10 text-center text-[14px] text-[#6B6B6B]">
                            {keyword ? t("Nothing matches \"{keyword}\"", { keyword }) : t("No data yet")}
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap gap-3 items-center justify-between px-5 py-3.5 border-t border-[#F0F0F0] text-[13px] text-[#6B6B6B]">
                    <span>{loading ? t("Loading…") : t("Showing {n} of {total} rows", { n: visibleRows.length, total })}</span>
                    <div className="flex items-center gap-1.5">
                        <span className="mr-2">{t("Page {page} / {count}", { page: page + 1, count: pageCount })}</span>
                        <button
                            type="button"
                            aria-label={t("Previous page")}
                            disabled={page === 0 || loading}
                            onClick={() => setPage((p) => p - 1)}
                            className="w-10 h-10 flex items-center justify-center border border-[#D4D4D4] rounded-lg bg-white cursor-pointer disabled:opacity-40 disabled:cursor-default"
                        >
                            <IconChevronLeft size={16} />
                        </button>
                        <button
                            type="button"
                            aria-label={t("Next page")}
                            disabled={page + 1 >= pageCount || loading}
                            onClick={() => setPage((p) => p + 1)}
                            className="w-10 h-10 flex items-center justify-center border border-[#D4D4D4] rounded-lg bg-white cursor-pointer disabled:opacity-40 disabled:cursor-default"
                        >
                            <IconChevronRight size={16} />
                        </button>
                    </div>
                </div>
            </section>

            {editing !== null && (
                <LookupFormModal
                    key={`${table.id}-${editing === "new" ? "new" : String(editing[table.idKey])}`}
                    table={table}
                    row={editing === "new" ? null : editing}
                    options={options as Record<string, SelectOption[]>}
                    saving={saving}
                    onSave={save}
                    onClose={() => setEditing(null)}
                />
            )}
        </div>
    );
}
