const defaultCategories=[
  {id:'chronic',my:'ရေရှည်ရောဂါများ',en:'Chronic conditions'},
  {id:'infectious',my:'ကူးစက်ရောဂါများ',en:'Infectious diseases'},
  {id:'other',my:'အခြားရောဂါများ',en:'Other conditions'}
];
let categories=JSON.parse(localStorage.getItem('hgCategories')||'null')||defaultCategories;
let diseaseCategories=JSON.parse(localStorage.getItem('hgDiseaseCategories')||'{}');
let removedDiseases=JSON.parse(localStorage.getItem('hgRemovedDiseases')||'[]');
let managedSources=JSON.parse(localStorage.getItem('hgManagedSources')||'{}');
let managedNotes=JSON.parse(localStorage.getItem('hgManagedNotes')||'{}');
let diseaseAgeGuidance=JSON.parse(localStorage.getItem('hgDiseaseAgeGuidance')||'{}');
let feedbackItems=JSON.parse(localStorage.getItem('hgFeedback')||'[]');
let generalGuidance=JSON.parse(localStorage.getItem('hgGeneralGuidance')||'null')||{
  my:['အသက်အရွယ်နှင့် ကိုယ်ရေးကျန်းမာရေးအခြေအနေကို ထည့်သွင်းစဉ်းစားပြီး ကျန်းမာရေးဝန်ထမ်းနှင့် တိုင်ပင်ပါ။','ရောဂါလက္ခဏာအသစ် သို့မဟုတ် ပိုဆိုးလာသော လက္ခဏာများရှိပါက ဆေးဘက်ဆိုင်ရာအကူအညီ ရယူပါ။','ဆေးဝါးနှင့် ကုသမှုဆိုင်ရာ ဆုံးဖြတ်ချက်များကို ကျန်းမာရေးဝန်ထမ်းနှင့်သာ ဆွေးနွေးပါ။'],
  en:['Consider your age and health needs, and consult a healthcare professional.','Seek medical advice for new or worsening symptoms.','Discuss medicines and treatment decisions with a healthcare professional.']
};
let adminSection='overview';
let feedbackDiseaseId='';
const adminEmail='theintthut230@gmail.com';

const adminTranslationTimers=new WeakMap();
const adminTranslationRequests=new WeakMap();
async function translateToEnglish(text){
  if(window.Translator){
    try{
      const availability=await window.Translator.availability({sourceLanguage:'my',targetLanguage:'en'});
      if(availability!=='unavailable'){
        const translator=await window.Translator.create({sourceLanguage:'my',targetLanguage:'en'});
        const translated=await translator.translate(text);
        if(translated)return translated;
      }
    }catch(error){
      // Fall back to the hosted translator when Chrome's on-device model is unavailable.
    }
  }
  const url=new URL('https://translate.googleapis.com/translate_a/single');
  url.search=new URLSearchParams({client:'gtx',sl:'my',tl:'en',dt:'t',q:text}).toString();
  const response=await fetch(url);
  if(!response.ok)throw new Error('Translation service unavailable');
  const result=await response.json();
  const translated=(result?.[0]||[]).map(part=>part?.[0]||'').join('').trim();
  if(!translated)throw new Error('No translated text returned');
  return translated;
}
function autoTranslateAdmin(source,targetSelector){
  clearTimeout(adminTranslationTimers.get(source));
  const requestId=Symbol('translation');
  adminTranslationRequests.set(source,requestId);
  const target=document.querySelector(targetSelector);
  if(!source.value.trim()){
    if(target)target.value='';
    return;
  }
  adminTranslationTimers.set(source,setTimeout(async()=>{
    const target=document.querySelector(targetSelector);
    if(!target)return;
    target.setAttribute('placeholder','Translating…');
    try{
      const translated=await translateToEnglish(source.value.trim());
      if(adminTranslationRequests.get(source)!==requestId)return;
      if(translated)target.value=translated;
      target.removeAttribute('placeholder');
    }catch(error){
      if(adminTranslationRequests.get(source)!==requestId)return;
      target.setAttribute('placeholder','ဘာသာပြန်မရပါ။ English ကို ကိုယ်တိုင်ဖြည့်ပါ။');
    }
  },700));
}

facilities.push(
  {name:'မိတ္ထီလာပြည်သူ့ဆေးရုံကြီး',en:'Meiktila General Hospital',type:'Hospital',city:'Meiktila',town:'Meiktila',lat:20.8768041,lon:95.8446307,addr:'NH26၊ မိတ္ထီလာမြို့ · NH26, Meiktila',isSample:false,sourceUrl:'https://www.openstreetmap.org/node/4208397392'},
  {name:'သုခထီလာဆေးရုံ',en:'Thukha Htila Hospital',type:'Hospital',city:'Meiktila',town:'Meiktila',lat:20.8782216,lon:95.8439644,addr:'NH26၊ Pauk Chaung ရပ်ကွက် · NH26, Pauk Chaung Quarter',isSample:false,sourceUrl:'https://www.openstreetmap.org/node/7276206387'},
  {name:'ထီလာဦး မျက်စိဆေးရုံ',en:'Thila Oo Eye Hospital',type:'Hospital',city:'Meiktila',town:'Meiktila',lat:20.8261713,lon:95.9013907,addr:'NH12၊ ကန်သာ · NH12, Kanthar',serviceNote:'မျက်စိအထူးကုဆေးရုံ · Eye hospital',isSample:false,sourceUrl:'https://www.openstreetmap.org/node/7725740986'},
  {name:'အလယ်ရွာတိုက်နယ်ဆေးရုံ',en:'Ale Ywa Station Hospital',type:'Hospital',city:'Meiktila',town:'Meiktila',lat:20.7674467,lon:95.7731881,addr:'ရန်ကုန်-မန္တလေး အမြန်လမ်းအနီး၊ အလယ်ရွာ · Near Yangon–Mandalay Expressway, Ale Ywa',isSample:false,sourceUrl:'https://www.openstreetmap.org/node/12774611605'}
);
const originalMapPage=mapPage;
mapPage=function(){
  return originalMapPage()
    .replace(/<div class="sample-note">ⓘ[\s\S]*?<\/div>/,`<div class="sample-note">${tx('ဤမြေပုံမှာ မိတ္ထီလာနှင့် ၎င်းအတွင်းရှိ ဆေးရုံများကိုသာ ပြထားသည်။ မြေပုံနှင့် ဆေးရုံတည်နေရာများသည် OpenStreetMap မှဖြစ်ပြီး မသွားမီ ဆေးရုံ၏ လက်ရှိဝန်ဆောင်မှုကို အတည်ပြုပါ။','This map shows Meiktila and hospitals in the area only. Map tiles and hospital locations are from OpenStreetMap; verify current services before visiting.')} · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></div>`)
    .replace(/<select id="facType"[^>]*>[\s\S]*?<\/select>/,'')
    .replace(/<select id="facCity"[^>]*>[\s\S]*?<\/select>/,'')
    .replace(/<select id="facTown"[^>]*>[\s\S]*?<\/select>/,'');
};
townOptions=function(){
};
renderFacilities=function(){
  const list=document.getElementById('facilityList');
  if(!list)return;
  const query=(document.getElementById('facSearch')?.value||'').trim().toLowerCase();
  const matches=facilities.filter(item=>item.type==='Hospital'&&item.city==='Meiktila'&&(!query||(item.name+' '+item.en).toLowerCase().includes(query)));
  list.innerHTML=matches.length?matches.map(item=>`<article class="facility"><h3>⌖ ${featureEscape(lang==='my'?item.name:item.en)}</h3><p>${featureEscape(item.type)} · ${featureEscape(item.city)}, ${featureEscape(item.town)}</p>${item.serviceNote?`<p>${featureEscape(tx(item.serviceNote.split(' · ')[0],item.serviceNote.split(' · ')[1]||item.serviceNote))}</p>`:''}<p>${featureEscape(item.addr)}</p>${item.isSample===false?`<p>${tx('မြေပုံဒေတာ: OpenStreetMap · သွားရောက်မီ အတည်ပြုပါ','Map data: OpenStreetMap · verify before visiting')}</p><p><a href="${featureEscape(item.sourceUrl)}" target="_blank" rel="noopener">${tx('OpenStreetMap pin','OpenStreetMap pin')} ↗</a></p><a class="btn soft small" href="https://www.google.com/maps/dir/?api=1&amp;destination=${item.lat},${item.lon}" target="_blank" rel="noopener">${tx('လမ်းညွှန်ရယူရန်','Get directions')} →</a>`:`<p>☎ ${tx('အတည်ပြုမထားသေးပါ','Not verified')}</p>`}</article>`).join(''):`<div class="empty">${tx('နေရာမတွေ့ပါ။ စစ်ထုတ်မှုများကို ပြင်ဆင်ကြည့်ပါ။','No facilities match these filters.')}</div>`;
  if(mapObj){
    markers.forEach(marker=>mapObj.removeLayer(marker));markers=[];
    matches.forEach(item=>{
      const popup=`<b>${featureEscape(lang==='my'?item.name:item.en)}</b><br>${featureEscape(item.city)}, ${featureEscape(item.town)}<br>${item.isSample===false?'OpenStreetMap · verify before visiting':'Sample location — verify'}${item.isSample===false?`<br><a href="https://www.google.com/maps/dir/?api=1&amp;destination=${item.lat},${item.lon}" target="_blank" rel="noopener">${tx('လမ်းညွှန်ရယူရန်','Get directions')}</a>`:''}`;
      const marker=L.marker([item.lat,item.lon]).addTo(mapObj).bindPopup(popup);markers.push(marker);
    });
    if(matches.length)mapObj.fitBounds(L.latLngBounds(matches.map(item=>[item.lat,item.lon])),{padding:[30,30],maxZoom:12});
  }
};

