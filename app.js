// State AI Safety Jobs: loads the published tracker CSV and draws the role list.
// Loaded by index.html. After editing, bump the ?v= number on its <script> tag so browsers fetch the new copy.
{
// The published CSV of the tracker's "Website feed" tab. Everything on this page comes from it.
const FEED_URL='https://docs.google.com/spreadsheets/d/e/2PACX-1vSWQqoTtPGuMfZ4PuD72SyN_g2upPJC_HEPJ_-DnvNOlN-ZDdS9kC1UfF_iE74SF2gNqNjP5PsnOfpx/pub?gid=7&single=true&output=csv';
const SIGNUP_URL='https://airtable.com/appRgfGy30cw2pGil/pag782FARZKkf6D01/form?prefill_Lead%20Source=Microsite&hide_Lead%20Source=true';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks.
const parseCSV=text=>{
  const rows=[];let row=[],f='',q=false,i=0;
  text=String(text).replace(/^﻿/,'');
  while(i<text.length){
    const c=text[i];
    if(q){
      if(c==='"'){if(text[i+1]==='"'){f+='"';i+=2;continue}q=false;i++;continue}
      f+=c;i++;continue;
    }
    if(c==='"'){q=true;i++;continue}
    if(c===','){row.push(f);f='';i++;continue}
    if(c==='\r'){i++;continue}
    if(c==='\n'){row.push(f);rows.push(row);row=[];f='';i++;continue}
    f+=c;i++;
  }
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()!==''));
};

const now=new Date();
const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
// Closing dates are calendar days in the visitor's own time zone, never UTC.
const parseDate=s=>{
  s=String(s||'').trim();let m;
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)))return new Date(+m[1],m[2]-1,+m[3]);
  if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)))return new Date(+m[3],m[1]-1,+m[2]);
  return null;
};
const days=d=>d?Math.round((d-today)/864e5):Infinity;
const mon=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const leftTxt=n=>n===0?'Closes today':n===1?'Closes tomorrow':n<=10?'Closes in '+n+' days':n+' days left';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

const AGENCY={
  'NY|attorney general':'New York Attorney General',
  'NY|dfs':'New York Department of Financial Services',
  'CA|doj':'California Department of Justice',
  'CA|attorney general':'California Department of Justice',
  'CA|cal oes':'California Governor’s Office of Emergency Services (Cal OES)',
  'CA|cal oes (via ccst)':'Cal OES, through the California Council on Science and Technology',
  'CA|dept of technology (via ccst)':'California Department of Technology, through the California Council on Science and Technology'
};
const agencyName=(st,a)=>AGENCY[st+'|'+a.trim().toLowerCase()]||a;

const fieldOf=t=>{
  if(/attorney|counsel/i.test(t))return 'legal';
  if(/\b(analyst|data|technologist|engineer)/i.test(t)||/\bIT\b/.test(t))return 'tech';
  return 'policy';
};
const safeUrl=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}};

const toRoles=rows=>{
  if(!rows.length)throw new Error('empty feed');
  const h=rows[0].map(x=>x.trim().toLowerCase());
  const col=name=>h.indexOf(name);
  const need=['state','title','relevance','closes'];
  if(need.some(n=>col(n)<0))throw new Error('feed is missing expected columns');
  const get=(r,name)=>{const i=col(name);return i<0?'':String(r[i]??'').trim()};
  return rows.slice(1).map(r=>{
    const st=get(r,'state').toUpperCase(),rel=get(r,'relevance'),title=get(r,'title');
    const closeStr=get(r,'closes'),close=parseDate(closeStr);
    return {st,title,tier:rel==='Direct'?'core':rel==='Adjacent'?'rel':'',
      agency:agencyName(st,get(r,'agency')),unit:get(r,'unit'),pay:get(r,'salary'),
      url:safeUrl(get(r,'posting link')),does:get(r,'public summary'),req:get(r,'requirements'),
      close,bad:closeStr!==''&&!close,field:fieldOf(title)};
  }).filter(r=>r.title&&r.tier&&!r.bad&&days(r.close)>=0)
    .sort((a,b)=>days(a.close)-days(b.close)||a.title.localeCompare(b.title));
};

// Static, data-free SVG arrow for the posting button.
const ARROW='<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h9.5M7.5 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const row=r=>{
  const n=days(r.close);
  const when=r.close
    ?`<span class="sr">Closes </span><time class="big" datetime="${iso(r.close)}">${esc(mon(r.close))}</time>${r.close.getFullYear()!==today.getFullYear()?`<span class="yr">${r.close.getFullYear()}</span>`:''}<span class="left${n<=10?' hot':''}">${esc(leftTxt(n))}</span>`
    :`<span class="big nd">No set deadline</span><span class="left">Reviewed as received</span>`;
  const chips=r.pay?`<ul class="chips"><li class="pay"><span class="sr">Salary: </span>${esc(r.pay)}</li></ul>`:'';
  const req=r.req?`<details class="req"><summary>Requirements and how to apply</summary><p>${esc(r.req)}</p></details>`:'';
  const pdf=r.url&&/\.pdf$/i.test(new URL(r.url).pathname);
  const go=r.url?`<a class="go" href="${esc(r.url)}" target="_blank" rel="noopener">View official posting<span class="sr"> for ${esc(r.title)}${pdf?', PDF':''} (opens in new tab)</span>${pdf?'<span class="pdf" aria-hidden="true">PDF</span>':''}${ARROW}</a>`:'';
  return `<article class="role" data-st="${esc(r.st)}" data-tier="${esc(r.tier)}">
    <div class="main">
      <h3>${esc(r.title)}</h3>
      <p class="org"><strong>${esc(r.agency)}</strong>${r.unit?', '+esc(r.unit):''}</p>
      ${r.does?`<p class="does">${esc(r.does)}</p>`:''}
      ${chips}
      ${req}
    </div>
    <div class="when">${when}</div>
    ${go}
  </article>`;
};

