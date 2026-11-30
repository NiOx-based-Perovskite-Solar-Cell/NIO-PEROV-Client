export interface usersFields {
    user_sys_id?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
    role_id?: number;
    role_name?: string;
    flag_valid?: boolean;
    created_at?: Date | string;
    updated_at?: Date | string;
}

// GET /users - filter + pagination
export interface UserSearchParams {
    keyword?: string;
    role_id?: number;
    flag_valid?: boolean;
    sort_by?: "created_at" | "email" | "first_name" | "last_name" | "role_id";
    sort_order?: "ASC" | "DESC";
    limit?: number;
    offset?: number;
}

// 1 แถวจาก GET /users
export interface AdminUser {
    user_sys_id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    role_id: number;
    role_name: string | null;
    flag_valid: boolean;
    created_at: string;
    total_count: string; // COUNT(*) OVER() - จำนวนทั้งหมดก่อนแบ่งหน้า
}

export interface Permission {
    read: boolean;
    create: boolean;
    update: boolean;
    delete: boolean;
}

// GET /roles
export interface RoleItem {
    role_id: number;
    role_name: string;
    access: Record<string, Permission>;
    flag_valid: boolean;
    user_count: number;
}