function featureEscape(value){
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function featureRead(key,fallback){
  const value=localStorage.getItem(key);
  return value===null?fallback:JSON.parse(value);
}
function featureSave(key,value){localStorage.setItem(key,JSON.stringify(value))}
function signedIn(){return localStorage.getItem('hgSession')||''}
function isAdmin(){if(window.hgSupabaseRequired)return Boolean(window.hgSupabaseReady&&localStorage.getItem('hgRole')==='admin');return Boolean(adminEmail&&signedIn().trim().toLowerCase()===adminEmail.trim().toLowerCase())}
function featureCategory(id){return categories.find(item=>item.id===id)}
function featureCategoryName(id){const item=featureCategory(id);return item?tx(item.my,item.en):tx('အခြားရောဂါများ','Other conditions')}
function favoriteIds(){
  if(!signedIn())return featureRead('hgGuestFavorites',[]);
  const all=featureRead('hgFavorites',{});
  return all[signedIn()]||[];
}
function updateFavorites(ids){
  if(!signedIn()){
    featureSave('hgGuestFavorites',ids);
    return;
  }
  const all=featureRead('hgFavorites',{});
  all[signedIn()]=ids;
  featureSave('hgFavorites',all);
}
function mergeGuestFavorites(email){
  const guestFavorites=featureRead('hgGuestFavorites',[]);
  if(!guestFavorites.length)return;
  const all=featureRead('hgFavorites',{});
  all[email]=Array.from(new Set([...(all[email]||[]),...guestFavorites]));
  featureSave('hgFavorites',all);
  localStorage.removeItem('hgGuestFavorites');
}
function recordDiseaseView(id){
  const email=signedIn();
  const history=featureRead(email?'hgHistory':'hgGuestHistory',email?{}:[]);
  const items=email?(history[email]||[]):history;
  const next=[{id,viewedAt:new Date().toISOString()},...items.filter(item=>item.id!==id)].slice(0,50);
  if(email){history[email]=next;featureSave('hgHistory',history)}
  else featureSave('hgGuestHistory',next);
}
function mergeGuestHistory(email){
  const guestHistory=featureRead('hgGuestHistory',[]);
  if(!guestHistory.length)return;
  const all=featureRead('hgHistory',{});
  const existing=all[email]||[];
  all[email]=[...guestHistory,...existing].reduce((unique,item)=>{
    if(!unique.some(saved=>saved.id===item.id))unique.push(item);
    return unique;
  },[]).sort((a,b)=>new Date(b.viewedAt)-new Date(a.viewedAt)).slice(0,50);
  featureSave('hgHistory',all);
  localStorage.removeItem('hgGuestHistory');
}
function historyIds(){
  const history=featureRead('hgHistory',{});
  return history[signedIn()]||[];
}
const originalSaveAuth=saveAuth;
saveAuth=function(form,register){
  const previousSession=signedIn();
  originalSaveAuth(form,register);
  const email=signedIn();
  if(email&&email!==previousSession){
    mergeGuestHistory(email);
    mergeGuestFavorites(email);
    const pendingFeedback=localStorage.getItem('hgPendingFeedbackDisease');
    if(pendingFeedback){
      localStorage.removeItem('hgPendingFeedbackDisease');
      go('feedback',pendingFeedback);
      return;
    }
    if(register){
      localStorage.removeItem('hgPendingCommentDisease');
      go('home');
      return;
    }
    const pendingDisease=localStorage.getItem('hgPendingCommentDisease');
    if(pendingDisease){
      localStorage.removeItem('hgPendingCommentDisease');
      go('detail',pendingDisease);
    }
  }
};
function toggleFavorite(id){
  const ids=favoriteIds();
  updateFavorites(ids.includes(id)?ids.filter(item=>item!==id):ids.concat(id));
  render();
}
function commentItems(diseaseId){
  const all=featureRead('hgComments',{});
  return all[diseaseId]||[];
}
function commentSection(diseaseId){
  const comments=commentItems(diseaseId);
  const form=signedIn()
    ?`<form class="form comment-form" onsubmit="submitComment(event,'${featureEscape(diseaseId)}')"><label>${tx('မှတ်ချက်ရေးရန်','Write a comment')}<textarea name="message" rows="4" minlength="2" maxlength="1200" required></textarea></label><button class="btn" type="submit">${tx('မှတ်ချက်ပေးရန်','Post comment')}</button></form>`
    :`<div class="comment-login"><p>${tx('မှတ်ချက်ပေးရန် အကောင့်ဝင်ပါ။','Log in to post a comment.')}</p><button class="btn" onclick="requireCommentLogin('${featureEscape(diseaseId)}')">${t('login')}</button></div>`;
  const entries=comments.map(item=>{
    const user=featureRead('hgUsers',[]).find(account=>account.email===item.email);
    const author=user?.name||tx('အသုံးပြုသူ','User');
    return `<article class="comment-item"><div class="comment-heading"><b>${featureEscape(author)}</b><small>${featureEscape(new Date(item.createdAt).toLocaleString())}</small></div><p>${featureEscape(item.message)}</p>${signedIn()===item.email?`<button class="btn outline small" onclick="deleteComment('${featureEscape(diseaseId)}','${featureEscape(item.id)}')">${tx('ဖျက်ရန်','Delete')}</button>`:''}</article>`;
  }).join('');
  return `<details class="content-block comments" id="comments"><summary>${tx('မှတ်ချက်များ','Comments')} (${comments.length}) · ${tx('ရေးရန်','Write')}</summary>${form}<div class="comment-list">${entries||`<p class="muted">${tx('မှတ်ချက်မရှိသေးပါ။','No comments yet.')}</p>`}</div></details>`;
}
function requireFeedbackLogin(diseaseId){
  if(signedIn())return;
  localStorage.setItem('hgPendingFeedbackDisease',diseaseId);
  go('login');
}
function requireCommentLogin(diseaseId){
  if(signedIn())return;
  localStorage.setItem('hgPendingCommentDisease',diseaseId);
  go('login');
}
function submitComment(event,diseaseId){
  event.preventDefault();
  if(!signedIn()){requireCommentLogin(diseaseId);return}
  const message=String(new FormData(event.currentTarget).get('message')||'').trim();
  if(message.length<2)return;
  const all=featureRead('hgComments',{});
  const comments=all[diseaseId]||[];
  comments.unshift({id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,email:signedIn(),message,createdAt:new Date().toISOString()});
  all[diseaseId]=comments;
  featureSave('hgComments',all);
  render();
}
function deleteComment(diseaseId,commentId){
  const all=featureRead('hgComments',{});
  const comments=all[diseaseId]||[];
  const target=comments.find(item=>item.id===commentId);
  if(!target||target.email!==signedIn())return;
  all[diseaseId]=comments.filter(item=>item.id!==commentId);
  featureSave('hgComments',all);
  render();
}

const originalDetail=detail;
const originalAgeGuidance=ageGuidance;
ageGuidance=function(record,group){
  const key=['young','middle','older'][group];
  const saved=diseaseAgeGuidance[record[0]]?.[key]?.[lang];
  return saved?featureEscape(saved).replace(/\r?\n/g,'<br>'):originalAgeGuidance(record,group);
};
detail=function(){
  const record=diseases.find(item=>item[0]===selected);
  if(!record)return originalDetail();
  recordDiseaseView(record[0]);
  if(!healthSources[record[0]])healthSources[record[0]]=['',''];
  const saved=favoriteIds().includes(record[0]);
  const textIndexes=[1,2,3,4,5,6,7,8,9,10],originalText=textIndexes.map(index=>record[index]);
  const originalSource=healthSources[record[0]];
  record.forEach((value,index)=>{if(textIndexes.includes(index))record[index]=featureEscape(value)});
  healthSources[record[0]]=[featureEscape(originalSource[0]),featureEscape(originalSource[1])];
  let markup;
  try{markup=originalDetail()}finally{
    textIndexes.forEach((index,position)=>record[index]=originalText[position]);
    healthSources[record[0]]=originalSource;
  }
  if(!originalSource[0]||!originalSource[1])markup=markup.replace(/<p><a style="color:var\(--teal\);font-weight:700" href="[^"]*" target="_blank" rel="noopener">[\s\S]*?<\/a><\/p>/,`<p class="muted">${tx('ရင်းမြစ်မသတ်မှတ်ရသေးပါ။','No reference source added yet.')}</p>`);
  return markup
    .replace('<section class="content-block"><h2>01 ·',`<div class="detail-tools"><button class="btn ${saved?'soft':'outline'} small" onclick="toggleFavorite('${featureEscape(record[0])}')">${saved?'♥ '+tx('သိမ်းထားသည်မှ ဖယ်ရန်','Remove saved disease'):'♡ '+tx('ရောဂါသိမ်းရန်','Save disease')}</button><button class="btn soft small" type="button" onclick="${signedIn()?`go('feedback','${featureEscape(record[0])}')`:`requireFeedbackLogin('${featureEscape(record[0])}')`}">${tx('အကြံပြုချက်ပေးရန်','Send feedback')}</button></div><section class="content-block"><h2>01 ·`)
    .replace('</section><section class="content-block"><h2>04 ·',`<p class="general-guidance">${featureEscape(generalGuidance[lang].join(' '))}</p></section><section class="content-block"><h2>04 ·`)
    .replace('</main>',`${commentSection(record[0])}</main>`)
    .replace(/<section class="content-block"><h2>07 · [\s\S]*?<\/section>/,originalSource[0]&&originalSource[1]?'$&':'')
    .replace('<div class="disclaimer">',managedNotes[record[0]]?`<section class="content-block disease-note"><h2>${tx('မှတ်ချက်','Note')}</h2><p>${featureEscape(managedNotes[record[0]]).replace(/\r?\n/g,'<br>')}</p></section><div class="disclaimer">`:'<div class="disclaimer">')
    .replace(/<div class="disclaimer">[\s\S]*?<\/div>/,'');
};

const originalRenderDiseases=renderDiseases;
renderDiseases=function(){
  const grid=document.getElementById('dgrid');
  if(!grid)return originalRenderDiseases();
  const query=(document.getElementById('dsearch')?.value||'').trim().toLowerCase();
  const matches=diseases.filter(record=>{
    const category=diseaseCategories[record[0]]||defaultDiseaseCategory(record[0]);
    return (!query||(record[1]+' '+record[2]).toLowerCase().includes(query))&&
      (filter==='all'||category===filter);
  });
  grid.innerHTML=matches.length?matches.map(record=>{
    const saved=favoriteIds().includes(record[0]);
    return `<article class="disease-card" onclick="go('detail','${featureEscape(record[0])}')"><div class="disease-top"><span class="disease-icon">${featureEscape(record[3])}</span><button class="favorite-toggle" aria-label="${saved?'Remove saved disease':'Save disease'}" onclick="event.stopPropagation();toggleFavorite('${featureEscape(record[0])}')">${saved?'♥':'♡'}</button><span class="tag">${featureEscape(featureCategoryName(diseaseCategories[record[0]]||defaultDiseaseCategory(record[0])))}</span></div><h3>${featureEscape(title(record))} <span class="arrow">↗</span></h3><p>${featureEscape(lang==='my'?record[2]:record[1])}</p></article>`;
  }).join(''):`<div class="empty">${tx('ရှာဖွေမှုနှင့် ကိုက်ညီသောအကြောင်းအရာ မတွေ့ပါ။','No matching topics found.')}</div>`;
};
function defaultDiseaseCategory(id){
  if(['tb','dengue','malaria','hep_b','hep_c'].includes(id))return 'infectious';
  if(['diabetes','hypertension','heart','kidney','asthma','copd','hypothyroidism','arthritis','osteoporosis'].includes(id))return 'chronic';
  return 'other';
}
const originalHome=home;
home=function(){
  const markup=originalHome();
  const buttons=`<div class="filters">${[{id:'all',my:'အားလုံး',en:'All'},...categories].map(item=>`<button class="filter ${filter===item.id?'active':''}" onclick="setFilter('${featureEscape(item.id)}')">${featureEscape(item.id==='all'?t('all'):tx(item.my,item.en))}</button>`).join('')}</div>`;
  return markup.replace(/<div class="filters">[\s\S]*?<\/div>/,buttons);
};
function diseasesPage(){
  const buttons=`<div class="filters">${[{id:'all',my:'အားလုံး',en:'All'},...categories].map(item=>`<button class="filter ${filter===item.id?'active':''}" onclick="setFilter('${featureEscape(item.id)}')">${featureEscape(item.id==='all'?t('all'):tx(item.my,item.en))}</button>`).join('')}</div>`;
  return `<main class="page" id="diseases"><div class="wrap"><div class="section-head"><div><div class="eyebrow">${tx('ရောဂါအချက်အလက်များ','DISEASE INFORMATION')}</div><h1>${t('browse')}</h1><p>${tx('ရောဂါအမည်ဖြင့် ရှာဖွေပြီး ကျန်းမာရေးအချက်အလက်များကို ဖတ်ရှုပါ။','Search by disease name and read health information.')}</p></div><div class="searchbox"><input id="dsearch" placeholder="${t('search')}" oninput="renderDiseases()"><button class="btn small" onclick="renderDiseases()">${tx('ရှာရန်','Search')}</button></div></div>${buttons}<div class="grid" id="dgrid"></div></div></main>`;
}
function aboutPage(){
  return `<main class="page" id="about"><div class="wrap"><div class="eyebrow">HEALTHGUIDE</div><h1>${tx('ကျန်းမာရေးလမ်းညွှန်အကြောင်း','About HealthGuide Myanmar')}</h1><div class="feature"><p>${tx('ယုံကြည်စိတ်ချရသော ကျန်းမာရေးပညာပေးနှင့် ပြည်တွင်းကျန်းမာရေးဝန်ဆောင်မှုများကို လက်လှမ်းမီစေရန် ရည်ရွယ်ထားပါသည်။','HealthGuide Myanmar aims to make health education and local care information easier to access.')}</p><p>${tx('ဤအချက်အလက်များသည် ပညာပေးရည်ရွယ်ချက်အတွက်သာဖြစ်ပြီး ဆရာဝန်၏ ရောဂါရှာဖွေမှု သို့မဟုတ် ကုသမှုကို အစားမထိုးပါ။','This information is for educational purposes and does not replace diagnosis or treatment from a healthcare professional.')}</p></div></div></main>`;
}

function userNav(){
  const email=signedIn();
  if(window.adminPortal){
    return `<div class="topline"><div class="wrap"><span>HEALTHGUIDE · ${tx('စီမံခန့်ခွဲရေး','ADMINISTRATION')}</span><span>${featureEscape(email)}</span></div></div><header class="nav"><div class="wrap navin"><a class="brand" href="#admin"><span class="logo">✚</span>HealthGuide <span class="admin-brand-tag">ADMIN</span></a><nav class="links" id="links"><a href="#admin">${tx('စီမံခန့်ခွဲမှု','Dashboard')}</a><a href="index.html">${tx('အသုံးပြုသူဝဘ်ဆိုဒ်','User website')} ↗</a></nav><div class="actions"><button class="btn outline small" onclick="signOut()">${tx('ထွက်ရန်','Log out')}</button><button class="btn small" onclick="toggleLang()">${lang==='my'?'English':'မြန်မာ'}</button><button class="btn soft small mobile-menu" onclick="document.getElementById('links').classList.toggle('open')">☰</button></div></div></header>`;
  }
  return `<div class="topline"><div class="wrap"><span>${tx('မြန်မာနိုင်ငံအတွက် ကျန်းမာရေးပညာပေးပလက်ဖောင်း','Health education for communities across Myanmar')}</span><span>◉ ${email?featureEscape(email):tx('အသုံးပြုသူ','Guest')}</span></div></div><header class="nav"><div class="wrap navin"><a class="brand" href="#home"><span class="logo">✚</span>${t('brand')}</a><nav class="links" id="links"><a href="#home">${tx('ပင်မ','Home')}</a><a href="#diseases">${tx('ရောဂါများ','Diseases')}</a><a href="#history">${tx('မှတ်တမ်း','My Activity')}</a><a href="#map">${tx('ဆေးရုံရှာရန်','Find care')}</a><a href="#about">${tx('အကြောင်း','About')}</a></nav><div class="actions">${email?`<button class="btn outline small" onclick="signOut()">${tx('ထွက်ရန်','Log out')}</button>`:`<button class="btn outline small login-link" onclick="go('login')">${tx('ဝင်ရန်','Log in')}</button><button class="btn small" onclick="go('register')">${tx('အကောင့်ဖွင့်','Register')}</button>`}<button class="btn small" onclick="toggleLang()">${lang==='my'?'English':'မြန်မာ'}</button><button class="btn soft small mobile-menu" onclick="document.getElementById('links').classList.toggle('open')">☰</button></div></div></header>`;
}
function signOut(){localStorage.removeItem('hgSession');go(window.adminPortal?'login':'home')}

function favoritePage(){
  if(!signedIn())return `<main class="page"><div class="wrap"><div class="feature"><h1>${tx('အကောင့်ဝင်ရန် လိုအပ်သည်','Sign in required')}</h1><p>${tx('သိမ်းထားသောရောဂါစာရင်းကို ကြည့်ရန် အကောင့်ဝင်ပါ။','Log in to view your saved conditions.')}</p><button class="btn" onclick="go('login')">${t('login')}</button></div></div></main>`;
  const ids=favoriteIds(),records=diseases.filter(item=>ids.includes(item[0]));
  return `<main class="page"><div class="wrap"><div class="eyebrow">${tx('ကိုယ်ပိုင်စာရင်း','YOUR SAVED LIST')}</div><h1>${tx('သိမ်းထားသောရောဂါများ','Saved conditions')}</h1><div class="grid">${records.length?records.map(item=>`<article class="disease-card" onclick="go('detail','${featureEscape(item[0])}')"><div class="disease-top"><span class="disease-icon">${featureEscape(item[3])}</span><button class="favorite-toggle" onclick="event.stopPropagation();toggleFavorite('${featureEscape(item[0])}')">♥</button></div><h3>${featureEscape(title(item))} <span class="arrow">↗</span></h3><p>${featureEscape(lang==='my'?item[2]:item[1])}</p></article>`).join(''):`<div class="empty">${tx('ရောဂါ မသိမ်းရသေးပါ။ ရောဂါစာမျက်နှာမှ သိမ်းဆည်းနိုင်သည်။','No saved conditions yet. Save one from its detail page.')}</div>`}</div></div></main>`;
}
function historyPage(){
  if(!signedIn())return `<main class="page"><div class="wrap"><div class="feature"><h1>${tx('အကောင့်ဝင်ရန် လိုအပ်သည်','Sign in required')}</h1><p>${tx('ကြည့်ရှုမှုမှတ်တမ်း၊ သိမ်းထားသောရောဂါများနှင့် ပေးပို့ထားသော အကြံပြုချက်များကို ကြည့်ရန် အကောင့်ဝင်ပါ။','Log in to view your history, saved diseases, and submitted feedback.')}</p><button class="btn" onclick="go('login')">${t('login')}</button></div></div></main>`;
  const records=historyIds().map(item=>({...item,disease:diseases.find(record=>record[0]===item.id)})).filter(item=>item.disease);
  const favorites=diseases.filter(item=>favoriteIds().includes(item[0]));
  const myFeedback=featureRead('hgFeedback',[]).filter(item=>item.email===signedIn());
  const historyCards=records.length?records.map(item=>`<article class="disease-card" onclick="go('detail','${featureEscape(item.id)}')"><div class="disease-top"><span class="disease-icon">${featureEscape(item.disease[3])}</span><span class="tag">${featureEscape(new Date(item.viewedAt).toLocaleDateString())}</span></div><h3>${featureEscape(title(item.disease))} <span class="arrow">↗</span></h3><p>${featureEscape(lang==='my'?item.disease[2]:item.disease[1])}</p></article>`).join(''):`<div class="empty">${tx('ကြည့်ရှုမှုမှတ်တမ်း မရှိသေးပါ။','No viewed diseases yet.')}</div>`;
  const favoriteCards=favorites.length?favorites.map(item=>`<article class="disease-card" onclick="go('detail','${featureEscape(item[0])}')"><div class="disease-top"><span class="disease-icon">${featureEscape(item[3])}</span><button class="favorite-toggle" onclick="event.stopPropagation();toggleFavorite('${featureEscape(item[0])}')">♥</button></div><h3>${featureEscape(title(item))} <span class="arrow">↗</span></h3><p>${featureEscape(lang==='my'?item[2]:item[1])}</p></article>`).join(''):`<div class="empty">${tx('ရောဂါ မသိမ်းရသေးပါ။','No diseases saved yet.')}</div>`;
  const feedbackCards=myFeedback.length?myFeedback.map(item=>`<article class="feedback-record"><div class="feedback-meta"><b>${featureEscape(({suggestion:tx('အကြံပြုချက်','Suggestion'),correction:tx('အချက်အလက်ပြင်ဆင်ရန်','Correction'),experience:tx('အတွေ့အကြုံ','Experience')})[item.type]||item.type)}</b><small>${featureEscape(new Date(item.createdAt).toLocaleString())}</small></div><p><b>${tx('ရောဂါအမည်','Disease name')}:</b> ${featureEscape(feedbackDiseaseName(item))}</p><p>${featureEscape(item.message)}</p></article>`).join(''):`<div class="empty">${tx('ပေးပို့ထားသော အကြံပြုချက်မရှိသေးပါ။','No feedback submitted yet.')}</div>`;
  return `<main class="page"><div class="wrap"><div class="eyebrow">${tx('ကိုယ်ပိုင်မှတ်တမ်း','YOUR ACTIVITY')}</div><h1>${tx('ကျွန်ုပ်၏လုပ်ဆောင်မှုများ','My activity')}</h1><section class="content-block activity-section" id="view-history"><h2>${tx('ကြည့်ရှုခဲ့သောရောဂါများ','Recently viewed diseases')} (${records.length})</h2><div class="grid">${historyCards}</div></section><section class="content-block activity-section" id="favorites"><h2>${tx('သိမ်းထားသောရောဂါများ','Saved diseases')} (${favorites.length})</h2><div class="grid">${favoriteCards}</div></section><section class="content-block activity-section" id="my-feedback"><h2>${tx('ပေးပို့ထားသော Feedback','My submitted feedback')} (${myFeedback.length})</h2><div class="comment-list">${feedbackCards}</div></section></div></main>`;
}
function feedbackPage(){
  if(!signedIn()){
    if(feedbackDiseaseId)localStorage.setItem('hgPendingFeedbackDisease',feedbackDiseaseId);
    return `<main class="page"><div class="wrap"><div class="feature"><h1>${tx('အကောင့်ဝင်ရန် လိုအပ်သည်','Sign in required')}</h1><p>${tx('အကြံပြုချက်ပေးရန် အကောင့်ဝင်ပါ။','Log in before submitting feedback.')}</p><button class="btn" onclick="go('login')">${t('login')}</button></div></div></main>`;
  }
  const selectedDisease=diseases.find(record=>record[0]===feedbackDiseaseId);
  if(!selectedDisease){
    return `<main class="page"><div class="wrap"><div class="feature"><h1>${tx('ရောဂါမရွေးထားပါ','No disease selected')}</h1><p>${tx('ရောဂါစာမျက်နှာမှ အကြံပြုချက်ပေးရန် ခလုတ်ကို နှိပ်ပါ။','Open a disease page and use its feedback button.')}</p><button class="btn" onclick="go('diseases')">${tx('ရောဂါများသို့သွားရန်','Browse diseases')}</button></div></div></main>`;
  }
  feedbackDiseaseId=selectedDisease[0];
  return `<main class="page"><div class="wrap"><div class="form-wrap"><h1>${tx('အကြံပြုချက်ပေးရန်','Send feedback')}</h1><p>${tx('အတွေ့အကြုံ သို့မဟုတ် အမှားအယွင်းကို မျှဝေပေးပါ။','Share an experience or report an issue.')}</p><form class="form" onsubmit="submitFeedback(event)"><input type="hidden" name="diseaseId" value="${featureEscape(selectedDisease[0])}"><label>${tx('အမျိုးအစား','Type')}<select name="type" required><option value="suggestion">${tx('အကြံပြုချက်','Suggestion')}</option><option value="correction">${tx('အချက်အလက်ပြင်ဆင်ရန်','Correction')}</option><option value="experience">${tx('အတွေ့အကြုံ','Experience')}</option></select></label><label>${tx('ရောဂါအမည်','Disease name')}<input value="${featureEscape(title(selectedDisease))}" readonly></label><label>${tx('အကြောင်းအရာ','Message')}<textarea name="message" rows="5" minlength="5" maxlength="2000" required></textarea></label><button class="btn" type="submit">${tx('ပေးပို့ရန်','Submit feedback')}</button></form></div></div></main>`;
}
function feedbackDiseaseName(item){
  const savedName=item[lang==='my'?'diseaseNameMy':'diseaseNameEn']||item.diseaseName;
  if(savedName)return savedName;
  const disease=diseases.find(record=>record[0]===item.diseaseId);
  return disease?title(disease):item.diseaseId?tx('ရောဂါအချက်အလက် မရှိတော့ပါ','Disease no longer available'):tx('မရွေးထားပါ','Not selected');
}
function submitFeedback(event){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  const diseaseId=String(form.get('diseaseId')||'');
  const disease=diseases.find(record=>record[0]===diseaseId);
  if(!disease){
    alert(tx('ရောဂါအမည်တစ်ခုကို ရွေးချယ်ပါ။','Select a disease name.'));
    return;
  }
  feedbackItems=featureRead('hgFeedback',[]);
  feedbackItems.unshift({id:Date.now().toString(),email:signedIn(),type:String(form.get('type')),diseaseId,diseaseName:title(disease),diseaseNameMy:disease[1],diseaseNameEn:disease[2],message:String(form.get('message')).trim(),createdAt:new Date().toISOString()});
  featureSave('hgFeedback',feedbackItems);
  feedbackDiseaseId='';
  alert(tx('အကြံပြုချက်ကို သိမ်းဆည်းပြီးပါပြီ။','Feedback saved.'));
  go('detail',diseaseId);
}

function sectionButton(id,label){
  return `<button class="admin-nav-button ${adminSection===id?'active':''}" onclick="setAdminSection('${id}')">${label}</button>`;
}
function setAdminSection(id){if(!isAdmin()){page='home';location.hash='home';render();return}adminSection=id;render()}
function adminPage(){
  if(!isAdmin())return `<main class="page"><div class="wrap"><h1>${tx('Admin Dashboard ဝင်ခွင့်မရှိပါ','Admin access denied')}</h1></div></main>`;
  const links=[['overview',tx('အနှစ်ချုပ်','Overview')],['categories',tx('ရောဂါအမျိုးအစားများ','Categories')],['diseases',tx('ရောဂါအချက်အလက်များ','Disease information')],['guidance',tx('ဆောင်ရန်၊ ရှောင်ရန်နှင့် လမ်းညွှန်ချက်များ','Advice & guidance')],['sources',tx('အချက်အလက်ရင်းမြစ်များ','Information sources')],['users',tx('အသုံးပြုသူများ','Users')],['activity',tx('အသုံးပြုသူမှတ်တမ်း','User activity history')]];
  const menu=`<nav class="admin-sidebar" aria-label="Admin Dashboard sections">${links.map(([id,label])=>sectionButton(id,label)).join('')}</nav>`;
  const content=adminSection==='activity'?userActivityManager():adminSection==='categories'?categoryManager():adminSection==='diseases'?diseaseManager():adminSection==='guidance'?guidanceManager():adminSection==='sources'?sourceManager():adminSection==='feedback'?feedbackManager():adminSection==='users'?userManager():adminOverview();
  return `<main class="page admin-page"><div class="wrap"><div class="eyebrow">HEALTHGUIDE</div><h1>Admin Dashboard</h1><p class="muted">${tx('အချက်အလက်စီမံခန့်ခွဲမှု','Manage health information')}</p><div class="admin-layout">${menu}<section class="admin-content">${content}</section></div><div class="sample-note">${tx('အသုံးပြုသူမှတ်တမ်းနှင့် feedback ကို Supabase database မှ RLS ဖြင့် ကာကွယ်ထားသည်။ Content editing အချို့က browser ထဲတွင်သာ သိမ်းဆည်းနေသေးသည်။','User activity and feedback use Supabase RLS. Some content editing still remains browser-local.')}</div></div></main>`;
}
function adminOverview(){
  return `<div class="admin-stats"><button type="button" class="admin-card admin-card-button" onclick="setAdminSection('diseases')"><strong>${diseases.length}</strong><small>${tx('ရောဂါအချက်အလက်များ','Disease records')}</small></button><button type="button" class="admin-card admin-card-button" onclick="setAdminSection('categories')"><strong>${categories.length}</strong><small>${tx('ရောဂါအမျိုးအစားများ','Categories')}</small></button><button type="button" class="admin-card admin-card-button" onclick="setAdminSection('feedback')"><strong>${featureRead('hgFeedback',[]).length}</strong><small>${tx('Feedback များ','Feedback')}</small></button><button type="button" class="admin-card admin-card-button" onclick="setAdminSection('users')"><strong>${featureRead('hgUsers',[]).length}</strong><small>${tx('အသုံးပြုသူများ','Users')}</small></button></div><section class="content-block admin-welcome"><h2>${tx('စီမံရန် ဘယ်ဘက် menu မှ အပိုင်းတစ်ခုရွေးပါ၊ သို့မဟုတ် အပေါ်ရှိ ကတ်ကိုနှိပ်ပါ။','Choose a section from the menu or select a summary card above.')}</h2></section>`;
}
function userManager(){
  const users=featureRead('hgUsers',[]);
  if(window.hgSupabaseReady)return `<section class="content-block"><h2>${tx('အသုံးပြုသူများ','Users')}</h2><div id="adminUserRows" class="admin-records"><p class="empty">${tx('အသုံးပြုသူများ ဖတ်နေသည်…','Loading users…')}</p></div></section>`;
  return `<section class="content-block"><h2>${tx('အသုံးပြုသူများ','Users')} (${users.length})</h2><div class="admin-records">${users.length?users.map(user=>`<article class="admin-record"><div><b>${featureEscape(user.name||tx('အမည်မဖော်ပြထားပါ','Name not provided'))}</b><small>${featureEscape(user.email)}</small></div></article>`).join(''):`<p class="empty">${tx('အသုံးပြုသူမရှိသေးပါ။','No users have registered yet.')}</p>`}</div></section>`;
}
function categoryManager(){
  return `<section class="content-block"><h2>${tx('အမျိုးအစားအသစ်ထည့်ရန်','Add a category')}</h2><form class="admin-form" onsubmit="saveCategory(event)"><label>${tx('မြန်မာအမည်','Myanmar name')}<input name="my" required maxlength="80"></label><label>${tx('English name','English name')}<input name="en" required maxlength="80"></label><button class="btn" type="submit">${tx('ထည့်ရန်','Add')}</button></form></section><section class="content-block"><h2>${tx('ရှိပြီးသားအမျိုးအစားများ','Categories')}</h2><div class="admin-records">${categories.map(item=>`<article class="admin-record"><div><b>${featureEscape(item.my)}</b><small>${featureEscape(item.en)}</small></div><button class="btn outline small" onclick="removeCategory('${featureEscape(item.id)}')">${tx('ဖျက်ရန်','Delete')}</button></article>`).join('')||`<p class="empty">${tx('အမျိုးအစားမရှိပါ။','No categories yet.')}</p>`}</div></section>`;
}
function saveCategory(event){
  event.preventDefault();
  const fd=new FormData(event.currentTarget),my=String(fd.get('my')).trim(),en=String(fd.get('en')).trim();
  if(!my||!en)return;
  let id=en.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'category';
  const base=id;let suffix=2;while(categories.some(item=>item.id===id))id=`${base}-${suffix++}`;
  categories.push({id,my,en});featureSave('hgCategories',categories);render();
}
function removeCategory(id){
  if(categories.length<=1){alert(tx('အမျိုးအစားအနည်းဆုံးတစ်ခု ထားရှိရပါမည်။','At least one category is required.'));return}
  categories=categories.filter(item=>item.id!==id);
  Object.keys(diseaseCategories).forEach(key=>{if(diseaseCategories[key]===id)delete diseaseCategories[key]});
  featureSave('hgCategories',categories);featureSave('hgDiseaseCategories',diseaseCategories);render();
}
function diseaseManager(){
  const records=diseases.map(record=>`<article class="admin-record"><div><b>${featureEscape(title(record))}</b><small>${featureEscape(featureCategoryName(diseaseCategories[record[0]]||defaultDiseaseCategory(record[0])))}</small></div><div class="record-actions"><button class="btn soft small" onclick="editDisease('${featureEscape(record[0])}')">${tx('ပြင်ရန်','Edit')}</button><button class="btn outline small" onclick="removeDisease('${featureEscape(record[0])}')">${tx('ဖျက်ရန်','Delete')}</button></div></article>`).join('');
  return `<details class="content-block admin-editor"><summary id="diseaseFormTitle">${tx('ရောဂါအသစ်ထည့်ရန်','Add disease')}</summary><p class="muted">${tx('ရှိပြီးသားရောဂါမှတ်တမ်းများတွင် အသုံးပြုထားသော အချက်အလက်ပုံစံအတိုင်း ဖြည့်ပါ။ ဤရောဂါအတွက် အတည်ပြုထားသော အချက်အလက်များကိုသာ ထည့်ပါ။','Use the same fields as existing disease records and enter only verified information for this disease.')}</p>${diseaseForm()}</details><section class="content-block"><h2>${tx('ရောဂါအချက်အလက်များ','Disease records')}</h2><div class="admin-records">${records||`<p class="empty">${tx('ရောဂါမရှိပါ။','No disease records.')}</p>`}</div></section>`;
}
function diseaseForm(record){
  const item=record||['','','','🩺','','','','','','',''];
  const ageAdvice=diseaseAgeGuidance[item[0]]||{};
  const ageFields=(group,label)=>`<div class="age-guidance-fields"><h3>${label}</h3><div class="form-columns"><label>${tx('မြန်မာဘာသာ','Myanmar')}<textarea name="age_${group}_my" lang="my" dir="ltr" rows="2" oninput="autoTranslateAdmin(this,'[name=age_${group}_en]')">${featureEscape(ageAdvice[group]?.my||'')}</textarea></label><label>English<textarea name="age_${group}_en" lang="en" dir="ltr" spellcheck="true" rows="2">${featureEscape(ageAdvice[group]?.en||'')}</textarea></label></div></div>`;
  return `<form class="admin-form disease-form" onsubmit="saveDisease(event)"><input type="hidden" name="originalId" value="${featureEscape(record?record[0]:'')}"><div class="form-columns"><label>ID (English letters)<input name="id" required pattern="[a-z0-9_-]+" maxlength="40" value="${featureEscape(item[0])}" ${record?'readonly':''}></label><label>${tx('အမျိုးအစား','Category')}<select name="category" required>${categories.map(category=>`<option value="${featureEscape(category.id)}" ${(diseaseCategories[item[0]]||defaultDiseaseCategory(item[0]))===category.id?'selected':''}>${featureEscape(tx(category.my,category.en))}</option>`).join('')}</select></label><label>${tx('မြန်မာအမည်','Myanmar name')}<input name="my" required maxlength="100" value="${featureEscape(item[1])}"></label><label>English name<input name="en" required maxlength="100" value="${featureEscape(item[2])}"></label><label>${tx('သင်္ကေတ','Icon')}<input name="icon" maxlength="8" value="${featureEscape(item[3])}"></label></div><label>${tx('ရောဂါအကြောင်း','Overview')}<textarea name="overview" rows="3" required maxlength="1500">${featureEscape(item[4])}</textarea></label><label>${tx('ရောဂါအကြောင်း: အကြောင်းရင်းနှင့် လက္ခဏာ','Disease details: Causes and symptoms')}<textarea name="causes" rows="3" required maxlength="1500">${featureEscape(item[5])}</textarea></label><section class="content-block"><h3>${tx('အသက်အုပ်စုအလိုက် လမ်းညွှန်','Age-group guidance')}</h3>${ageFields('young',tx('အသက် ၁၈–၃၉ နှစ်','Ages 18–39'))}${ageFields('middle',tx('အသက် ၄၀–၅၉ နှစ်','Ages 40–59'))}${ageFields('older',tx('အသက် ၆၀ နှစ်နှင့်အထက်','Ages 60+'))}</section><div class="form-columns"><label>${tx('စားသင့်သောအစားအစာများ (emoji|မြန်မာ|English|ရောဂါအလိုက်မှတ်ချက်မြန်မာ|မှတ်ချက်English; တစ်ကြောင်းတစ်မျိုး)','Foods to eat (emoji|Myanmar|English|condition-specific Myanmar note|English note; one item per line)')}<textarea name="goodFoods" rows="5" placeholder="🥬|မြန်မာအမည်|English name|ရောဂါနှင့်သက်ဆိုင်သော အကြောင်းပြချက်|Reason for this disease&#10;🍊|မြန်မာအမည်|English name|ဤရောဂါအတွက် ကိုယ်ပိုင်မှတ်ချက်|Disease-specific note&#10;🍚|မြန်မာအမည်|English name|အတည်ပြုထားသော မှတ်ချက်|Verified note">${featureEscape(item[9])}</textarea></label><label>${tx('လျှော့စားသင့်သောအစားအစာများ (emoji|မြန်မာ|English|ရောဂါအလိုက်မှတ်ချက်မြန်မာ|မှတ်ချက်English; တစ်ကြောင်းတစ်မျိုး)','Foods to limit (emoji|Myanmar|English|condition-specific Myanmar note|English note; one item per line)')}<textarea name="limitFoods" rows="5" placeholder="🥤|မြန်မာအမည်|English name|ရောဂါအလိုက် ဘာကြောင့်လျှော့သင့်ကြောင်း|Why it should be limited for this condition&#10;🍰|မြန်မာအမည်|English name|သက်ဆိုင်ရာ ကျန်းမာရေးအကြောင်းပြချက်|Relevant health reason&#10;🍟|မြန်မာအမည်|English name|အတည်ပြုထားသော မှတ်ချက်|Verified note">${featureEscape(item[10])}</textarea></label></div><p class="muted">${tx('တစ်မျိုးကို တစ်ကြောင်းစီရေးပြီး အစားအစာတစ်ခုစီအတွက် ရောဂါနှင့်သက်ဆိုင်သော မှတ်ချက်ထည့်ပါ။ မသေချာလျှင် ကျန်းမာရေးအကြောင်းပြချက် မတီထွင်ဘဲ အလွတ်ထားပါ။','Enter one food per line. Add the condition-specific reason after the English name; leave it blank if unsure.')}</p><label>${tx('နေထိုင်မှုပုံစံ အကြံပြုချက်များ','Lifestyle recommendations')}<textarea name="life" rows="3" maxlength="1500">${featureEscape(item[8])}</textarea></label><label>${tx('ကိုးကားရန်အရင်းအမြစ်အမည်','Reference source name')}<input name="sourceName" maxlength="160" value="${featureEscape(managedSources[item[0]]?.name||healthSources[item[0]]?.[0]||'')}"></label><label>${tx('ကိုးကားရန် URL (https://)','Reference URL (https://)')}<input type="url" name="sourceUrl" value="${featureEscape(managedSources[item[0]]?.url||healthSources[item[0]]?.[1]||'')}"></label><button class="btn" type="submit">${tx(record?'ပြင်ဆင်ချက်သိမ်းရန်':'ရောဂါထည့်ရန်',record?'Save changes':'Add disease')}</button>${record?`<button class="btn outline" type="button" onclick="setAdminSection('diseases');render()">${tx('မလုပ်တော့ပါ','Cancel')}</button>`:''}</form>`;
}
function editDisease(id){
  const record=diseases.find(item=>item[0]===id);if(!record)return;
  const editor=document.querySelector('.admin-editor');
  const form=editor?.querySelector('.disease-form');
  if(editor&&form){
    editor.open=true;
    document.getElementById('diseaseFormTitle').textContent=tx('ရောဂါအချက်အလက်ပြင်ဆင်ရန်','Edit disease');
    form.outerHTML=diseaseForm(record);
    document.getElementById('diseaseFormTitle').scrollIntoView({behavior:'smooth'});
  }
}
function saveDisease(event){
  event.preventDefault();
  const fd=new FormData(event.currentTarget),id=String(fd.get('id')).trim(),originalId=String(fd.get('originalId')).trim();
  if(diseases.some(item=>item[0]===id&&item[0]!==originalId)){alert(tx('ဤ ID ကို အသုံးပြုပြီးပါပြီ။','That ID is already in use.'));return}
  const sourceName=String(fd.get('sourceName')||'').trim(),sourceUrl=String(fd.get('sourceUrl')||'').trim();
  if(sourceUrl&&!/^https:\/\/|^http:\/\//i.test(sourceUrl)){alert(tx('URL သည် http:// သို့မဟုတ် https:// ဖြင့် စရမည်။','Source URL must start with http:// or https://.'));return}
  const limitFoods=String(fd.get('limitFoods')||'').trim();
  const previousRecord=originalId?diseases.find(item=>item[0]===originalId):null;
  const record=[id,String(fd.get('my')).trim(),String(fd.get('en')).trim(),String(fd.get('icon')||'🩺').trim(),String(fd.get('overview')).trim(),String(fd.get('causes')).trim(),previousRecord?.[6]||'','',String(fd.get('life')).trim(),String(fd.get('goodFoods')).trim(),limitFoods];
  const nextAgeGuidance={};
  ['young','middle','older'].forEach(group=>{
    const my=String(fd.get(`age_${group}_my`)||'').trim(),en=String(fd.get(`age_${group}_en`)||'').trim();
    if(my||en)nextAgeGuidance[group]={my,en};
  });
  if(Object.keys(nextAgeGuidance).length)diseaseAgeGuidance[id]=nextAgeGuidance;else delete diseaseAgeGuidance[id];
  if(originalId){const index=diseases.findIndex(item=>item[0]===originalId);if(index>=0)diseases[index]=record}
  else diseases.push(record);
  diseaseCategories[id]=String(fd.get('category'));
  if(sourceName&&sourceUrl){managedSources[id]={name:sourceName,url:sourceUrl};healthSources[id]=[sourceName,sourceUrl]}else{delete managedSources[id];healthSources[id]=['','']}
  featureSave('hgManagedDiseases',diseases);featureSave('hgDiseaseCategories',diseaseCategories);featureSave('hgManagedSources',managedSources);featureSave('hgManagedNotes',managedNotes);featureSave('hgDiseaseAgeGuidance',diseaseAgeGuidance);
  removedDiseases=removedDiseases.filter(value=>value!==id);featureSave('hgRemovedDiseases',removedDiseases);
  render();
}
function removeDisease(id){
  if(!confirm(tx('ဤရောဂါအချက်အလက်ကို ဖျက်မည်လား?','Delete this disease record?')))return;
  const index=diseases.findIndex(item=>item[0]===id);if(index>=0)diseases.splice(index,1);
  removedDiseases.push(id);delete diseaseCategories[id];delete managedSources[id];delete managedNotes[id];delete diseaseAgeGuidance[id];delete healthSources[id];
  featureSave('hgManagedDiseases',diseases);featureSave('hgRemovedDiseases',Array.from(new Set(removedDiseases)));featureSave('hgDiseaseCategories',diseaseCategories);featureSave('hgManagedSources',managedSources);featureSave('hgManagedNotes',managedNotes);featureSave('hgDiseaseAgeGuidance',diseaseAgeGuidance);
  const all=featureRead('hgFavorites',{});Object.keys(all).forEach(email=>{all[email]=all[email].filter(value=>value!==id)});featureSave('hgFavorites',all);
  featureSave('hgGuestFavorites',featureRead('hgGuestFavorites',[]).filter(value=>value!==id));
  render();
}
function guidanceManager(){
  return `<section class="content-block"><h2>${tx('အထွေထွေကျန်းမာရေးလမ်းညွှန်ချက်','General health guidance')}</h2><form class="admin-form" onsubmit="saveGeneralGuidance(event)"><label>${tx('မြန်မာဘာသာ','Myanmar')}<textarea name="my" lang="my" dir="ltr" rows="5" required oninput="autoTranslateAdmin(this,'[name=en]')">${featureEscape(generalGuidance.my.join('\n'))}</textarea></label><label>English<textarea name="en" lang="en" dir="ltr" spellcheck="true" rows="5" required>${featureEscape(generalGuidance.en.join('\n'))}</textarea></label><p class="muted">${tx('မြန်မာစာရိုက်ပြီး ခဏစောင့်ပါ။ English အကွက်ထဲသို့ အလိုအလျောက် ဘာသာပြန်ဖြည့်ပေးမည်။','Type in Myanmar and wait briefly for automatic English translation.')}</p><button class="btn" type="submit">${tx('သိမ်းရန်','Save guidance')}</button></form></section><section class="content-block"><h2>${tx('ရောဂါအလိုက် ဆောင်ရန်/ရှောင်ရန်','Condition-specific do and avoid')}</h2><p>${tx('ရောဂါအချက်အလက်များအောက်ရှိ ရောဂါတစ်ခုချင်း၏ ပြင်ရန်ခလုတ်မှ ဆောင်ရန်၊ ရှောင်ရန်နှင့် နေထိုင်မှုပုံစံကို ပြင်ဆင်ပါ။','Edit each condition’s advice and lifestyle guidance from the disease records editor.')}</p><button class="btn soft" onclick="setAdminSection('diseases')">${tx('ရောဂါအချက်အလက်သို့သွားရန်','Go to disease records')}</button></section>`;
}
function saveGeneralGuidance(event){
  event.preventDefault();const fd=new FormData(event.currentTarget);
  generalGuidance={my:String(fd.get('my')).split('\n').map(item=>item.trim()).filter(Boolean),en:String(fd.get('en')).split('\n').map(item=>item.trim()).filter(Boolean)};
  featureSave('hgGeneralGuidance',generalGuidance);render();
}
function sourceManager(){
  const rows=diseases.map(record=>{
    const source=managedSources[record[0]]||healthSources[record[0]];
    return `<article class="admin-record"><div><b>${featureEscape(title(record))}</b><small>${source?`<a href="${featureEscape(source.url||source[1])}" target="_blank" rel="noopener">${featureEscape(source.name||source[0])}</a>`:tx('ရင်းမြစ်မထည့်ရသေးပါ','No source added')}</small></div><button class="btn soft small" onclick="setAdminSection('diseases');render();setTimeout(()=>editDisease('${featureEscape(record[0])}'),0)">${tx('ပြင်ရန်','Edit')}</button></article>`;
  }).join('');
  return `<section class="content-block"><h2>${tx('ကိုးကားရင်းမြစ်များ','Reference sources')}</h2><p>${tx('ရင်းမြစ်အမည်နှင့် URL ကို ရောဂါအချက်အလက် ပြင်ဆင်သည့် form မှ စီမံပါ။','Manage source names and URLs in the disease editor.')}</p><div class="admin-records">${rows}</div></section>`;
}
function feedbackManager(){
  feedbackItems=featureRead('hgFeedback',[]);
  if(window.hgSupabaseReady)return `<section class="content-block"><h2>${tx('အသုံးပြုသူအကြံပြုချက်များ','User feedback')}</h2><div id="adminFeedbackRows" class="admin-records"><p class="empty">${tx('အကြံပြုချက်များ ဖတ်နေသည်…','Loading feedback…')}</p></div></section>`;
  return `<section class="content-block"><h2>${tx('အသုံးပြုသူအကြံပြုချက်များ','User feedback')}</h2><div class="admin-records">${feedbackItems.length?feedbackItems.map(item=>`<article class="feedback-record"><div class="feedback-meta"><b>${featureEscape(item.email)}</b><small>${featureEscape(item.type)} · ${featureEscape(new Date(item.createdAt).toLocaleString())}</small></div><p><b>${tx('ရောဂါအမည်','Disease name')}:</b> ${featureEscape(feedbackDiseaseName(item))}</p><p>${featureEscape(item.message)}</p><button class="btn outline small" onclick="deleteFeedback('${featureEscape(item.id)}')">${tx('ဖျက်ရန်','Delete')}</button></article>`).join(''):`<p class="empty">${tx('Feedback မရရှိသေးပါ။','No feedback has been submitted.')}</p>`}</div></section>`;
}
function deleteFeedback(id){
  feedbackItems=featureRead('hgFeedback',[]).filter(item=>item.id!==id);
  featureSave('hgFeedback',feedbackItems);render();
}

const originalRender=render;
render=function(){
  if(window.adminPortal&&!isAdmin()&&page==='admin')page='login';
  if(page==='admin'&&!isAdmin()){page='home';location.hash='home'}
  if(page==='diseases'||page==='about'||page==='favorites'||page==='history'||page==='feedback'||page==='admin'){
    document.documentElement.lang=lang;
    const body=page==='diseases'?diseasesPage():page==='about'?aboutPage():page==='favorites'||page==='history'?historyPage():page==='feedback'?feedbackPage():adminPage();
    document.getElementById('app').innerHTML=userNav()+body+footer();
    if(page==='diseases')renderDiseases();
    if(page==='admin'&&adminSection==='activity'&&window.hgSupabaseReady)loadAdminActivity();
    if(page==='admin'&&adminSection==='feedback'&&window.hgSupabaseReady)loadAdminFeedback();
    if(page==='admin'&&adminSection==='users'&&window.hgSupabaseReady)loadAdminUsers();
    return;
  }
  const leafletTileLayer=page==='map'&&window.L?L.tileLayer:null;
  if(leafletTileLayer){
    L.tileLayer=function(url,options){
      const tileUrl=url.includes('tile.openstreetmap.org')
        ?'https://tile.openstreetmap.de/{z}/{x}/{y}.png'
        :url;
      const tileOptions=tileUrl===url?options:{...options,attribution:'© OpenStreetMap contributors'};
      return leafletTileLayer.call(L,tileUrl,tileOptions);
    };
  }
  try{originalRender()}finally{if(leafletTileLayer)L.tileLayer=leafletTileLayer}
  document.querySelectorAll('.links').forEach(element=>element.innerHTML=userNav().match(/<nav class="links" id="links">([\s\S]*?)<\/nav>/)[1]);
};
window.addEventListener('hashchange',()=>{
  const [route,diseaseId]=location.hash.slice(1).split('/');
  if(['diseases','about','favorites','history','feedback','admin'].includes(route)){
    page=route;
    feedbackDiseaseId=route==='feedback'?diseaseId||'':'';
    render();
  }else feedbackDiseaseId='';
});

const storedDiseases=featureRead('hgManagedDiseases',[]);
if(storedDiseases.length){
  const storedById=new Map(storedDiseases.map(item=>[item[0],item]));
  for(let index=diseases.length-1;index>=0;index--){
    const id=diseases[index][0];
    if(removedDiseases.includes(id))diseases.splice(index,1);
    else if(storedById.has(id)){diseases[index]=storedById.get(id);storedById.delete(id)}
  }
  storedById.forEach(item=>diseases.push(item));
}
Object.keys(managedSources).forEach(id=>{healthSources[id]=[managedSources[id].name,managedSources[id].url]});
const initialRoute=location.hash.slice(1).split('/');
if(window.adminPortal)page=isAdmin()?'admin':'login';


// Supabase-backed authentication and personal data.
const localSaveAuth=saveAuth;
async function setSupabaseUser(user){
  if(!user){localStorage.removeItem('hgSession');localStorage.removeItem('hgUserId');localStorage.removeItem('hgRole');return null}
  localStorage.setItem('hgSession',user.email||'');
  localStorage.setItem('hgUserId',user.id);
  const {data:profile,error}=await window.hgSupabase.from('profiles').select('role,display_name,email').eq('id',user.id).maybeSingle();
  if(error)throw error;
  if(!profile)throw new Error('Supabase profile is missing. Run supabase/schema.sql in SQL Editor.');
  localStorage.setItem('hgRole',profile.role||'user');
  return profile;
}
async function hydrateSupabaseUser(user){
  const [activityResult,favoriteResult,feedbackResult]=await Promise.all([
    window.hgSupabase.from('user_activity').select('event_type,disease_id,occurred_at').eq('user_id',user.id).eq('event_type','viewed_disease').order('occurred_at',{ascending:false}).limit(50),
    window.hgSupabase.from('favorites').select('disease_id').eq('user_id',user.id),
    window.hgSupabase.from('feedback').select('id,disease_id,feedback_type,message,created_at').eq('user_id',user.id).order('created_at',{ascending:false})
  ]);
  for(const result of [activityResult,favoriteResult,feedbackResult])if(result.error)throw result.error;
  const email=user.email||signedIn();
  const allHistory=featureRead('hgHistory',{});
  allHistory[email]=(activityResult.data||[]).map(item=>({id:item.disease_id,viewedAt:item.occurred_at}));
  featureSave('hgHistory',allHistory);
  const allFavorites=featureRead('hgFavorites',{});
  allFavorites[email]=(favoriteResult.data||[]).map(item=>item.disease_id);
  featureSave('hgFavorites',allFavorites);
  const cachedFeedback=(feedbackResult.data||[]).map(item=>({id:String(item.id),email,type:item.feedback_type,diseaseId:item.disease_id,message:item.message,createdAt:item.created_at}));
  featureSave('hgFeedback',cachedFeedback);
}
async function restoreSupabaseSession(){
  try{
    const {data,error}=await window.hgSupabase.auth.getSession();
    if(error)throw error;
    const user=data.session?.user||null;
    if(user){await setSupabaseUser(user);await hydrateSupabaseUser(user)}else setSupabaseUser(null);
    if(window.adminPortal)page=isAdmin()?'admin':'login';
    render();
  }catch(error){
    console.error('Supabase session restore failed:',error);
    document.getElementById('app').innerHTML=`<main class="page"><div class="wrap"><div class="sample-note">${tx('Supabase ချိတ်ဆက်မှုကို စစ်ဆေးပါ။ schema.sql ကို run လုပ်ပြီး internet ရှိကြောင်း သေချာပါစေ။','Could not load your Supabase session. Check the project schema and internet connection.')}</div></div></main>`;
  }
}
async function syncGuestDataToSupabase(user){
  const guestHistory=featureRead('hgGuestHistory',[]);
  const guestFavorites=featureRead('hgGuestFavorites',[]);
  if(guestHistory.length){
    const rows=guestHistory.map(item=>({user_id:user.id,event_type:'viewed_disease',disease_id:item.id,occurred_at:item.viewedAt||new Date().toISOString()}));
    const {error}=await window.hgSupabase.from('user_activity').insert(rows);if(error)throw error;
    localStorage.removeItem('hgGuestHistory');
  }
  if(guestFavorites.length){
    const rows=guestFavorites.map(disease_id=>({user_id:user.id,disease_id}));
    const {error}=await window.hgSupabase.from('favorites').upsert(rows,{onConflict:'user_id,disease_id'});if(error)throw error;
    localStorage.removeItem('hgGuestFavorites');
  }
}
async function supabaseSaveAuth(form,register){
  const fields=new FormData(form),email=String(fields.get('email')||'').trim().toLowerCase(),password=String(fields.get('password')||'');
  let result;
  if(register){
    result=await window.hgSupabase.auth.signUp({email,password,options:{data:{name:String(fields.get('name')||'').trim()}}});
  }else result=await window.hgSupabase.auth.signInWithPassword({email,password});
  if(result.error){alert(result.error.message);return}
  const user=result.data.session?.user||result.data.user;
  if(register)localStorage.setItem('hgPendingActivityConsent',email);
  if(!result.data.session){alert(tx('အီးမေးလ်အတည်ပြုရန် ပို့ထားသောစာကို စစ်ဆေးပြီးနောက် အကောင့်ဝင်ပါ။','Check your email to confirm your account, then sign in.'));go('login');return}
  try{
    const profile=await setSupabaseUser(user);
    if(window.adminPortal&&profile.role!=='admin'){
      await window.hgSupabase.auth.signOut();setSupabaseUser(null);
      alert(tx('ဤအကောင့်ကို Admin အဖြစ် သတ်မှတ်မထားပါ။','This account is not assigned the administrator role.'));
      return;
    }
    await syncGuestDataToSupabase(user);
    await hydrateSupabaseUser(user);
    alert(tx('အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ။','Signed in successfully.'));
    go(window.adminPortal?'admin':'home');
  }catch(error){console.error(error);alert(error.message||'Supabase request failed.');}
}
saveAuth=function(form,register){
  if(window.hgSupabaseReady)return supabaseSaveAuth(form,register);
  if(window.hgSupabaseRequired){alert(tx('Supabase ချိတ်ဆက်မရပါ။ အင်တာနက်နဲ့ config ကို စစ်ဆေးပါ။','Supabase is unavailable. Check the connection and configuration.'));return}
  const previousSession=signedIn();localSaveAuth(form,register);const email=signedIn();
  if(email&&email!==previousSession){mergeGuestHistory(email);mergeGuestFavorites(email);}
};
const localSignOut=signOut;
signOut=function(){
  if(!window.hgSupabaseReady)return localSignOut();
  window.hgSupabase.auth.signOut().then(()=>{setSupabaseUser(null);go(window.adminPortal?'login':'home')}).catch(error=>alert(error.message));
};
const localRecordDiseaseView=recordDiseaseView;
recordDiseaseView=function(id){
  localRecordDiseaseView(id);
  const userId=localStorage.getItem('hgUserId');
  if(window.hgSupabaseReady&&userId)window.hgSupabase.from('user_activity').insert({user_id:userId,event_type:'viewed_disease',disease_id:id}).then(({error})=>{if(error)console.error('Could not save disease history:',error)});
};
const localUpdateFavorites=updateFavorites;
updateFavorites=function(ids){
  const previous=favoriteIds();localUpdateFavorites(ids);
  const userId=localStorage.getItem('hgUserId');
  if(!window.hgSupabaseReady||!userId)return;
  const removed=previous.filter(id=>!ids.includes(id)),added=ids.filter(id=>!previous.includes(id));
  if(removed.length)window.hgSupabase.from('favorites').delete().eq('user_id',userId).in('disease_id',removed).then(({error})=>{if(error)console.error('Could not remove favorite:',error)});
  if(added.length){
    const rows=added.map(disease_id=>({user_id:userId,disease_id}));
    window.hgSupabase.from('favorites').upsert(rows,{onConflict:'user_id,disease_id'}).then(({error})=>{if(error)console.error('Could not save favorite:',error)});
    window.hgSupabase.from('user_activity').insert(added.map(disease_id=>({user_id:userId,event_type:'favorited_disease',disease_id}))).then(({error})=>{if(error)console.error('Could not save activity:',error)});
  }
};
const localSubmitFeedback=submitFeedback;
submitFeedback=async function(event){
  if(!window.hgSupabaseReady)return localSubmitFeedback(event);
  event.preventDefault();
  const form=new FormData(event.currentTarget),diseaseId=String(form.get('diseaseId')||''),disease=diseases.find(record=>record[0]===diseaseId),userId=localStorage.getItem('hgUserId');
  if(!disease||!userId){alert(tx('အကောင့်ဝင်ပြီး ရောဂါတစ်ခုရွေးချယ်ပါ။','Sign in and select a disease first.'));return}
  const record={user_id:userId,disease_id:diseaseId,feedback_type:String(form.get('type')),message:String(form.get('message')).trim()};
  const {data,error}=await window.hgSupabase.from('feedback').insert(record).select('id,disease_id,feedback_type,message,created_at').single();
  if(error){alert(error.message);return}
  const items=featureRead('hgFeedback',[]);items.unshift({id:String(data.id),email:signedIn(),type:data.feedback_type,diseaseId:data.disease_id,message:data.message,createdAt:data.created_at});featureSave('hgFeedback',items);
  await window.hgSupabase.from('user_activity').insert({user_id:userId,event_type:'submitted_feedback',disease_id:diseaseId});
  alert(tx('အကြံပြုချက်ကို သိမ်းဆည်းပြီးပါပြီ။','Feedback saved.'));go('detail',diseaseId);
};
const localHistoryIds=historyIds;
historyIds=function(){return localHistoryIds()};
function userActivityManager(){return `<section class="content-block"><h2>${tx('အသုံးပြုသူလုပ်ဆောင်မှုမှတ်တမ်း','User activity history')}</h2><p class="muted">${tx('မကြာသေးမီက ကြည့်ရှုခဲ့သော အကြောင်းအရာများကို အကောင့်အလိုက် ပြထားသည်။','Recent health-topic views grouped by account.')}</p><div id="adminActivityRows" class="admin-records"><p class="empty">${tx('မှတ်တမ်းများ ဖတ်နေသည်…','Loading activity…')}</p></div></section>`;}
async function loadAdminUsers(){
  const container=document.getElementById('adminUserRows');if(!container||!isAdmin())return;
  const {data,error}=await window.hgSupabase.from('profiles').select('email,display_name,role,created_at').order('created_at',{ascending:false});
  if(error){container.innerHTML=`<p class="empty">${featureEscape(error.message)}</p>`;return}
  container.innerHTML=data?.length?data.map(user=>`<article class="admin-record"><div><b>${featureEscape(user.display_name||tx('အမည်မဖော်ပြထားပါ','Name not provided'))}</b><small>${featureEscape(user.email)} · ${featureEscape(user.role)} · ${featureEscape(new Date(user.created_at).toLocaleDateString())}</small></div></article>`).join(''):`<p class="empty">${tx('အသုံးပြုသူမရှိသေးပါ။','No users have registered yet.')}`;
}
async function loadAdminFeedback(){
  const container=document.getElementById('adminFeedbackRows');if(!container||!isAdmin())return;
  const [items,profiles]=await Promise.all([
    window.hgSupabase.from('feedback').select('id,user_id,disease_id,feedback_type,message,created_at').order('created_at',{ascending:false}).limit(200),
    window.hgSupabase.from('profiles').select('id,email')
  ]);
  if(items.error||profiles.error){container.innerHTML=`<p class="empty">${featureEscape((items.error||profiles.error).message)}</p>`;return}
  const users=new Map((profiles.data||[]).map(user=>[user.id,user.email]));
  container.innerHTML=items.data?.length?items.data.map(item=>{
    const disease=diseases.find(record=>record[0]===item.disease_id);
    return `<article class="feedback-record"><div class="feedback-meta"><b>${featureEscape(users.get(item.user_id)||'')}</b><small>${featureEscape(item.feedback_type)} · ${featureEscape(new Date(item.created_at).toLocaleString())}</small></div><p><b>${tx('ရောဂါအမည်','Disease name')}:</b> ${featureEscape(disease?title(disease):item.disease_id)}</p><p>${featureEscape(item.message)}</p><button class="btn outline small" onclick="deleteFeedback('${item.id}')">${tx('ဖျက်ရန်','Delete')}</button></article>`;
  }).join(''):`<p class="empty">${tx('Feedback မရရှိသေးပါ။','No feedback has been submitted.')}`;
}
async function loadAdminActivity(){
  const container=document.getElementById('adminActivityRows');if(!container||!isAdmin())return;
  const [activities,profiles]=await Promise.all([
    window.hgSupabase.from('user_activity').select('user_id,event_type,disease_id,occurred_at').order('occurred_at',{ascending:false}).limit(200),
    window.hgSupabase.from('profiles').select('id,email,display_name').order('created_at',{ascending:false})
  ]);
  if(activities.error||profiles.error){container.innerHTML=`<p class="empty">${featureEscape((activities.error||profiles.error).message)}</p>`;return}
  const users=new Map((profiles.data||[]).map(user=>[user.id,user]));
  container.innerHTML=activities.data?.length?activities.data.map(item=>{
    const user=users.get(item.user_id),disease=diseases.find(record=>record[0]===item.disease_id),label=item.event_type==='viewed_disease'?tx('ကြည့်ရှုခဲ့သည်','Viewed'):item.event_type==='favorited_disease'?tx('သိမ်းဆည်းခဲ့သည်','Favorited'):tx('အကြံပြုချက်ပေးခဲ့သည်','Submitted feedback');
    return `<article class="admin-record"><div><b>${featureEscape(user?.display_name||tx('အသုံးပြုသူ','User'))} · ${featureEscape(label)}</b><small>${featureEscape(user?.email||'')} · ${featureEscape(disease?title(disease):item.disease_id||'')} · ${featureEscape(new Date(item.occurred_at).toLocaleString())}</small></div></article>`;
  }).join(''):`<p class="empty">${tx('မှတ်တမ်းမရှိသေးပါ။','No activity yet.')}`;
}
const localDeleteFeedback=deleteFeedback;
deleteFeedback=function(id){
  if(!window.hgSupabaseReady)return localDeleteFeedback(id);
  window.hgSupabase.from('feedback').delete().eq('id',id).then(({error})=>{if(error){alert(error.message);return}feedbackItems=featureRead('hgFeedback',[]).filter(item=>item.id!==id);featureSave('hgFeedback',feedbackItems);render()});
};

if(!window.adminPortal&&['diseases','about','favorites','history','feedback','admin'].includes(initialRoute[0])){
  page=initialRoute[0];
  feedbackDiseaseId=page==='feedback'?initialRoute[1]||'':'';
}
if(window.hgSupabaseReady)restoreSupabaseSession();else if(window.hgSupabaseRequired){document.getElementById('app').innerHTML=`<main class="page"><div class="wrap"><div class="sample-note">${tx('Supabase ချိတ်ဆက်မရပါ။ အင်တာနက်၊ publishable key နှင့် client script ကို စစ်ဆေးပါ။','Supabase could not load. Check the internet connection, publishable key, and client script.')}</div></div></main>`}else render();
