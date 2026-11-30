import { fetchDataApi } from "@/utils/callAPI"
import { UserSearchParams, usersFields } from "@/utils/interface/users.types"


// Login / register ใช้ Google OAuth: redirect ไปที่ getGoogleLoginUrl() (comps/layouts/AuthLayout)
// endpoint ในไฟล์นี้ต้องมี token และสิทธิ์ access.users (read / update / delete)


// GET /users/:id - ดึงข้อมูลตาม ID
export const getUserSysById = async (id: string) => {
    const data = await fetchDataApi(`GET`, `users/${id}`, {});
    return data;
};


// GET /users - ค้นหา / แบ่งหน้า (ไม่ใส่ filter = ทั้งหมด)
export const getUsers = async (params: UserSearchParams = {}) => {
    const data = await fetchDataApi(`GET`, "users", { ...params });
    return data;
};

// PUT /users/:id - อัปเดตผู้ใช้ (ส่งเฉพาะ field ที่จะแก้)
export const updateUser = async (input: usersFields) => {
    const {
        user_sys_id,
        email,
        first_name,
        last_name,
        role_id,
        flag_valid,
    } = input;

    const data = await fetchDataApi(`PUT`, `users/${user_sys_id}`, {
        email,
        first_name,
        last_name,
        role_id,
        flag_valid,
    });

    return data;
};

// DELETE /users/:id - ลบผู้ใช้
export const deleteUser = async (id: string) => {
    const data = await fetchDataApi(`DELETE`, `users/${id}`, {});
    return data;
};

// GET /roles - role ทั้งหมด + สิทธิ์ + จำนวนผู้ใช้ในแต่ละ role
export const getRoles = async () => {
    const data = await fetchDataApi(`GET`, "roles", {});
    return data;
};
