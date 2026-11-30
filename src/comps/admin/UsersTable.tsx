import React from "react";
import { AdminUser, RoleItem } from "@/utils/interface/users.types";
import { Lang, dateLocale, useT } from "@/i18n/LanguageContext";

interface UsersTableProps {
    users: AdminUser[];
    roles: RoleItem[];
    loading: boolean;
    meId: string | null; // แถวของตัวเอง แก้ role / ระงับไม่ได้
    canEdit: boolean; // มีสิทธิ์ access.users.update
    savingId: string | null;
    onChangeRole: (user: AdminUser, roleId: number) => void;
    onToggleActive: (user: AdminUser) => void;
}

const fullName = (u: AdminUser) => [u.first_name, u.last_name].filter(Boolean).join(" ") || "-";

const joinedText = (iso: string, lang: Lang) =>
    new Date(iso).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "short", year: "numeric" });

export function UsersTable({ users, roles, loading, meId, canEdit, savingId, onChangeRole, onToggleActive }: UsersTableProps) {
    const { t, lang } = useT();
    const th = "px-5 py-3 text-[12px] font-semibold";
    const td = "px-5 py-3.5";

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-[14px]">
                <thead>
                    <tr className="text-left text-[#6B6B6B]">
                        <th className={th}>{t("User")}</th>
                        <th className={th}>{t("Role")}</th>
                        <th className={th}>{t("Status")}</th>
                        <th className={th}>{t("Joined")}</th>
                        <th className={th}><span className="sr-only">{t("Actions")}</span></th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((user) => {
                        const isMe = meId !== null && user.user_sys_id === meId;
                        const saving = savingId === user.user_sys_id;
                        const locked = !canEdit || isMe || saving;
                        const name = fullName(user);

                        return (
                            <tr key={user.user_sys_id} className="border-t border-[#F0F0F0]">
                                <td className={td}>
                                    <div className="flex items-center gap-3">
                                        <div
                                            className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-[14px] font-semibold text-white bg-[#3F6B6B]"
                                            style={{ fontFamily: "Lora, serif" }}
                                        >
                                            {(name !== "-" ? name : user.email).charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-medium truncate">
                                                {name}
                                                {isMe && (
                                                    <span className="ml-2 px-2 py-px rounded-full bg-[#EEF4FD] text-[#1F55B0] text-[12px] font-semibold">{t("You")}</span>
                                                )}
                                            </div>
                                            <div className="text-[13px] text-[#6B6B6B] truncate">{user.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className={td}>
                                    <select
                                        aria-label={t("Role of {email}", { email: user.email })}
                                        value={user.role_id}
                                        disabled={locked}
                                        onChange={(e) => onChangeRole(user, Number(e.target.value))}
                                        className="h-10 px-2.5 border border-[#949494] rounded-lg text-[14px] bg-white disabled:bg-[#F5F5F5] disabled:text-[#6B6B6B] disabled:border-[#D4D4D4]"
                                    >
                                        {roles.map((r) => (
                                            <option key={r.role_id} value={r.role_id} disabled={!r.flag_valid}>
                                                {r.role_name}{r.flag_valid ? "" : ` (${t("disabled")})`}
                                            </option>
                                        ))}
                                        {/* role ที่ไม่อยู่ในรายการ (เช่นโหลด role ยังไม่เสร็จ) */}
                                        {!roles.some((r) => r.role_id === user.role_id) && (
                                            <option value={user.role_id}>{user.role_name ?? `role ${user.role_id}`}</option>
                                        )}
                                    </select>
                                </td>
                                <td className={td}>
                                    {user.flag_valid ? (
                                        <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#E8F5EC] text-[#1E6B3A]">{t("Active")}</span>
                                    ) : (
                                        <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#FBEAEA] text-[#B23B3B]">{t("Suspended")}</span>
                                    )}
                                </td>
                                <td className={`${td} text-[#4A4A4A]`}>{joinedText(user.created_at, lang)}</td>
                                <td className={`${td} text-right`}>
                                    {canEdit && !isMe && (
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() => onToggleActive(user)}
                                            className={`h-9 px-3 rounded-lg border bg-white text-[13px] cursor-pointer disabled:opacity-40 disabled:cursor-default ${user.flag_valid ? "border-[#D4D4D4] text-[#B23B3B] hover:bg-[#FBEAEA]" : "border-[#2F6FDB] text-[#2F6FDB] hover:bg-[#EEF4FD]"}`}
                                        >
                                            {saving ? t("Saving…") : user.flag_valid ? t("Suspend") : t("Reactivate")}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {!loading && users.length === 0 && (
                <p className="py-10 text-center text-[14px] text-[#6B6B6B]">{t("No users found")}</p>
            )}
        </div>
    );
}
