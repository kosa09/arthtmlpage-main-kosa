const selectedItems=new Map();
const money=n=>n.toLocaleString('ko-KR')+'원';
const estList=document.getElementById('estCatList');
function estimateSummary(){const items=[...selectedItems.values()];const subtotal=items.reduce((n,r)=>n+r.price*r.quantity,0);return {items,total:subtotal};}
connectArtmugPrices(estList, workCategories => {
 selectedItems.clear();
 updateReceipt();
workCategories.forEach(([category,items],ci)=>{
 const wrap=document.createElement('div'),button=document.createElement('button'),body=document.createElement('div');
 button.type='button';button.className='est-cat-header';button.style.width='100%';button.setAttribute('aria-expanded',ci===0?'true':'false');button.textContent=category+' '+(ci===0?'−':'+');body.className='est-cat-body'+(ci===0?' open':'');body.hidden=ci!==0;
 button.onclick=()=>{const open=body.hidden;body.hidden=!open;body.classList.toggle('open',open);button.classList.toggle('open',open);button.setAttribute('aria-expanded',String(open));button.textContent=category+(open?' −':' +');};

 items.forEach(([name,price],ii)=>{
  const key=ci+'-'+ii,row=document.createElement('div'),left=document.createElement('div'),label=document.createElement('label'),cost=document.createElement('span'),controls=document.createElement('div'),minus=document.createElement('button'),plus=document.createElement('button'),input=document.createElement('input');
  row.className='est-item-row';left.className='est-item-left';label.className='est-item-name';input.id='option-'+key;label.htmlFor=input.id;label.textContent=name;cost.className='est-item-price';cost.textContent=money(price);left.append(label,cost);controls.className='est-quantity';input.type='number';input.min='0';input.max='99';input.step='1';input.value='0';input.setAttribute('aria-label',category+' / '+name+' 수량');minus.type=plus.type='button';minus.textContent='−';plus.textContent='+';minus.setAttribute('aria-label',name+' 수량 줄이기');plus.setAttribute('aria-label',name+' 수량 늘리기');
  const update=()=>{const n=Math.max(0,Math.min(99,Math.floor(Number(input.value)||0)));input.value=n;minus.disabled=n===0;plus.disabled=n===99;if(n)selectedItems.set(key,{category,name,price,quantity:n});else selectedItems.delete(key);row.classList.toggle('checked',n>0);updateReceipt();};
  minus.onclick=()=>{input.value=Number(input.value)-1;update();};plus.onclick=()=>{input.value=Number(input.value)+1;update();};input.oninput=update;input.onchange=update;minus.disabled=true;controls.append(minus,input,plus);row.append(left,controls);body.append(row);
 });wrap.append(button,body);estList.append(wrap);
});
});
function updateReceipt(){const box=document.getElementById('receiptBox');box.replaceChildren();const {items,total}=estimateSummary();if(!items.length){const p=document.createElement('p');p.className='receipt-empty';p.textContent='선택한 항목이 없습니다';box.append(p);return;}const add=(name,value,cls='receipt-item')=>{const row=document.createElement('div'),label=document.createElement('span'),cost=document.createElement('span');row.className=cls;label.className='receipt-item-name';cost.className='receipt-item-price';label.textContent=name;cost.textContent=value;row.append(label,cost);box.append(row);};items.forEach(r=>add(r.name+' × '+r.quantity,money(r.price*r.quantity)));add('예상 합계',money(total),'receipt-total');const note=document.createElement('p');note.className='sayu-est-total-note';note.textContent='최종 견적은 상담 후 확정됩니다.';box.append(note);}
function buildApplication(){
 const {items,total}=estimateSummary();
 return ['코사 · 버츄얼 모델 리깅 외주 신청서','',...Array.from(document.querySelectorAll('#application label'),l=>l.querySelector('span').textContent+': '+l.querySelector('input,textarea').value.trim()),'','견적 내역',...items.map(r=>'- '+r.category+' / '+r.name+' × '+r.quantity+'  '+money(r.price*r.quantity)),items.length?'예상 합계 '+money(total):'상담 후 견적 요청'].join('\n');
}
async function copyApplication(text){try{await navigator.clipboard.writeText(text);return true;}catch(_){}const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(area);area.select();let done=false;try{done=document.execCommand('copy');}catch(_){}area.remove();return done;}
document.getElementById('formCopyBtn').onclick=async()=>{
 const text=buildApplication();
 document.dispatchEvent(new Event('application-copied'));
 const copied=await copyApplication(text);
 const area=document.getElementById('manualCopy');
 area.hidden=copied;
 area.value=copied?'':text;
 document.getElementById('copyToast').textContent=copied?'양식과 견적을 복사했습니다.':'자동 복사가 차단되었습니다. 위 내용을 직접 복사해 주세요.';
 if(!copied){area.focus();area.select();}
};

updateReceipt();
