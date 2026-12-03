@AGENTS.md

# nio-perov-client — CLAUDE.md

> ภาพรวมระบบ / schema DB ดู `../CLAUDE.md`, API ดู `../nio-perov-server/CLAUDE.md`

## Stack / คำสั่ง
- Next.js 16 **Pages Router** (ไม่ใช่ App Router), React 19, TypeScript, Tailwind CSS v4 (`@import "tailwindcss"` ใน `styles/globals.css`), icon: `@tabler/icons-react`
- ไม่มี UI library อื่น (Mantine ถูก comment ทิ้งแล้ว) — เขียน Tailwind เอง
- path alias `@/*` → `src/*`

```bash
npm run dev     # next dev -p 4100
npm run build   # output: standalone (ใช้ใน Dockerfile)
npm run lint
```
Env (`.env.local`): `NEXT_PUBLIC_BASE_URL` (เช่น `http://localhost:4200`), `NEXT_PUBLIC_BASE_PATH` (`/v1`), `NEXT_PUBLIC_GOOGLE_ANALYTICS` — ฝังตอน build
`next.config.ts` redirect `/admin/*` → `/dashboard/*`

## โครงสร้าง `src/`

```
pages/                    router บางๆ: ครอบ Layout แล้วดึง component จาก comps/
  index, methods, raw-data, visualize, feature-data   หน้า public (PublicLayout)
  login, register, auth/callback                      login ด้วย Google (รับ #token=)
  dashboard/                                          หลัง login (DashboardLayout)
    index, visualize, methods, ai-mode
    admin/users          จัดการผู้ใช้ / role
    admin/lookups        CRUD ข้อมูลตั้งต้น (unit, property, process type, material, vendor, material source) ?table=<id>
    raw-data/index                 รายการ paper (RawDataConfigList)
    raw-data/new/{index,stack,results,review}         ฟอร์มเพิ่ม paper ใหม่ 4 ขั้น
    raw-data/[paperId]/{index,stack,results,review}   ฟอร์มแก้ paper เดิม 4 ขั้น
  example/, api/hello.ts   ตัวอย่างจาก template
comps/
  layouts/        AppLayout, PublicLayout, DashboardLayout, AuthLayout, AppSidebar, LanguageToggle, SectionHeading, NioPerovLogo
  noti/           NotificationProvider + useNotification()
  admin/          UserManagement, UsersTable
  admin/lookups/  LookupManagement + LookupFormModal; ตารางกำหนดใน lookupTables.ts (เพิ่มตารางใหม่ = เพิ่ม config)
  raw-data/       ตารางดูข้อมูลดิบจาก MinIO (DataTable, PaperSidebar, SheetTabs, SampleTabs)
  raw-data-config/   ฟอร์มกรอกข้อมูล paper (ดูหัวข้อด้านล่าง)
  public/useMediaQuery.tsx
  example/        ตัวอย่างโค้ด
i18n/             LanguageContext (TH/EN) + th.ts
utils/
  callAPI.ts      fetchDataApi() — ตัวเดียวที่ใช้เรียก server
  authToken.ts    setToken/getToken/decodeToken/removeToken (localStorage key "nio_perov_token")
  api/*.ts        wrapper ต่อ resource: paper, lookup, rawData, users (example.ts = ต้นแบบ)
  interface/*.types.ts   type ของ request/response ต่อ resource
  entryDraft.ts   จัดการ draft ฟอร์มใน localStorage
  doi.ts          normalize DOI
```

## Pattern ที่ต้องทำตาม

**เรียก API**: เพิ่ม function ใน `utils/api/<resource>.ts` แล้วให้ component เรียก function นั้น — ห้าม `fetch` ตรงใน component
```ts
// GET /paper - ค้นหา paper
export const searchPapers = async (params: SearchPaperParams) => {
    const data = await fetchDataApi(`GET`, "paper", { ...params });
    return data;
};
```
- `fetchDataApi(method, endpoint, body)` → URL = `${BASE_URL}${BASE_PATH}/${endpoint}`; GET แปลง body เป็น query string (ตัดค่าว่าง/null); แนบ `Bearer` token อัตโนมัติ; รองรับ `FormData`
- response เป็นรูป `{ success, data, message? }` จาก server — เช็ค `res.success` แล้วแจ้ง error ด้วย `showNotification(title, message, "error")`
- type ใส่ใน `utils/interface/<resource>.types.ts`

**Page**: บางที่สุด — Layout + component จาก `comps/`
component ที่อ่าน localStorage (ฟอร์ม draft) ต้องโหลดแบบ `dynamic(() => import(...), { ssr: false })`

**i18n**: ทุกข้อความที่ผู้ใช้เห็นใช้ `const { t } = useT();` แล้ว `t("English text")`
- key = ข้อความอังกฤษตรงตัวอักษร; คำแปลไทยเพิ่มใน `i18n/th.ts` (ไม่มี = แสดงอังกฤษ)
- ตัวแปร: `t("Showing {n} of {total} papers", { n, total })`; นอก component ใช้ฟังก์ชันที่รับ `lang` (ดู `LanguageContext.tsx`)
- ศัพท์เทคนิค (DOI, PCE, layer, sample, paper) คงเป็นอังกฤษ
- ภาษาเก็บใน localStorage `nio-perov:lang`; SSR เป็นอังกฤษเสมอ

