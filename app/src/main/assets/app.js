'use strict';

/* Web application: JavaScript manages views and calls the native Android bridge. */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const main = $('#main');
const page = document.body.dataset.page;
const KEY = 'sms_records_v1';
const departments = ['BS Computer Science', 'BS Software Engineering', 'BS Information Technology', 'BBA', 'BS Mathematics'];
const native = typeof window.Android !== 'undefined' ? window.Android : null;
let toastTimer;
let previousFocus;
let currentDate = today();

function today() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function sampleData() {
    return {
        students: [
            {id:'SMS-101',name:'Ali Hassan',department:departments[0],semester:'3',email:'ali@example.test'},
            {id:'SMS-102',name:'Ayesha Khan',department:departments[1],semester:'3',email:'ayesha@example.test'},
            {id:'SMS-103',name:'Hamza Ahmed',department:departments[2],semester:'2',email:'hamza@example.test'},
            {id:'SMS-104',name:'Fatima Noor',department:departments[0],semester:'4',email:'fatima@example.test'},
            {id:'SMS-105',name:'Usman Raza',department:departments[1],semester:'2',email:'usman@example.test'}
        ],
        attendance: {[today()]:{'SMS-101':'P','SMS-102':'P','SMS-103':'A','SMS-104':'P','SMS-105':'P'}}
    };
}
function load() {
    let raw = '';
    try { raw = native ? native.loadData() : localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
        try {
            const saved = JSON.parse(raw);
            if (Array.isArray(saved.students) && saved.attendance && typeof saved.attendance === 'object') return saved;
        } catch (e) {}
    }
    const seeded = sampleData();
    if (!save(seeded)) setTimeout(() => notify('Could not save records on this device.'), 100);
    return seeded;
}
function save(data) {
    const json = JSON.stringify(data);
    try {
        if (native) return native.saveData(json);
        localStorage.setItem(KEY, json);
        return true;
    } catch (e) { return false; }
}
let state = load();
function persist(message) {
    if (!save(state)) { notify('Storage unavailable. Change was not saved permanently.'); return false; }
    if (message) notify(message);
    return true;
}
function notify(message, nativeToast = false) {
    // Use the bridge for the practical demo; browser preview has a visual fallback.
    if (nativeToast && native) { native.showToast(message); return; }
    const toast = $('#toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2700);
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function initials(name) { return name.trim().split(/\s+/).slice(0,2).map(n => n.charAt(0)).join('').toUpperCase(); }
function avatar(s,i) { return '<span class="avatar v'+(i%4+1)+'">'+esc(initials(s.name))+'</span>'; }
function getSummary(date) {
    const records = state.attendance[date] || {};
    const marks = state.students.map(s => records[s.id]);
    const present = marks.filter(m => m === 'P').length;
    const absent = marks.filter(m => m === 'A').length;
    return {present, absent, unmarked:state.students.length-present-absent, rate:present+absent ? Math.round(100*present/(present+absent)) : 0};
}
function stat(label,value,detail,icon,amber=false) {
    return '<div class="stat"><div class="stat-top"><span class="label">'+label+'</span><span class="stat-icon'+(amber?' amber':'')+'" aria-hidden="true">'+icon+'</span></div><strong>'+value+'</strong><small>'+detail+'</small></div>';
}
function pageHead(title,desc,action='') {
    return '<div class="pagehead"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';
}
function studentCard(s,i,actions=true) {
    return '<article class="student-card">'+avatar(s,i)+'<div class="student-info"><strong>'+esc(s.name)+'</strong><div class="sub">'+esc(s.id)+' · '+esc(s.department)+'</div><span class="chip">Semester '+esc(s.semester)+'</span>'+(actions&&s.email?'<div class="sub">'+esc(s.email)+'</div>':'')+'</div>'+
        (actions?'<div class="student-actions"><button type="button" class="mini-btn" data-edit="'+esc(s.id)+'">Edit</button><button type="button" class="mini-btn delete" data-delete="'+esc(s.id)+'">Delete</button></div>':'')+'</article>';
}
function dashboard() {
    const summary = getSummary(today());
    const dateLabel = new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    main.innerHTML = '<section class="hero"><div class="eyebrow">Academic dashboard · '+esc(dateLabel)+'</div><h1>Student Management System</h1><p>Manage student records, track attendance, and view academic reports in one place.</p><a class="btn" href="students.html?add=1">＋ Add student</a></section>'+
        '<div class="stat-grid">'+stat('Total students',state.students.length,'Enrolled records','▤')+stat('Present today',summary.present,'Marked present','✓')+stat('Departments',new Set(state.students.map(s=>s.department)).size,'Active programs','▥')+stat('Attendance rate',summary.rate+'%',summary.present+summary.absent?'Of marked students':'No marks yet','%',true)+'</div>'+
        '<div class="section-head"><h2>Quick actions</h2></div><section class="quick-grid"><a class="quick" href="students.html"><i>▤</i><strong>Student directory</strong><small>View and manage records</small></a><a class="quick" href="attendance.html"><i>✓</i><strong>Mark attendance</strong><small>Record daily presence</small></a><a class="quick" href="reports.html"><i>▥</i><strong>View reports</strong><small>Review class statistics</small></a><a class="quick" href="lab.html"><i>⚙</i><strong>WebView lab</strong><small>Explore Java &amp; REST</small></a></section>'+
        '<div class="section-head"><h2>Recent student records</h2><a class="text-link" href="students.html">View all →</a></div>'+
        (state.students.length?state.students.slice(-3).reverse().map((s,i)=>studentCard(s,i,false)).join(''):'<div class="card empty">No student records. Add your first student.</div>')+
        '<div class="footer-note">Stored locally on your device · Offline ready</div>';
}
function directory() {
    main.innerHTML = pageHead('Students','Create, search and update student records.','<button class="btn" id="add-student">＋ Add</button>')+
        '<div class="searchbar"><input id="search" type="search" aria-label="Search students" placeholder="Search name or ID"><select id="filter" aria-label="Filter by department"><option value="">All departments</option>'+departments.map(d=>'<option>'+esc(d)+'</option>').join('')+'</select></div><div id="count" class="countline"></div><div id="student-list"></div>';
    $('#search').addEventListener('input', renderStudents);
    $('#filter').addEventListener('change', renderStudents);
    $('#add-student').addEventListener('click', () => editStudent());
    $('#student-list').addEventListener('click', e=>{
        const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
        if (edit) editStudent(edit.dataset.edit);
        if (del) confirmDelete(del.dataset.delete);
    });
    renderStudents();
    if (new URLSearchParams(location.search).has('add')) { history.replaceState(null,'','students.html'); editStudent(); }
}
function renderStudents() {
    const q = $('#search').value.trim().toLowerCase(), filter = $('#filter').value;
    const students = state.students.filter(s => (!filter || s.department===filter) && [s.name,s.id,s.department,s.email].some(v => String(v).toLowerCase().includes(q)));
    $('#count').textContent = students.length+' of '+state.students.length+' students';
    $('#student-list').innerHTML = students.length ? students.map((s,i)=>studentCard(s,i)).join('') : '<div class="card empty">No matching student records.<br>Try another search or add a student.</div>';
}
function openModal(html) {
    previousFocus = document.activeElement;
    $('#modal-panel').innerHTML = html;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#modal-panel').querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeModal));
    const target = $('#modal-panel').querySelector('input,button');
    if (target) target.focus();
}
function closeModal() {
    $('#modal').hidden = true;
    $('#modal-panel').innerHTML = '';
    document.body.style.overflow = '';
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
}
window.closeAppModal = function () { if (!$('#modal').hidden) {closeModal();return true;} return false; };
$('#modal').addEventListener('click', e=>{if(e.target===$('#modal'))closeModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && !$('#modal').hidden)closeModal();});
function editStudent(id) {
    const existing = state.students.find(s=>s.id===id);
    const s = existing || {name:'',id:'',department:departments[0],semester:'1',email:''};
    openModal('<div class="modalhead"><h2 id="modal-title">'+(existing?'Edit student':'Add student')+'</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>'+
        '<form id="student-form"><div class="fields"><div class="field"><label for="student-name">Full name *</label><input id="student-name" required maxlength="70" placeholder="e.g. Ahmed Ali" value="'+esc(s.name)+'"></div>'+
        '<div class="field"><label for="student-id">Student ID / Roll number *</label><input id="student-id" required maxlength="24" placeholder="e.g. SMS-106" value="'+esc(s.id)+'" '+(existing?'readonly':'')+'></div>'+
        '<div class="field"><label for="student-department">Department *</label><select id="student-department">'+departments.map(d=>'<option'+(s.department===d?' selected':'')+'>'+esc(d)+'</option>').join('')+'</select></div>'+
        '<div class="field"><label for="student-semester">Semester *</label><select id="student-semester">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'"'+(Number(s.semester)===i+1?' selected':'')+'>'+ (i+1)+'</option>').join('')+'</select></div>'+
        '<div class="field"><label for="student-email">Email (optional)</label><input type="email" id="student-email" maxlength="100" placeholder="student@example.com" value="'+esc(s.email)+'"></div></div>'+
        '<div class="form-error" id="form-error" role="alert" hidden></div><div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button type="submit" class="btn">Save student</button></div></form>');
    $('#student-form').addEventListener('submit', e=>{
        e.preventDefault();
        const next={id:$('#student-id').value.trim().toUpperCase(),name:$('#student-name').value.trim(),department:$('#student-department').value,semester:$('#student-semester').value,email:$('#student-email').value.trim()};
        const error = $('#form-error');
        if(!next.name || !/^[A-Z0-9][A-Z0-9-]{0,23}$/.test(next.id)) {error.textContent='Enter a name and an ID using letters, numbers or hyphens.';error.hidden=false;return;}
        if(!existing && state.students.some(st=>st.id.toUpperCase()===next.id)) {error.textContent='This student ID already exists.';error.hidden=false;return;}
        const before = state.students.slice();
        if(existing) state.students[state.students.indexOf(existing)] = next; else state.students.push(next);
        if(!persist(existing?'Student updated.':'Student added successfully.')){state.students=before;return;}
        closeModal(); $('#search').value=''; $('#filter').value=''; renderStudents();
    });
}
function confirmDelete(id) {
    const s = state.students.find(s=>s.id===id);
    if (!s) return;
    openModal('<div class="modalhead"><h2 id="modal-title">Delete student?</h2><button class="close" type="button" data-close aria-label="Close">×</button></div><p class="caption">Remove <strong>'+esc(s.name)+'</strong> and their attendance records from this device? This cannot be undone.</p><div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button id="confirm-delete" type="button" class="btn danger">Delete</button></div>');
    $('#confirm-delete').addEventListener('click', ()=>{
        const before=JSON.stringify(state);
        state.students = state.students.filter(st=>st.id!==id);
        Object.values(state.attendance).forEach(records => delete records[id]);
        if(!persist('Student deleted.')){state=JSON.parse(before);return;}
        closeModal();renderStudents();
    });
}
function attendance() {
    main.innerHTML = pageHead('Attendance','Select a date and mark each student present or absent.')+
        '<div class="card"><div class="date-row"><label for="attendance-date">Attendance date</label><input id="attendance-date" type="date" value="'+currentDate+'" max="'+today()+'"></div><div id="attendance-summary"></div></div>'+
        '<div class="section-head"><h2>Student roll call</h2><button type="button" class="btn small secondary" id="all-present">Mark all present</button></div>'+
        '<div id="attendance-list" class="attendance-list"></div><button id="save-attendance" type="button" class="btn block">Save attendance</button><div class="footer-note">Changes are stored on your device as you mark them.</div>';
    $('#attendance-date').addEventListener('change',e=>{if(e.target.value && e.target.value<=today()){currentDate=e.target.value;renderAttendance();}else{e.target.value=currentDate;notify('Select today or an earlier date.');}});
    $('#all-present').addEventListener('click',()=>{
        if(!state.students.length)return;
        const before=JSON.stringify(state);
        const records=state.attendance[currentDate] ||= {};
        state.students.forEach(s=>{records[s.id]='P';});
        if(!persist('All students marked present.'))state=JSON.parse(before);
        renderAttendance();
    });
    $('#attendance-list').addEventListener('click', e=>{
        const mark=e.target.closest('[data-mark]'); if(!mark) return;
        const before=JSON.stringify(state);
        const records=state.attendance[currentDate] ||= {};
        if(records[mark.dataset.id]===mark.dataset.mark)delete records[mark.dataset.id];else records[mark.dataset.id]=mark.dataset.mark;
        if(!persist())state=JSON.parse(before);
        renderAttendance();
    });
    $('#save-attendance').addEventListener('click',()=>{if(persist())notify('Attendance saved for '+currentDate,true);});
    renderAttendance();
}
function renderAttendance() {
    const summary=getSummary(currentDate);
    const records=state.attendance[currentDate] || {};
    $('#attendance-summary').innerHTML='<div class="row"><span class="status-tag">'+summary.present+' Present</span><span class="chip">'+summary.absent+' Absent</span><span class="caption">'+summary.unmarked+' Unmarked</span></div>';
    $('#attendance-list').innerHTML=state.students.length?state.students.map((s,i)=>'<article class="student-card">'+avatar(s,i)+'<div class="student-info"><strong>'+esc(s.name)+'</strong><div class="sub">'+esc(s.id)+'</div></div><div class="segment" aria-label="Attendance for '+esc(s.name)+'"><button class="present '+(records[s.id]==='P'?'selected':'')+'" data-id="'+esc(s.id)+'" data-mark="P" aria-pressed="'+(records[s.id]==='P')+'" aria-label="Mark present">P</button><button class="absent '+(records[s.id]==='A'?'selected':'')+'" data-id="'+esc(s.id)+'" data-mark="A" aria-pressed="'+(records[s.id]==='A')+'" aria-label="Mark absent">A</button></div></article>').join(''):'<div class="card empty">Add students before recording attendance.</div>';
    $('#save-attendance').disabled=!state.students.length;
    $('#all-present').disabled=!state.students.length;
}
function reports() {
    const summary=getSummary(today());
    let present=0,absent=0;
    Object.values(state.attendance).forEach(records=>state.students.forEach(s=>{if(records[s.id]==='P')present++;if(records[s.id]==='A')absent++;}));
    const marked=present+absent;
    const rate=marked?Math.round(present*100/marked):0;
    const programs=[...new Set(state.students.map(s=>s.department))];
    main.innerHTML=pageHead('Reports','Live overview of student records and attendance.')+
        '<div class="stat-grid">'+stat('Total students',state.students.length,'Current records','▤')+stat('Today’s present',summary.present,'Daily attendance','✓')+stat('All-time rate',rate+'%',marked+' marked entries','%')+stat('Days recorded',Object.keys(state.attendance).filter(d=>Object.keys(state.attendance[d]).length).length,'Stored locally','▥',true)+'</div>'+
        '<div class="section-head"><h2>Students by department</h2></div><section class="card">'+(programs.length?programs.map(d=>{const count=state.students.filter(s=>s.department===d).length;return '<div class="report-row"><div class="row"><strong>'+esc(d)+'</strong><span>'+count+'</span></div><progress class="report-progress" max="'+state.students.length+'" value="'+count+'">'+count+'</progress></div>';}).join(''):'<p class="caption">No student records.</p>')+'</section>'+
        '<div class="section-head"><h2>Attendance summary</h2></div><section class="card"><div class="row"><strong>Present entries</strong><strong>'+present+'</strong></div><div class="report-row"><progress class="report-progress" max="'+Math.max(marked,1)+'" value="'+present+'"></progress></div><div class="row"><span class="muted">Absent entries</span><strong>'+absent+'</strong></div><p class="caption">Attendance rate = present ÷ (present + absent) × 100. Unmarked students are excluded.</p><a class="btn secondary block" href="attendance.html">Open attendance</a></section>';
}
function lab() {
    main.innerHTML=pageHead('WebView lab','Practical demonstrations of the Mobile Application Development topics.')+
        '<section class="card lab-card"><div class="status-tag">Local assets · Offline</div><h2 class="section-head">JavaScript ↔ Android</h2><p>The HTML page calls a Java method through the AndroidBridge. In the Android app, the button shows a native Toast message.</p><button id="native-toast" class="btn block">Test JavaScript binding</button></section>'+
        '<section class="card lab-card"><h2>Online WebView</h2><p>Open a real HTTPS page in a separate Android WebView. Internet access is required. Use Android Back to return.</p><a class="btn secondary block" href="https://example.com/">Load online URL ↗</a></section>'+
        '<section class="card lab-card"><h2>REST &amp; message formats</h2><p>Preview local student data as JSON, XML or a SOAP envelope. The live GET example requests public sample users and does not upload your student data.</p><div class="lab-actions"><button class="btn small secondary" id="json-preview">JSON</button><button class="btn small secondary" id="xml-preview">XML</button><button class="btn small secondary" id="soap-preview">SOAP</button><button class="btn small" id="rest-test">Live REST GET</button></div><pre id="service-output" class="service-code" aria-live="polite"></pre><div class="caption" id="service-status"></div></section>'+
        '<section class="card lab-card"><h2>Implemented topics</h2><ul class="topic-list"><li>WebView in XML layout</li><li>loadUrl and Internet permission</li><li>JavaScript enabled and Java binding</li><li>Local HTML files in assets</li><li>WebViewClient and URL override</li><li>Android Back button and page history</li><li>REST GET, JSON, XML and SOAP message previews</li></ul></section>';
    const sample = ()=>({students:state.students.map(({id,name,department,semester})=>({id,name,department,semester}))});
    const display = (text,status)=>{$('#service-output').textContent=text;$('#service-status').textContent=status;};
    const xmlEscape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
    const showJson=()=>display(JSON.stringify(sample(),null,2),'Offline JSON representation · application/json');
    $('#native-toast').addEventListener('click',()=>notify('Hello from Android Java!',true));
    $('#json-preview').addEventListener('click',showJson);
    $('#xml-preview').addEventListener('click',()=>display('<?xml version="1.0" encoding="UTF-8"?>\n<students>\n'+state.students.map(s=>'  <student>\n'+['id','name','department','semester'].map(k=>'    <'+k+'>'+xmlEscape(s[k])+'</'+k+'>').join('\n')+'\n  </student>').join('\n')+'\n</students>','Offline XML representation · application/xml'));
    $('#soap-preview').addEventListener('click',()=>display('<?xml version="1.0" encoding="UTF-8"?>\n<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">\n  <soap:Body>\n    <GetStudentCountResponse xmlns="urn:student-management">\n      <count>'+state.students.length+'</count>\n    </GetStudentCountResponse>\n  </soap:Body>\n</soap:Envelope>','Offline SOAP response example · XML envelope · No SOAP server.'));
    $('#rest-test').addEventListener('click',()=>{
        if(!native){display('Open the Android app to perform the native HTTP GET.','Browser preview only · Offline data still works.');return;}
        $('#rest-test').disabled=true;display('GET https://jsonplaceholder.typicode.com/users\nWaiting for response…','Live network request');
        try{native.fetchDemoApi();}catch(e){$('#rest-test').disabled=false;display('Request unavailable.','Use the local JSON/XML examples.');}
    });
    window.onNativeApiResult=(ok, result)=>{
        $('#rest-test').disabled=false;
        if(ok){
            try{const data=JSON.parse(result);display(JSON.stringify(data,null,2),'HTTP 200 · application/json · public sample data');}
            catch(e){display('Response was not valid JSON.','Please try again.');}
        }else display(result,'Network unavailable or server error.');
    };
    showJson();
}
function renderPage() {
    switch(page){case 'students':directory();break;case 'attendance':attendance();break;case 'reports':reports();break;case 'lab':lab();break;default:dashboard();}
}
renderPage();
// Browser and WebView history may restore cached HTML; refresh data on return.
window.addEventListener('pageshow',e=>{if(e.persisted){state=load();renderPage();}});
