# Project Rules & Guidelines - Solar People Tracker

## ⚠️ กฎสำคัญที่สุด (Strict Rules)

1. **ห้าม Commit หรือ Push ขึ้น Git เองโดยพลการ (Do not commit or push automatically)**
   - ห้ามรันคำสั่ง `git commit`, `git push` หรือเปลี่ยนแปลง branch บน remote repository เองโดยเด็ดขาด ยกเว้นเมื่อผู้ใช้สั่งการอย่างชัดเจนเท่านั้น

2. **ห้าม Deploy ขึ้นเซิร์ฟเวอร์ / Production เองโดยพลการ (Do not deploy automatically)**
   - ห้าม SSH เข้าเครื่องเซิร์ฟเวอร์เพื่อสั่ง `git pull`, `docker compose up --build`, หรือแก้ไขบริการบน Production เองโดยเด็ดขาด ต้องรอคำสั่งให้ Deploy จากผู้ใช้ก่อนเสมอ

3. **ห้ามแก้ไขโค้ดหรือข้อมูลโดยพลการ (Do not edit code or data without explicit request)**
   - ให้พัฒนาและทดสอบในเครื่อง Local (`dev`) ก่อนเสมอ และรายงานผลให้ผู้ใช้ตรวจสอบก่อนตัดสินใจ Commit หรือ Deploy