**Style**: dashboard เป็นธีมสว่าง (พื้นขาว, การ์ด `border-[#ECECEC] rounded-xl`, ปุ่มหลัก `bg-[#1F1F1F]`, sidebar ใช้ `NIO_PEROV_COLORS` ใน `comps/layouts/NioPerovLogo.tsx`) — ดู `comps/admin/UserManagement.tsx` เป็นต้นแบบ; `globals.css` มี CSS vars ธีมมืด (`--background #0a0e14` ...) ที่ใช้กับหน้าเก่าบางหน้า; font Noto Sans Thai

## ฟอร์มกรอกข้อมูล paper (`comps/raw-data-config/`)
ขั้นตอน: **Paper (index) → Stack → Results → Review → submit**
- `PaperEntryForm` — DOI (ดึง metadata จาก Crossref ได้), title, journal, year, architecture (nip/pin), samples
- `stack/` — `DeviceStackForm`, layer list/detail, ingredients, solvent, process steps, perovskite composition; `useLookups.ts` โหลด unit/material/process-type/property; helper ใน `stack.ts`
- `results/` — `JvTable` (Voc/Jsc/FF/PCE + เช็ค PCE consistency), `StabilityTests`, `OtherProperties`
- `review/` — `review.ts` แปลง draft → body (`SavePaperEntryBody`) ตัด layer ว่าง + renumber, แล้ว `createPaperEntry` (`POST /paper-detail`) / `updatePaperEntry` (`PUT /paper-detail/:id`)
- stepper (`EntrySteps`) กดข้ามไปขั้นไหนก็ได้ · ไม่มีปุ่ม save: draft บันทึกอัตโนมัติทุกครั้งที่แก้ (`EntryHeader` แสดง "Auto-saved in this browser")
- ตอนเปิด paper เดิม `fetchDraftFromServer` เติมช่อง layer ว่างตาม template (`fillTemplateGaps`) เช่น HTL treatment
- ingredient มี vendor (เลือกจาก `lookups.vendors`) / purity / grade · คำอธิบาย param ที่กำกวมอยู่ใน `PARAM_HINTS` (`stack/stack.ts`) เช่น `ANTISOLVENT.drip_time` = วินาทีนับจากเริ่ม spin
- `MaterialInput` จับคู่ชื่อเต็มตอนพิมพ์ และจับคู่ชื่อย่อในวงเล็บ / สูตร ตอน blur ("CB", "H2O") · วัสดุที่ไม่มีใน dictionary ส่งไม่ได้ ต้องให้ admin เพิ่ม
- Draft เก็บใน localStorage key `nio-perov:entry-draft:<new|paperId>` ไม่มีวันหมดอายุ จนกว่าจะกดล้างหรือ submit สำเร็จ; type ทั้งหมดใน `utils/interface/entryDraft.types.ts`
- แก้ shape ของ draft/body → ต้องแก้ให้ตรงกับ DTO ใน `nio-perov-server/src/modules/aggregate/paper-detail/dto/paper-detail.dto.ts`
- id ที่เป็น BIGINT (paper_id, sample_id, ...) เป็น **string** เสมอ

## Auth ฝั่ง client (สถานะปัจจุบัน)
- login: `/login` → `{BASE_URL}/auth/google` → server redirect กลับ `/auth/callback#token=...` → `setToken()`
- `DashboardLayout` redirect ไป `/visualize` ถ้าไม่มี token (เช็คฝั่ง client เท่านั้น)
- `_app.tsx` มี logic auth เก่าที่ใช้ `"dummy_token"` → ทุกหน้า render เสมอ (ยังไม่ได้ใช้จริง)
- token decode ด้วย `jsonwebtoken.decode` (ไม่ verify) — สิทธิ์จริงตัดสินที่ server
- `useSidebarUser()` (`comps/layouts/_mainLink.tsx`) ให้ flag สิทธิ์จาก token: `canReadUsers` (เห็นหมวด Admin), `canUpdateUsers`, `canManageLookups` (= `access.users.update` เพราะยังไม่มี resource แยก)
- ⚠️ endpoint CRUD ของ lookup ฝั่ง server ยังไม่บังคับ login — ซ่อนปุ่มแค่ใน UI
- หลังแก้ข้อมูลตั้งต้นต้องเรียก `clearLookupsCache()` (`raw-data-config/stack/useLookups.ts`) ให้ฟอร์มกรอกข้อมูลโหลดตัวเลือกใหม่

## ของเก่า / ระวัง
- `comps/example`, `pages/example`, `utils/api/example.ts` (institution), `utils/localsave_*.json` = ตัวอย่างจาก template ไม่ใช่ฟีเจอร์จริง — ใช้ดูสไตล์โค้ดได้
- `AppSidebar` มีลิงก์ `/graph` ที่ยังไม่มีหน้า
