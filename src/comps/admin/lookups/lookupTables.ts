// ตาราง dictionary ที่ admin เพิ่ม / แก้ / ลบได้ - 1 รายการ = 1 แท็บในหน้า /dashboard/admin/lookups
// เพิ่มตารางใหม่: เพิ่ม object ในนี้ (ฟอร์ม + ตารางสร้างจาก fields ให้เอง) ต้องมี CRUD route ฝั่ง server แบบเดียวกับ unit

import { ParamTemplateItem } from "@/utils/interface/lookup.types";

export type LookupRow = Record<string, unknown>;

// ตัวเลือกของช่อง select โหลดจากตารางอื่น
export type OptionSource = "units" | "materials" | "vendors";

export interface LookupField {
    key: string;
    label: string;
    type: "text" | "number" | "boolean" | "select" | "params";
    required?: boolean;
    nullable?: boolean; // ล้างค่าได้ -> ตอนแก้ส่ง null
    maxLength?: number;
    min?: number;
    max?: number;
    options?: OptionSource; // type = select
    lockedOnEdit?: boolean; // primary key ที่ผู้ใช้ตั้งเอง (unit_code) แก้ทีหลังไม่ได้
    hint?: string;
    placeholder?: string;
    displayKey?: string; // คอลัมน์ในตารางแสดงค่าจาก key นี้แทน (เช่น material_name แทน material_id)
}

export interface LookupTable {
    id: string;
    label: string;
    endpoint: string; // route ของ server
    idKey: string; // primary key
    defaultSort: string;
    description: string;
    searchPlaceholder: string;
    rowName: (row: LookupRow) => string; // ใช้ในข้อความยืนยันการลบ
    fields: LookupField[];
}

export const LOOKUP_TABLES: LookupTable[] = [
    {
        id: "unit",
        label: "Units",
        endpoint: "unit",
        idKey: "unit_code",
        defaultSort: "unit_code",
        description: "Units of measure. Units with the same quantity can be converted: value in base unit = value × factor + offset.",
        searchPlaceholder: "Search unit or quantity …",
        rowName: (r) => String(r.unit_code),
        fields: [
            { key: "unit_code", label: "Unit", type: "text", required: true, maxLength: 30, lockedOnEdit: true, placeholder: "mA/cm²", hint: "Cannot be changed after it is created" },
            { key: "quantity", label: "Quantity", type: "text", required: true, maxLength: 100, placeholder: "current_density" },
            { key: "to_si_factor", label: "Factor", type: "number", placeholder: "1" },
            { key: "to_si_offset", label: "Offset", type: "number", placeholder: "0" },
        ],
    },
    {
        id: "property",
        label: "Properties",
        endpoint: "property",
        idKey: "property_id",
        defaultSort: "code",
        description: "Measured properties such as PCE, Voc, Jsc and FF, with their standard unit and the range of plausible values.",
        searchPlaceholder: "Search code …",
        rowName: (r) => String(r.code),
        fields: [
            { key: "code", label: "Code", type: "text", required: true, maxLength: 50, placeholder: "PCE" },
            { key: "unit", label: "Unit", type: "select", options: "units", nullable: true },
            { key: "valid_min", label: "Min value", type: "number", nullable: true },
            { key: "valid_max", label: "Max value", type: "number", nullable: true },
        ],
    },
    {
        id: "process-type",
        label: "Process types",
        endpoint: "process-type",
        idKey: "process_type_id",
        defaultSort: "category",
        description: "Fabrication process types and the parameters each one asks for in the entry form.",
        searchPlaceholder: "Search code or category …",
        rowName: (r) => String(r.code),
        fields: [
            { key: "code", label: "Code", type: "text", required: true, maxLength: 50, placeholder: "SPIN_COAT" },
            { key: "category", label: "Category", type: "text", nullable: true, maxLength: 100, placeholder: "deposition" },
            { key: "param_template", label: "Parameters", type: "params", hint: "Fields shown for this process in the entry form, with their default unit" },
        ],
    },
    {
        id: "material",
        label: "Materials",
        endpoint: "material",
        idKey: "material_id",
        defaultSort: "name",
        description: "Materials used in layers, ingredients and solvents.",
        searchPlaceholder: "Search name or formula …",
        rowName: (r) => String(r.name),
        fields: [
            { key: "name", label: "Name", type: "text", required: true, maxLength: 255, placeholder: "PEDOT:PSS" },
            { key: "category", label: "Category", type: "text", nullable: true, maxLength: 100, placeholder: "htl" },
            { key: "form", label: "Form", type: "text", nullable: true, maxLength: 100, placeholder: "powder" },
            { key: "formula", label: "Formula", type: "text", nullable: true, maxLength: 255 },
            { key: "is_perovskite", label: "Perovskite", type: "boolean", hint: "The A/B/X composition of a perovskite is set from the entry form" },
        ],
    },
    {
        id: "vendor",
        label: "Vendors",
        endpoint: "vendor",
        idKey: "vendor_id",
        defaultSort: "name",
        description: "Suppliers of materials.",
        searchPlaceholder: "Search name or country …",
        rowName: (r) => String(r.name),
        fields: [
            { key: "name", label: "Name", type: "text", required: true, maxLength: 255, placeholder: "Sigma-Aldrich" },
            { key: "country", label: "Country", type: "text", nullable: true, maxLength: 100 },
        ],
    },
    {
        id: "material-source",
        label: "Material sources",
        endpoint: "material-source",
        idKey: "source_id",
        defaultSort: "source_id",
        description: "Which vendor supplies a material, at what purity and grade.",
        searchPlaceholder: "Search material, vendor or grade …",
        rowName: (r) => [r.material_name, r.vendor_name].filter(Boolean).join(" · ") || `#${r.source_id}`,
        fields: [
            { key: "material_id", label: "Material", type: "select", options: "materials", required: true, displayKey: "material_name" },
            { key: "vendor_id", label: "Vendor", type: "select", options: "vendors", nullable: true, displayKey: "vendor_name" },
            { key: "purity_pct", label: "Purity (%)", type: "number", nullable: true, min: 0, max: 100 },
            { key: "grade", label: "Grade", type: "text", nullable: true, maxLength: 100, placeholder: "anhydrous" },
        ],
    },
];

