import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const db=new PrismaClient();
try {
 await db.event.upsert({where:{slug:'flyvision-2026'},update:{},create:{slug:'flyvision-2026',year:2026,city:'Ульяновск',country:'Россия',venue:'Компас',status:'PAST',titleI18n:{ru:'Первый концерт'},accent:'#38245f'}});
 await db.event.upsert({where:{slug:'china-2027'},update:{},create:{slug:'china-2027',year:2027,city:'Пекин',country:'Китай',localName:'北京',venue:'Россия, город Ульяновск, ЦДТ №2',status:'UPCOMING',titleI18n:{ru:'Flyvision в Пекине',en:'Flyvision in Beijing'},accent:'#B52B27'}});
 for(let number=1;number<=50;number++)await db.backstageSlot.upsert({where:{number},create:{number},update:{}});
 if(await db.adminUser.count()===0){const password=randomBytes(24).toString('base64url');await db.adminUser.create({data:{email:'admin@flyvision.local',passwordHash:await argon2.hash(password),role:'ADMIN'}});writeFileSync('.local-admin-password',password+'\n',{mode:0o600});console.log('Администратор создан. Пароль сохранён в .local-admin-password.');}
}finally{await db.$disconnect();}