let open=[],st='all',fd='all',failed=false;
const resetBtn='<button type="button" data-reset>Show all roles</button>';
const draw=()=>{
  if(failed)return;
  const filtered=st!=='all'||fd!=='all';
  const pick=open.filter(r=>(st==='all'||r.st===st)&&(fd==='all'||r.field===fd));
  for(const id of ['core','rel']){
    const list=pick.filter(r=>r.tier===id);
    $(id).innerHTML=list.length?list.map(row).join('')
      :filtered?`<p class="empty">No roles in this section match your filters.${resetBtn}</p>`
      :'<p class="empty">No open roles here right now. <a href="#join">Join our talent database</a> and we will reach out about opportunities that could be a fit for you.</p>';
    $(id+'N').textContent=String(list.length);
    $(id).removeAttribute('aria-busy');
  }
  $('shown').innerHTML=filtered?`Showing ${pick.length} of ${open.length} open roles.${resetBtn}`:'';
};
const resetAll=()=>{
  st='all';fd='all';
  for(const g of ['gState','gField'])for(const x of $(g).querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.v==='all'));
  draw();
};
// Anonymous usage counts (see analytics.js). Never send personal data. If PostHog is blocked, these do nothing.
const track=(name,props)=>{try{window.posthog&&window.posthog.capture(name,props)}catch{}};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-reset]')){resetAll();track('filters_reset');return}
  const go=e.target.closest('a.go');
  if(go){
    const card=go.closest('.role');
    track('posting_clicked',{role:card.querySelector('h3').textContent,agency:card.querySelector('.org strong').textContent,state:card.dataset.st,section:card.dataset.tier==='core'?'direct':'related',posting_url:go.href});
    return;
  }
  const a=e.target.closest('a[href^="https://airtable.com/"], a[href="#join"]');
  if(a)track('signup_opened',{method:a.getAttribute('href')==='#join'?'jump_to_signup':'new_tab'});
});
const bind=(gid,set)=>{
  const g=$(gid);
  g.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));
    set(b.dataset.v);draw();
    track('filter_changed',{filter:gid==='gState'?'state':'field',value:b.dataset.v});
  });
};
bind('gState',v=>{st=v});
$('showForm').addEventListener('click',()=>{
  const box=$('formbox');
  if(!box.querySelector('iframe')){
    const f=document.createElement('iframe');
    f.src='https://airtable.com/embed/appRgfGy30cw2pGil/pag782FARZKkf6D01/form?prefill_Lead%20Source=Microsite&hide_Lead%20Source=true';
    f.title='Secure AI Project talent database signup form';
    box.replaceChildren(f);box.classList.add('on');
  }
  box.querySelector('iframe').focus();
  track('signup_opened',{method:'embedded'});
});
bind('gField',v=>{fd=v});

const figures=()=>{
  $('fCount').textContent=open.length;
  const dated=open.filter(r=>r.close);
  if(dated.length){
    const n=days(dated[0].close);
    $('fNext').textContent=mon(dated[0].close);
    $('fNextSub').textContent='next deadline, '+(n===0?'today':n===1?'tomorrow':'in '+n+' days');
  }else if(open.length){$('fNext').textContent='Rolling';$('fNextSub').textContent='reviewed as received'}
};

const fail=()=>{
  failed=true;
  $('msg').innerHTML=`<div class="err"><strong>We couldn't load the open roles just now.</strong><p>Please refresh the page in a minute. In the meantime you can <a href="${esc(SIGNUP_URL)}" target="_blank" rel="noopener">join our talent database</a>.</p></div>`;
  for(const id of ['core','rel']){$(id).innerHTML='<p class="empty">Roles are unavailable right now.</p>';$(id).removeAttribute('aria-busy')}
  $('fCount').textContent='–';$('fNext').textContent='–';
};

(async()=>{
  try{
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),15000);
    const res=await fetch(FEED_URL,{cache:'no-store',signal:ctl.signal,credentials:'omit'});
    clearTimeout(t);
    if(!res.ok)throw new Error('HTTP '+res.status);
    const text=await res.text();
    if(/^\s*</.test(text))throw new Error('feed returned HTML, not CSV');
    open=toRoles(parseCSV(text));
    figures();draw();
  }catch(e){console.error('Could not load roles:',e);fail()}
})();
}