// ---------- แปลงค่าระหว่างแถวจาก server <-> ค่าในฟอร์ม ----------

// ค่าในฟอร์ม: text/number/select เก็บเป็น string, boolean เป็น boolean, params เป็น array
export type FormValue = string | boolean | ParamTemplateItem[];
export type FormValues = Record<string, FormValue>;

// error ต่อช่อง: msg = key ของ t() (แปลตอนแสดง)
export type FieldErrors = Record<string, { msg: string; vars?: Record<string, number> }>;

export const paramsOf = (value: unknown): ParamTemplateItem[] => {
    const params = (value as { params?: unknown } | null)?.params;
    return Array.isArray(params) ? params.map((p) => ({ param: String(p?.param ?? ""), unit: String(p?.unit ?? "") })) : [];
};

export function toFormValues(table: LookupTable, row: LookupRow | null): FormValues {
    const values: FormValues = {};
    for (const f of table.fields) {
        const v = row?.[f.key];
        if (f.type === "boolean") values[f.key] = v === true;
        else if (f.type === "params") values[f.key] = paramsOf(v);
        else values[f.key] = v === null || v === undefined ? "" : String(v);
    }
    return values;
}

/**
 * ค่าในฟอร์ม -> body ที่ส่ง server, หรือ error (key = field)
 * ช่องว่าง: ตอนเพิ่ม = ไม่ส่ง (ใช้ค่า default ของ DB), ตอนแก้ = null ถ้าล้างได้ ไม่งั้นไม่ส่ง
 */
export function toRequestBody(
    table: LookupTable,
    values: FormValues,
    isEdit: boolean,
): { body: Record<string, unknown>; errors: FieldErrors } {
    const body: Record<string, unknown> = {};
    const errors: FieldErrors = {};

    for (const f of table.fields) {
        if (isEdit && f.lockedOnEdit) continue;
        const raw = values[f.key];

        if (f.type === "boolean") {
            body[f.key] = raw === true;
            continue;
        }

        if (f.type === "params") {
            const rows = (raw as ParamTemplateItem[]).map((p) => ({ param: p.param.trim(), unit: p.unit }));
            if (rows.some((p) => !p.param)) errors[f.key] = { msg: "Every parameter needs a name" };
            else if (new Set(rows.map((p) => p.param)).size !== rows.length) errors[f.key] = { msg: "Parameter names must be unique" };
            body[f.key] = { params: rows };
            continue;
        }

        const text = String(raw ?? "").trim();
        if (!text) {
            if (f.required) errors[f.key] = { msg: "Required" };
            else if (isEdit && f.nullable) body[f.key] = null;
            continue;
        }

        if (f.type === "number" || (f.type === "select" && f.options !== "units")) {
            const n = Number(text);
            if (!Number.isFinite(n)) errors[f.key] = { msg: "Must be a number" };
            else if (f.min !== undefined && n < f.min) errors[f.key] = { msg: "Must be at least {n}", vars: { n: f.min } };
            else if (f.max !== undefined && n > f.max) errors[f.key] = { msg: "Must be at most {n}", vars: { n: f.max } };
            else body[f.key] = n;
        } else {
            body[f.key] = text;
        }
    }

    // property: ช่วงค่าต้องไม่กลับด้าน
    const min = body.valid_min, max = body.valid_max;
    if (typeof min === "number" && typeof max === "number" && min > max) {
        errors.valid_max = { msg: "Must be greater than or equal to min value" };
    }

    return { body, errors };
}

/** ข้อความในเซลล์ของตาราง */
export function cellText(field: LookupField, row: LookupRow): string {
    const v = row[field.displayKey ?? field.key];
    if (field.type === "boolean") return v === true ? "Yes" : "No";
    if (field.type === "params") {
        const params = paramsOf(v);
        return params.length ? params.map((p) => (p.unit ? `${p.param} (${p.unit})` : p.param)).join(", ") : "-";
    }
    return v === null || v === undefined || v === "" ? "-" : String(v);
}
