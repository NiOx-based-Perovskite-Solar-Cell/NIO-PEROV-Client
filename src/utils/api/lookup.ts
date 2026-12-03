import { fetchDataApi } from "@/utils/callAPI"
import { DraftIon } from "@/utils/interface/entryDraft.types"
import { LookupSearchParams } from "@/utils/interface/lookup.types"


// ตาราง dictionary มีไม่กี่ร้อยแถว -> ดึงมาทั้งหมดทีเดียว
const ALL = { limit: 1000 };


// GET /unit - หน่วยทั้งหมด
export const getUnits = async () => {
    const data = await fetchDataApi(`GET`, "unit", { ...ALL, sort_by: "unit_code" });
    return data;
};


// GET /material - วัสดุทั้งหมด
export const getMaterials = async () => {
    const data = await fetchDataApi(`GET`, "material", { ...ALL, sort_by: "name" });
    return data;
};


// GET /process-type - ประเภท process พร้อม param_template
export const getProcessTypes = async () => {
    const data = await fetchDataApi(`GET`, "process-type", { ...ALL, sort_by: "category" });
    return data;
};


// GET /vendor - ผู้จำหน่ายทั้งหมด (admin เป็นคนเพิ่ม)
export const getVendors = async () => {
    const data = await fetchDataApi(`GET`, "vendor", { ...ALL, sort_by: "name" });
    return data;
};


// GET /property - property ที่วัดได้ (PCE, Voc, ...) พร้อมหน่วยและช่วงค่าที่เป็นไปได้
export const getProperties = async () => {
    const data = await fetchDataApi(`GET`, "property", { ...ALL, sort_by: "property_id" });
    return data;
};


// GET /perovskite-composition/material/:id - สัดส่วน ion ของ perovskite (A, B, X)
export const getComposition = async (materialId: number) => {
    const data = await fetchDataApi(`GET`, `perovskite-composition/material/${materialId}`, {});
    return data;
};


// POST /perovskite-composition/resolve - แยกสูตรเป็น A/B/X และหาวัสดุที่มี composition เดียวกันอยู่แล้ว
export const resolveComposition = async (body: { formula?: string; composition?: DraftIon[] }) => {
    const data = await fetchDataApi(`POST`, "perovskite-composition/resolve", body);
    return data;
};


// ---------- Admin: CRUD ตาราง dictionary (unit, property, process-type, material, vendor, material-source) ----------
// endpoint = ชื่อ route ของ server เช่น "unit", "vendor"; id = primary key ของแถว

// GET /<endpoint> - ค้นหา / แบ่งหน้า
export const searchLookup = async (endpoint: string, params: LookupSearchParams) => {
    const data = await fetchDataApi(`GET`, endpoint, { ...params });
    return data;
};

// POST /<endpoint> - เพิ่มแถวใหม่
export const createLookup = async (endpoint: string, body: Record<string, unknown>) => {
    const data = await fetchDataApi(`POST`, endpoint, body);
    return data;
};

// PUT /<endpoint>/:id - แก้แถว (ส่งเฉพาะ field ที่จะแก้, null = ล้างค่า)
export const updateLookup = async (endpoint: string, id: string | number, body: Record<string, unknown>) => {
    const data = await fetchDataApi(`PUT`, `${endpoint}/${encodeURIComponent(String(id))}`, body);
    return data;
};

// DELETE /<endpoint>/:id - ลบแถว (409 = ยังถูกใช้อยู่ในข้อมูลอื่น)
export const deleteLookup = async (endpoint: string, id: string | number) => {
    const data = await fetchDataApi(`DELETE`, `${endpoint}/${encodeURIComponent(String(id))}`, {});
    return data;
};
