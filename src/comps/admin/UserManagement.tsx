import React, { useCallback, useEffect, useState } from "react";
import { IconChevronLeft, IconChevronRight, IconInfoCircle, IconSearch } from "@tabler/icons-react";
import { SectionHeading } from "@/comps/layouts/SectionHeading";
import { useSidebarUser } from "@/comps/layouts/_mainLink";
import { useNotification } from "@/comps/noti/notiComp";
import { getRoles, getUsers, updateUser } from "@/utils/api/users";
import { AdminUser, RoleItem } from "@/utils/interface/users.types";
import { UsersTable } from "./UsersTable";
import { useT } from "@/i18n/LanguageContext";

const PAGE_SIZE = 10;

// ข้อความ error จาก server (NestJS ส่ง message มาเป็น string หรือ array)
const errorText = (res: { message?: unknown } | null | undefined) =>
    Array.isArray(res?.message) ? res.message.join(", ") : String(res?.message ?? "Server error");

/** Admin · ให้ยศ (role) และระงับ / เปิดใช้บัญชีผู้ใช้ */
export function UserManagement() {
    const { showNotification } = useNotification();
    const { t } = useT();
    const me = useSidebarUser();

    const [roles, setRoles] = useState<RoleItem[]>([]);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [total, setTotal] = useState(0);
    const [savingId, setSavingId] = useState<string | null>(null);

    const [roleFilter, setRoleFilter] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [keyword, setKeyword] = useState(""); // search ที่หน่วงแล้ว
    const [page, setPage] = useState(0);

    // loading = ผลที่แสดงอยู่ยังไม่ใช่ของ filter ปัจจุบัน
    const queryKey = JSON.stringify({ keyword, roleFilter, page });
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const loading = loadedKey !== queryKey;

    // พิมพ์ค้นหาแล้วรอ 300ms ค่อยยิง
    useEffect(() => {
        const t = setTimeout(() => { setKeyword(search.trim()); setPage(0); }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const loadRoles = useCallback(() => {
        getRoles()
            .then((res) => {
                if (res?.success) setRoles(res.data);
                else showNotification(t("Failed to load roles"), errorText(res), "error");
            })
            .catch(() => showNotification(t("Failed to load roles"), t("Could not reach the server"), "error"));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => { loadRoles(); }, [loadRoles]);

    useEffect(() => {
        let cancelled = false; // ทิ้งผลของ request เก่าถ้า filter เปลี่ยนระหว่างรอ
        getUsers({
            keyword: keyword || undefined,
            role_id: roleFilter ?? undefined,
            sort_by: "created_at",
            sort_order: "DESC",
            limit: PAGE_SIZE,
            offset: page * PAGE_SIZE,
        })
            .then((res) => {
                if (cancelled) return;
                if (!res?.success) {
                    showNotification(t("Failed to load users"), errorText(res), "error");
                    return;
                }
                const rows: AdminUser[] = res.data;
                setUsers(rows);
                setTotal(rows.length ? Number(rows[0].total_count) : 0);
            })
            .catch(() => {
                if (!cancelled) showNotification(t("Failed to load users"), t("Could not reach the server"), "error");
            })
            .finally(() => {
                if (!cancelled) setLoadedKey(queryKey);
            });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey]);

    // แก้ 1 user แล้วอัปเดตแถวนั้น + จำนวนต่อ role
    const save = async (user: AdminUser, patch: { role_id?: number; flag_valid?: boolean }, successText: string) => {
        setSavingId(user.user_sys_id);
        try {
            const res = await updateUser({ user_sys_id: user.user_sys_id, ...patch });
            if (!res?.success) {
                showNotification(t("Update failed"), errorText(res), "error");
                return;
            }
            const roleName = roles.find((r) => r.role_id === res.data.role_id)?.role_name ?? user.role_name;
            setUsers((prev) => prev.map((u) => (u.user_sys_id === user.user_sys_id
                ? { ...u, role_id: res.data.role_id, flag_valid: res.data.flag_valid, role_name: roleName }
                : u)));
            showNotification(t("Saved"), successText, "success");
            if (patch.role_id !== undefined) loadRoles();
        } catch {
            showNotification(t("Update failed"), t("Could not reach the server"), "error");
        } finally {
            setSavingId(null);
        }
    };

    const changeRole = (user: AdminUser, roleId: number) => {
        const from = user.role_name ?? "-";
        const to = roles.find((r) => r.role_id === roleId)?.role_name ?? "-";
        if (!window.confirm(t("Change the role of {email} from \"{from}\" to \"{to}\"?", { email: user.email, from, to }))) return;
        save(user, { role_id: roleId }, t("{email} is now \"{to}\". It takes effect the next time they sign in.", { email: user.email, to }));
    };

    const toggleActive = (user: AdminUser) => {
        const suspend = user.flag_valid;
        const question = suspend
            ? t("Suspend {email}? They will not be able to sign in.", { email: user.email })
            : t("Reactivate {email}?", { email: user.email });
        if (!window.confirm(question)) return;
        save(user, { flag_valid: !suspend }, suspend ? t("{email} has been suspended", { email: user.email }) : t("{email} has been reactivated", { email: user.email }));
    };

    // สิทธิ์ของคนที่เปิดหน้านี้ (จาก token) - server ตรวจซ้ำทุกครั้งอยู่แล้ว
    if (me && !me.canReadUsers) {
        return <div className="py-20 text-center text-[#6B6B6B]">{t("You do not have permission to manage users.")}</div>;
    }

    const allCount = roles.reduce((sum, r) => sum + r.user_count, 0);
    const tabs = [
        { value: null, label: t("All"), count: allCount },
        ...roles.map((r) => ({ value: r.role_id, label: r.role_name, count: r.user_count })),
    ];
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="flex flex-col gap-6 text-[#1F1F1F]">
            <div className="flex flex-col gap-1">
                <div className="text-[13px] text-[#6B6B6B]">{t("Admin")} / {t("Users & Roles")}</div>
                <SectionHeading base={t("Users & ")} accent={t("Roles")} />
            </div>

            <div className="flex gap-2.5 items-start bg-[#EEF4FD] rounded-[10px] px-4 py-3 text-[14px] leading-[22px] text-[#1F4F9E]">
                <IconInfoCircle size={18} className="shrink-0 mt-0.5" />
                <span>
                    {t("A role change takes effect the next time that user signs in.")}{" "}
                    {t("You cannot change your own role or suspend your own account.")}
                    {me && !me.canUpdateUsers && ` ${t("Your role can view users but not change them.")}`}
                </span>
            </div>

            <section className="bg-white border border-[#ECECEC] rounded-xl flex flex-col">
                <div className="flex flex-wrap gap-3 items-center justify-between px-5 py-4 border-b border-[#F0F0F0]">
                    <div role="tablist" aria-label={t("Filter by role")} className="flex flex-wrap gap-1">
                        {tabs.map((tab) => {
                            const active = roleFilter === tab.value;
                            return (
                                <button
                                    key={tab.label}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => { setRoleFilter(tab.value); setPage(0); }}
                                    className={`min-h-10 px-3.5 rounded-lg text-[14px] cursor-pointer ${active ? "bg-[#1F1F1F] text-white" : "text-[#4A4A4A] hover:bg-[#F5F5F5]"}`}
                                >
                                    {tab.label} {tab.count}
                                </button>
                            );
                        })}
                    </div>

                    <label className="flex items-center gap-2 h-10 px-3 border border-[#949494] rounded-lg text-[#6B6B6B]">
                        <IconSearch size={14} />
                        <input
                            aria-label={t("Search name or email")}
                            placeholder={t("Search name, email …")}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="border-0 outline-none text-[14px] w-[200px] bg-transparent text-[#1F1F1F]"
                        />
                    </label>
                </div>

                <UsersTable
                    users={users}
                    roles={roles}
                    loading={loading}
                    meId={me?.userId ?? null}
                    canEdit={me?.canUpdateUsers ?? false}
                    savingId={savingId}
                    onChangeRole={changeRole}
                    onToggleActive={toggleActive}
                />

                <div className="flex flex-wrap gap-3 items-center justify-between px-5 py-3.5 border-t border-[#F0F0F0] text-[13px] text-[#6B6B6B]">
                    <span>{loading ? t("Loading…") : t("Showing {n} of {total} users", { n: users.length, total })}</span>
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
        </div>
    );
}
