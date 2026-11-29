(function(g){
const div=(a,b)=>~~(a/b),mod=(a,b)=>a-~~(a/b)*b;
const BR=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
function jc(jy){const gy=jy+621;let lj=-14,jp=BR[0],jm,jump,i;for(i=1;i<BR.length;i++){jm=BR[i];jump=jm-jp;if(jy<jm)break;lj+=div(jump,33)*8+div(mod(jump,33),4);jp=jm}let n=jy-jp;lj+=div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)lj++;const lg=div(gy,4)-div((div(gy,100)+1)*3,4)-150,march=20+lj-lg;if(jump-n<6)n=n-jump+div(jump+4,33)*33;let leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return{leap,gy,march}}
function g2d(gy,gm,gd){let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752}
function d2g(n){let j=4*n+139361631;j=j+div(div(4*n+183187720,146097)*3,4)*4-3908;const i=div(mod(j,1461),4)*5+308,gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1;return{gy:div(j,1461)-100100+div(8-gm,6),gm,gd}}
function j2d(jy,jm,jd){const r=jc(jy);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1}
function d2j(n){const gy=d2g(n).gy;let jy=gy-621;const r=jc(jy);let k=n-g2d(gy,3,r.march);if(k>=0){if(k<=185)return{jy,jm:1+div(k,31),jd:mod(k,31)+1};k-=186}else{jy--;k+=179;if(r.leap===1)k++}return{jy,jm:7+div(k,30),jd:mod(k,30)+1}}
const M=['حمل','ثور','جوزا','سرطان','اسد','سنبله','میزان','عقرب','قوس','جدی','دلو','حوت'];
const iso=(y,m,d)=>y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
const i2n=s=>{const[a,b,c]=s.split('-').map(Number);return g2d(a,b,c)};
const n2i=n=>{const x=d2g(n);return iso(x.gy,x.gm,x.gd)};
const i2j=s=>d2j(i2n(s)),j2i=(y,m,d)=>n2i(j2d(y,m,d)),add=(s,k)=>n2i(i2n(s)+k);
const today=()=>{const t=new Date();return iso(t.getFullYear(),t.getMonth()+1,t.getDate())};
const wk=s=>{const n=i2n(s),m=n-mod(n,7);return[n2i(m),n2i(m+6)]};
const mr=(y,m)=>[j2i(y,m,1),add(m==12?j2i(y+1,1,1):j2i(y,m+1,1),-1)];
const yr=y=>[j2i(y,1,1),add(j2i(y+1,1,1),-1)];
const ml=(y,m)=>i2n(mr(y,m)[1])-i2n(mr(y,m)[0])+1;
const S=(R,a,b)=>{const r=R.filter(x=>x.RecordDate>=a&&x.RecordDate<=b),t=k=>r.reduce((s,x)=>s+x[k],0),sales=t('TotalSales'),purch=t('TotalPurchases'),home=t('HomeExpenses'),credit=t('CreditSales'),so=[...r].sort((x,y)=>x.TotalSales-y.TotalSales);
return{n:r.length,sales,purch,home,credit,cash:sales-credit,diff:sales-purch,rem:sales-purch-home,avg:r.length?sales/r.length:null,min:so[0]||null,max:so[so.length-1]||null}};
const B=(bl,f)=>bl.filter(f).reduce((s,x)=>({e:s.e+x.ElectricityBill,w:s.w+x.WaterBill}),{e:0,w:0});
const cmp=(c,p)=>({c,p,d:c-p,pct:p>0?(c-p)/p*100:null});
const PN=s=>{if(typeof s==='number')return s;s=String(s).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[٬,،\s]/g,'').replace(/٫/g,'.');return s===''?0:/^(\d+\.?\d*|\.\d+)$/.test(s)?Number(s):NaN};
const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&+s.slice(0,4)>=2000&&+s.slice(0,4)<=2100&&n2i(i2n(s))===s;
const vd=(p,s,c,h)=>{if([p,s,c,h].some(v=>typeof v!=='number'||!isFinite(v)||v<0||v>1e12))return'مبلغ‌ها باید عدد باشند و منفی نباشند.';if(c>s)return'فروش نسیه نمی‌تواند از مجموع فروش بیشتر باشد.';return null};
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x);
const sanitize=o=>{const E=m=>({error:m});if(!isO(o)||o.app!=='shop-pwa')return E('این فایل، پشتیبان این برنامه نیست.');if(o.version!==1)return E('نسخهٔ فایل پشتیبان پشتیبانی نمی‌شود.');if(!Array.isArray(o.daily)||!Array.isArray(o.bills)||o.daily.length>50000||o.bills.length>2000)return E('ساختار فایل پشتیبان درست نیست.');
const now=new Date().toISOString(),ts=v=>typeof v==='string'&&v.length<40&&!isNaN(Date.parse(v))?v:now,ds=new Set,bs=new Set,daily=[],bills=[];
for(const x of o.daily){if(!isO(x)||!validDate(x.RecordDate)||vd(x.TotalPurchases,x.TotalSales,x.CreditSales,x.HomeExpenses))return E('اطلاعات یکی از حساب‌های روزانه درست نیست.');if(ds.has(x.RecordDate))return E('در فایل، برای یک تاریخ بیش از یک حساب وجود دارد.');ds.add(x.RecordDate);daily.push({RecordDate:x.RecordDate,TotalPurchases:x.TotalPurchases,TotalSales:x.TotalSales,CreditSales:x.CreditSales,HomeExpenses:x.HomeExpenses,CreatedAt:ts(x.CreatedAt),UpdatedAt:ts(x.UpdatedAt)})}
for(const x of o.bills){if(!isO(x)||!Number.isInteger(x.BillMonth)||x.BillMonth<1||x.BillMonth>12||!Number.isInteger(x.BillYear)||x.BillYear<1300||x.BillYear>1600||vd(x.ElectricityBill,x.WaterBill,0,0))return E('اطلاعات یکی از بل‌ها درست نیست.');const k=x.BillYear+'-'+x.BillMonth;if(bs.has(k))return E('در فایل، برای یک ماه بیش از یک بل وجود دارد.');bs.add(k);bills.push({BillYear:x.BillYear,BillMonth:x.BillMonth,ElectricityBill:x.ElectricityBill,WaterBill:x.WaterBill,CreatedAt:ts(x.CreatedAt),UpdatedAt:ts(x.UpdatedAt)})}
return{daily,bills}};
const vb=o=>sanitize(o).error||null;
const C={M,g2d,i2n,n2i,i2j,j2i,add,today,wk,mr,yr,ml,S,B,cmp,vd,vb,PN,validDate,sanitize};
if(typeof module!=='undefined')module.exports=C;else g.Core=C;
})(this);
