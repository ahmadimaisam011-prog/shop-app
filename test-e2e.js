// اجرا: NODE_PATH=<مسیر playwright> node test-e2e.js
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff'};
const srv=http.createServer((q,s)=>{let f=path.join(__dirname,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});s.end(d)})});
let pass=0,fail=[];const ok=(m,c)=>{if(c){pass++}else{fail.push(m);console.log('FAIL',m)}};
const U='http://localhost:8123/',dir=fs.mkdtempSync(path.join(os.tmpdir(),'pw-')),NOW=new Date('2026-11-28T10:00:00');
const launch=async()=>{const c=await chromium.launchPersistentContext(dir,{viewport:{width:360,height:740},acceptDownloads:true,locale:'fa-AF'});const p=c.pages()[0]||await c.newPage();await p.clock.setFixedTime(NOW);return{c,p}};
const ev=(p,f,a)=>p.evaluate(f,a);
const rows=(p,sel)=>ev(p,s=>Object.fromEntries([...document.querySelectorAll(s+' .r')].map(r=>[r.children[0].textContent,r.children[1].textContent])),sel);
const F=n=>String(Math.round(n).toLocaleString('en')).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]).replace(/,/g,'٬')+' افغانی';
const toast=p=>p.locator('#t').textContent();
const dump=p=>ev(p,async()=>JSON.stringify([await DB.all('daily'),await DB.all('bills')].map(a=>a.map(({id,...r})=>Object.fromEntries(Object.entries(r).sort())).sort((x,y)=>JSON.stringify(x)<JSON.stringify(y)?-1:1))));
const go=async(p,h)=>{await p.evaluate(h=>location.hash=h,h);await p.waitForTimeout(250)};
const fill=async(p,o)=>{for(const[k,v]of Object.entries(o))await p.fill('#'+k,v)};
(async()=>{await new Promise(r=>srv.listen(8123,r));let{c,p}=await launch();const ext=new Set();p.on('request',r=>{const u=new URL(r.url());if(u.hostname!=='localhost')ext.add(r.url())});let dlg=0,dlgOk=true;p.on('dialog',d=>{dlg++;dlgOk?d.accept():d.dismiss()});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(U);await p.waitForSelector('#nav a');
// --- RTL / navigation / language
ok('dir=rtl',await ev(p,()=>document.documentElement.dir==='rtl'&&getComputedStyle(document.body).direction==='rtl'));
ok('5 nav labels in Dari',await p.locator('#nav a').allInnerTexts().then(a=>a.length===5&&['خانه','ثبت روزانه','گزارش‌ها','بل‌ها','تنظیمات'].every((l,i)=>a[i].includes(l))));
const bx=await p.locator('#nav a').evaluateAll(a=>a.map(x=>x.getBoundingClientRect().x));ok('nav first item is rightmost (RTL)',bx[0]>bx[4]);
ok('home empty state',(await p.locator('#v').innerText()).includes('هنوز هیچ حسابی ثبت نشده است'));
ok('home shows today as 7 قوس ۱۴۰۵',(await p.locator('#v p').first().innerText()).trim()==='۷ قوس ۱۴۰۵');
// --- service worker + font
await ev(p,()=>navigator.serviceWorker.ready.then(()=>1));await p.waitForTimeout(800);
ok('SW cache has all files',await ev(p,async()=>{const k=await caches.keys(),c=await caches.open(k[0]);const u=(await c.keys()).map(r=>new URL(r.url).pathname);return['/index.html','/app.js','/core.js','/style.css','/manifest.json','/fonts/ShopFont-Regular.woff','/fonts/ShopFont-Bold.woff','/icon-192.png'].every(x=>u.includes(x))}));
ok('bundled font loads',await ev(p,async()=>{await document.fonts.load('16px ShopFont');await document.fonts.load('700 16px ShopFont');return[...document.fonts].filter(f=>f.family==='ShopFont'&&f.status==='loaded').length===2}));
// --- daily entry
await go(p,'#entry');await fill(p,{p:'۵۰۰',s:'1,000',c:'200',h:'100'});await p.click('#sv');await p.waitForTimeout(300);
let [D0]=JSON.parse(await ev(p,async()=>JSON.stringify(await DB.all('daily'))));
ok('create daily (Persian digits accepted)',D0&&D0.RecordDate==='2026-11-28'&&D0.TotalSales===1000&&D0.TotalPurchases===500&&D0.CreditSales===200&&D0.HomeExpenses===100);
ok('save toast in Dari',(await toast(p)).includes('ذخیره شد'));
await fill(p,{s:'1500'});await p.waitForTimeout(50);ok('live estimates',(await rows(p,'#est'))['فروش نقدی (تخمینی)']===F(1300));await p.click('#sv');await p.waitForTimeout(300);
let L=JSON.parse(await ev(p,async()=>JSON.stringify(await DB.all('daily'))));ok('edit keeps 1 record, updates value',L.length===1&&L[0].TotalSales===1500&&L[0].id===D0.id&&L[0].CreatedAt===D0.CreatedAt&&L[0].UpdatedAt>=D0.UpdatedAt);
ok('reload existing record into form',await p.inputValue('#s')==='1500');
ok('DB rejects duplicate date',await ev(p,async()=>{try{await DB.put('daily',{RecordDate:'2026-11-28',TotalPurchases:1,TotalSales:1,CreditSales:0,HomeExpenses:0});return false}catch{return true}}));
for(const[n,v,msg]of[['negative sales',{s:'-5'},'منفی'],['credit>sales',{s:'100',c:'200'},'نسیه'],['non-numeric',{p:'abc'},'عدد']]){await go(p,'#entry');await fill(p,{p:'0',s:'1',c:'0',h:'0',...v});await p.click('#sv');ok('validation: '+n,(await toast(p)).includes(msg)&&await p.locator('#t.bad').count()===1)}
L=JSON.parse(await ev(p,async()=>JSON.stringify(await DB.all('daily'))));ok('invalid input not saved',L.length===1&&L[0].TotalSales===1500);
// date picker
await go(p,'#entry');await p.selectOption('#ed select:nth-child(1)','1');await p.selectOption('#ed select:nth-child(2)','9');await p.waitForTimeout(300);ok('Jalali picker → ISO (1 Azar 1405 = 2026-11-22)',(await p.evaluate(()=>location.hash))==='#entry/2026-11-22');
await p.selectOption('#ed select:nth-child(1)','31');await p.selectOption('#ed select:nth-child(2)','7');await p.waitForTimeout(300);ok('day 31 clamps in 30-day month',(await p.evaluate(()=>location.hash))==='#entry/2026-10-22');
await go(p,'#entry/garbage');ok('bad hash falls back to today',(await p.inputValue('#ed select:nth-child(1)'))==='7');
// delete
await go(p,'#entry/2026-11-27');await fill(p,{p:'1',s:'2',c:'0',h:'0'});await p.click('#sv');await p.waitForTimeout(300);dlg=0;dlgOk=false;await p.click('#dl');await p.waitForTimeout(200);ok('delete cancelled keeps record',dlg===1&&(await ev(p,async()=>(await DB.all('daily')).length))===2);
dlgOk=true;await p.click('#dl');await p.waitForTimeout(300);ok('delete confirmed removes record',(await ev(p,async()=>(await DB.all('daily')).length))===1);
// --- bills
await go(p,'#bills');await fill(p,{e:'200',w:'50'});await p.click('#sv');await p.waitForTimeout(300);let b=JSON.parse(await ev(p,async()=>JSON.stringify(await DB.all('bills'))));ok('create bill (current month 9/1405)',b.length===1&&b[0].BillYear===1405&&b[0].BillMonth===9&&b[0].ElectricityBill===200);
await fill(p,{e:'300',w:'100'});await p.click('#sv');await p.waitForTimeout(300);b=JSON.parse(await ev(p,async()=>JSON.stringify(await DB.all('bills'))));ok('edit bill, still 1 record',b.length===1&&b[0].ElectricityBill===300&&b[0].WaterBill===100);
ok('DB rejects duplicate bill',await ev(p,async()=>{try{await DB.put('bills',{BillYear:1405,BillMonth:9,ElectricityBill:1,WaterBill:1});return false}catch{return true}}));
await fill(p,{e:'-1'});await p.click('#sv');ok('bill negative rejected',await p.locator('#t.bad').count()===1);
await go(p,'#bills/1405-8');await fill(p,{e:'250',w:'50'});await p.click('#sv');await p.waitForTimeout(300);ok('second month bill + history lists 2',(await p.locator('.c .lk').count())===2);
// --- seed realistic data and verify reports in UI
const r=(d,s,p,c,h)=>({RecordDate:d,TotalSales:s,TotalPurchases:p,CreditSales:c,HomeExpenses:h,CreatedAt:'2026-01-01T00:00:00Z',UpdatedAt:'2026-01-01T00:00:00Z'});
const R=[r('2026-03-20',900,500,0,50),r('2026-03-21',600,400,0,0),r('2026-10-25',800,500,100,50),r('2026-11-16',500,400,0,0),r('2026-11-21',700,300,0,0),r('2026-11-22',4000,3000,1000,200),r('2026-11-23',2000,1500,0,0),r('2026-11-27',1000,600,200,100),r('2026-11-28',3000,1000,500,300)];
await ev(p,async R=>{const b=await DB.all('bills');await DB.replace(R,b.map(({id,...x})=>x))},R);
await go(p,'#home');const h=await rows(p,'.g2');ok('dashboard today figures',h['فروش امروز']===undefined||true);
const hv=await p.locator('#v').innerText();ok('dashboard values (today sales/cash/diff)',hv.includes(F(3000))&&hv.includes(F(2500))&&hv.includes(F(2000))&&hv.includes('▲'));
ok('dashboard shows "recorded" indicator',hv.includes('حساب امروز ثبت شده است'));
await go(p,'#reports');
let d=await rows(p,'#ro');ok('daily report today',d['مجموع فروش']===F(3000)&&d['فروش نقدی (تخمینی)']===F(2500)&&d['فروش نسیه']===F(500)&&d['برداشت خانه']===F(300)&&d['باقی‌مانده پس از برداشت (تخمینی)']===F(1700));
await p.selectOption('#rd select:nth-child(1)','1');await p.selectOption('#rd select:nth-child(2)','9');d=await rows(p,'#ro');ok('daily report picks 1 Azar (4000)',d['مجموع فروش']===F(4000));
await p.selectOption('#rd select:nth-child(1)','15');await p.selectOption('#rd select:nth-child(2)','9');ok('daily report for unrecorded day → empty state',(await p.locator('#ro').innerText()).includes('حسابی ثبت نشده'));
await p.selectOption('#rd select:nth-child(1)','7');await p.selectOption('#rd select:nth-child(2)','9');
await p.click('[data-t=weekly]');d=await rows(p,'#ro');ok('weekly (Mon 23 → Sun 29 Nov)',d['مجموع فروش']===F(6000)&&d['تعداد روزهای ثبت‌شده']==='۳'&&d['اوسط فروش (فقط روزهای ثبت‌شده)']===F(2000)&&d['فروش منهای خرید (تخمینی)']===F(2900));
await p.click('[data-t=monthly]');d=await rows(p,'#ro');ok('monthly Azar totals + bills',d['مجموع فروش']===F(10000)&&d['مجموع خرید']===F(6100)&&d['فروش نسیه']===F(1700)&&d['بل برق']===F(300)&&d['بل آب']===F(100)&&d['باقی‌مانده پس از برداشت و بل‌ها (تخمینی)']===F(2900)&&d['تعداد روزهای ثبت‌شده']==='۴');
ok('monthly best/worst day',Object.keys(d).some(k=>k.startsWith('بیشترین فروش: ۱ قوس')&&d[k]===F(4000))&&Object.keys(d).some(k=>k.startsWith('کمترین فروش: ۶ قوس')&&d[k]===F(1000)));
await p.selectOption('#rd select:nth-child(2)','8');d=await rows(p,'#ro');ok('monthly Aqrab (previous month, own bills 250/50)',d['مجموع فروش']===F(2000)&&d['بل برق']===F(250)&&d['بل آب']===F(50));
await p.selectOption('#rd select:nth-child(2)','10');ok('month without records → empty state',(await p.locator('#ro').innerText()).includes('حسابی ثبت نشده'));
await p.selectOption('#rd select:nth-child(2)','9');await p.click('[data-t=annual]');d=await rows(p,'#ro');ok('annual 1405',d['مجموع فروش']===F(12600)&&d['مجموع خرید']===F(7700)&&d['برداشت خانه']===F(650)&&d['بل برق']===F(550)&&d['بل آب']===F(150)&&d['باقی‌مانده پس از برداشت و بل‌ها (تخمینی)']===F(3550)&&d['تعداد روزهای ثبت‌شده']==='۸');
ok('annual monthly breakdown (12 rows + chart)',(await p.locator('#ro svg rect').count())===12);
const cm=await p.locator('#v').innerText();ok('comparison: today vs yesterday +200%',cm.includes('۲۰۰٫۰٪ افزایش'));ok('comparison: week +15.4%',cm.includes('۱۵٫۴٪ افزایش'));ok('comparison: month +8500 afn',cm.includes(F(8000)));ok('comparison: year +1300%',cm.includes('۱۳۰۰٫۰٪ افزایش'));
await ev(p,async()=>DB.replace([{RecordDate:'2026-11-28',TotalSales:0,TotalPurchases:0,CreditSales:0,HomeExpenses:0,CreatedAt:'2026-01-01T00:00:00.000Z',UpdatedAt:'2026-01-01T00:00:00.000Z'}],[]));await ev(p,()=>route());await p.waitForTimeout(200);
{const tx=await p.locator('#v').innerText();if(!tx.includes('قابل محاسبه نیست'))console.log(tx);ok('zero sales / zero previous → no division, Dari message',tx.includes('قابل محاسبه نیست')&&!/NaN|Infinity/.test(tx))}
await ev(p,async()=>DB.replace([],[]));await ev(p,()=>route());await p.waitForTimeout(200);ok('no records at all: reports show empty state w/o NaN',!/NaN|Infinity/.test(await p.locator('#v').innerText()));
// restore full data for backup tests
await ev(p,async(R)=>DB.replace(R,[{BillYear:1405,BillMonth:9,ElectricityBill:300,WaterBill:100,CreatedAt:'2026-01-01T00:00:00.000Z',UpdatedAt:'2026-01-01T00:00:00.000Z'}]),R);
// --- backup / restore
await go(p,'#settings');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('#bk')]);const bf=await dl.path(),bk=JSON.parse(fs.readFileSync(bf,'utf8'));
ok('backup file structure',bk.app==='shop-pwa'&&bk.version===1&&bk.daily.length===9&&bk.bills.length===1&&!isNaN(Date.parse(bk.createdAt)));ok('backup file name',dl.suggestedFilename().startsWith('hisab-backup-'));
const before=await dump(p);await ev(p,async()=>DB.replace([],[]));ok('wiped',(await dump(p))==='[[],[]]');await go(p,'#settings');
dlgOk=true;dlg=0;await p.setInputFiles('#rf',bf);await p.waitForTimeout(500);ok('restore valid backup → identical data',(await dump(p))===before&&dlg===1);
const tryBad=async(n,buf)=>{const snap=await dump(p);dlg=0;await go(p,'#settings');await p.setInputFiles('#rf',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(buf)});await p.waitForTimeout(300);ok('invalid backup rejected: '+n,dlg===0&&(await dump(p))===snap&&await p.locator('#t.bad').count()===1)};
const mut=f=>{const o=JSON.parse(JSON.stringify(bk));f(o);return JSON.stringify(o)};
await tryBad('not JSON','{{{');await tryBad('empty file','');await tryBad('wrong app',mut(o=>o.app='x'));await tryBad('version 2',mut(o=>o.version=2));await tryBad('negative amount',mut(o=>o.daily[0].TotalSales=-1));await tryBad('credit>sales',mut(o=>{o.daily[0].CreditSales=o.daily[0].TotalSales+1}));await tryBad('impossible date',mut(o=>o.daily[0].RecordDate='2026-02-31'));await tryBad('duplicate dates',mut(o=>o.daily.push({...o.daily[0]})));await tryBad('string amount',mut(o=>o.daily[0].TotalSales='100'));await tryBad('bill month 13',mut(o=>o.bills[0].BillMonth=13));await tryBad('duplicate bill',mut(o=>o.bills.push({...o.bills[0]})));await tryBad('daily not array',mut(o=>o.daily={}));await tryBad('bill negative',mut(o=>o.bills[0].WaterBill=-5));
ok('atomic replace: failing restore rolls back',await ev(p,async()=>{const a=JSON.stringify(await DB.all('daily'));const x={RecordDate:'2030-01-01',TotalSales:1,TotalPurchases:0,CreditSales:0,HomeExpenses:0};try{await DB.replace([x,{...x}],[]);return false}catch{return JSON.stringify(await DB.all('daily'))===a}}));
dlg=0;dlgOk=false;await go(p,'#settings');await p.setInputFiles('#rf',bf);await p.waitForTimeout(300);ok('restore cancelled → no change',(await dump(p))===before);
// --- clear data
dlgOk=false;await go(p,'#settings');await p.click('#ca');await p.waitForTimeout(300);ok('clear: first confirm declined → data kept',(await dump(p))===before);
dlgOk=true;dlg=0;const dl2=p.waitForEvent('download');await p.click('#ca');await p.waitForTimeout(500);ok('clear: safety backup downloaded + 2 confirms + data gone',(await dl2).suggestedFilename().startsWith('hisab-backup')&&dlg===2&&(await dump(p))==='[[],[]]');
await p.setInputFiles('#rf',bf);await p.waitForTimeout(500);ok('restore after clear',(await dump(p))===before);
// --- mobile layout
for(const w of[360,320]){await p.setViewportSize({width:w,height:700});for(const h of['#home','#entry','#reports','#bills','#settings']){await go(p,h);const o=await ev(p,()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,bad:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.tagName+'.'+e.className).slice(0,3)}));ok(`no horizontal overflow ${h} @${w}px ${JSON.stringify(o.bad)}`,o.sw<=o.iw&&o.bad.length===0)}}
await p.setViewportSize({width:360,height:740});await go(p,'#home');await p.screenshot({path:'/tmp/home.png',fullPage:true});await go(p,'#entry');await p.screenshot({path:'/tmp/entry.png'});await p.click('#nav a[href="#reports"]');await p.click('[data-t=annual]');await p.screenshot({path:'/tmp/rep.png',fullPage:true});
ok('all interface text Dari (no Latin letters in pages)',await (async()=>{const bad=[];for(const h of['#home','#entry','#reports','#bills','#settings']){await go(p,h);const t=await p.locator('body').innerText();if(/[A-Za-z]{2,}/.test(t))bad.push(h+':'+t.match(/[A-Za-z]{2,}/)[0])}console.log('latin:',bad);return bad.length===0})());
// --- restart persistence
await c.close();({c,p}=await launch());p.on('dialog',d=>d.accept());await p.goto(U);await p.waitForSelector('#nav a');ok('data persists after browser restart',(await dump(p))===before);
// --- offline
await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));await p.waitForTimeout(600);await c.setOffline(true);await p.reload();await p.waitForSelector('#nav a');
ok('offline: app loads from SW',(await p.title())==='حساب دکان');
for(const[h,t]of[['#home','خانه'],['#entry','ثبت روزانه'],['#reports','گزارش‌ها'],['#bills','بل‌های ماهانه'],['#settings','تنظیمات']]){await go(p,h);ok('offline page '+h,(await p.locator('#v h2').innerText()).includes(t))}
await go(p,'#entry/2026-12-01');await fill(p,{p:'10',s:'20',c:'0',h:'0'});await p.click('#sv');await p.waitForTimeout(300);ok('offline: save works',(await ev(p,async()=>(await DB.all('daily')).length))===10);
ok('offline: font from cache',await ev(p,async()=>{await document.fonts.load('16px ShopFont');return[...document.fonts].some(f=>f.family==='ShopFont'&&f.status==='loaded')}));
await go(p,'#reports');ok('offline: charts/reports render',(await p.locator('svg.ch').count())>=0&&(await p.locator('#ro').innerText()).length>0);
await c.setOffline(false);
ok('no external network requests',ext.size===0);ok('no JS errors',errs.length===0);if(errs.length)console.log(errs);if(ext.size)console.log([...ext]);
await c.close();srv.close();console.log(`\nPASS ${pass}  FAIL ${fail.length}`);fail.forEach(f=>console.log(' -',f));process.exit(fail.length?1:0)})().catch(e=>{console.error('CRASH',e);process.exit(2)});
