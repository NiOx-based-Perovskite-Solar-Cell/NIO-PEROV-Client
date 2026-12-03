<!-- BEGIN:nextjs-agent-rules -->


## Overview
โปรเจกต์นี้คือหน้าเว็บ (Next.js Pages Router) ของ NIO-PEROV — ระบบรวบรวม จัดการ และแสดงผลข้อมูลงานวิจัย perovskite solar cell
มีหน้า public (visualize, methods, raw-data) และ dashboard หลัง login ด้วย Google สำหรับกรอก/แก้ข้อมูล paper → sample → layer stack, ผลวัด, stability และจัดการผู้ใช้
เรียก API จาก nio-perov-server (NestJS) ตรงจาก browser — รายละเอียดดู `CLAUDE.md`

## สิ่งที่ควรรู้
คุณควรดู example file ในแต่ละโฟลเดอร์ เพื่อให้โค้ดไปในทิศทางเดียวกัน และไม่เขียนโค้ดที่ overcook เกินไป เน้นให้อ่านง่าย เขียนต่อง่าย แต่ยังมีประสิทธิภาพ

## Folder Meaning
จะบอกว่าแต่ละโฟลเดอร์ตอนนี้มีไว้ทำไร
### comps
มีไว้เขียน components ต่างๆ โดยแยกหมวดให้เป็นหมวดๆตามฟีเจอร์

#### comps/noti
เป็น noti component สำหรับ alert

#### comps/layouts
เป็นเหมือน layout ที่ครอบทุกอย่างไว้ เป็นภาพใหญ่สุดของ layout ทั้งระบบ

### pages 
หลักๆมีไว้ทำเป็น page router เฉยๆ ดึง component จาก comps อีกที


<!-- END:nextjs-agent-rules -->
