
// ============================================================
// CONSTANTS
// ============================================================
var KEY      = "krm_sports_bookings";
var SESS_KEY = "krm_admin_session";   // sessionStorage key for login state

// ⚙️ ADMIN CREDENTIALS — Change these to whatever you want
var ADMIN_USER = "admin";
var ADMIN_PASS = "krm@2025";

var CAP   = {Cricket:22,Football:20,Basketball:10,Pickleball:8,Padelball:8,Volleyball:12};
var SLOTS = ["9:00–10:00 AM","10:00–11:00 AM","11:00–12:00 PM","12:00–1:00 PM","1:00–2:00 PM","2:00–3:00 PM","3:00–4:00 PM"];

// ============================================================
// STATE
// ============================================================
var B = {name:"",roll:"",sport:"",date:"",slot:""};
var lastB   = null;
var curStep = 1;

// ============================================================
// STORAGE
// ============================================================
function getAll(){
  try{ return JSON.parse(localStorage.getItem(KEY)||"[]"); }catch(e){ return []; }
}
function saveOne(b){
  var all=getAll(); all.push(b);
  localStorage.setItem(KEY,JSON.stringify(all));
}

// ============================================================
// UTILS
// ============================================================
function fmtDate(s){
  if(!s) return "";
  var p=s.split("-"),mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return parseInt(p[2])+" "+mo[parseInt(p[1])-1]+" "+p[0];
}
function todayStr(){
  var n=new Date();
  return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0");
}
function makeId(){
  var c="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",id="KRM-";
  for(var i=0;i<6;i++) id+=c[Math.floor(Math.random()*36)];
  return id;
}
function countSlot(sp,dt,sl){
  return getAll().filter(function(b){ return b.sport===sp&&b.date===dt&&b.slot===sl; }).length;
}
function rollTaken(roll){
  var r=roll.toLowerCase();
  return getAll().some(function(b){ return b.roll.toLowerCase()===r; });
}
function isFull(sp,dt,sl){ return countSlot(sp,dt,sl)>=CAP[sp]; }

// ============================================================
// ADMIN LOGIN SYSTEM
// ============================================================

// Check if admin is currently logged in (sessionStorage — clears on tab close)
function isAdminLoggedIn(){
  return sessionStorage.getItem(SESS_KEY) === "yes";
}

// Show login modal
function openLoginModal(){
  document.getElementById("loginUser").value = "";
  document.getElementById("loginPass").value = "";
  document.getElementById("loginErr").textContent  = "";
  document.getElementById("loginOverlay").classList.remove("hide");
  setTimeout(function(){ document.getElementById("loginUser").focus(); }, 100);
}

// Close login modal
function closeLoginModal(){
  document.getElementById("loginOverlay").classList.add("hide");
}

// Attempt login
function doLogin(){
  var u = document.getElementById("loginUser").value.trim();
  var p = document.getElementById("loginPass").value;
  var errEl = document.getElementById("loginErr");
  errEl.textContent = "";

  if(!u || !p){
    errEl.textContent = "Username aur password dono required hain.";
    shakeBox(); return;
  }
  if(u !== ADMIN_USER || p !== ADMIN_PASS){
    errEl.textContent = "Wrong username or password. Try again.";
    document.getElementById("loginPass").value = "";
    shakeBox(); return;
  }

  // ✅ Correct credentials
  sessionStorage.setItem(SESS_KEY, "yes");
  closeLoginModal();
  updateAdminBadge();

  // Now actually go to admin section
  goToAdmin();
}

// Logout
function doLogout(){
  if(!confirm("Admin se logout karna chahte ho?")) return;
  sessionStorage.removeItem(SESS_KEY);
  updateAdminBadge();
  // Go back to booking section
  activateSec("booking");
}

// Show/hide admin badge in nav
function updateAdminBadge(){
  var badge  = document.getElementById("adminBadge");
  var navAdm = document.getElementById("navAdmin");
  if(isAdminLoggedIn()){
    badge.classList.remove("hide");
    navAdm.textContent = "⚙ Admin Panel";
  } else {
    badge.classList.add("hide");
    navAdm.textContent = "Admin Panel";
  }
}

// Shake the login box on wrong password
function shakeBox(){
  var box = document.querySelector(".login-box");
  box.classList.remove("shake");
  void box.offsetWidth; // reflow
  box.classList.add("shake");
}

// ============================================================
// NAV — with login gate on admin
// ============================================================
function showSec(name){
  if(name === "admin"){
    if(!isAdminLoggedIn()){
      openLoginModal();   // show login modal first
      return;
    }
    goToAdmin();
  } else {
    activateSec("booking");
  }
}

// Actually switch to admin panel (only called after auth)
function goToAdmin(){
  activateSec("admin");
  renderAdmin();
  renderStats();
}

// Low-level section switcher
function activateSec(name){
  document.getElementById("sec-booking").classList.remove("on");
  document.getElementById("sec-admin").classList.remove("on");
  document.getElementById("sec-"+name).classList.add("on");
  document.getElementById("navBook").classList.remove("on");
  document.getElementById("navAdmin").classList.remove("on");
  document.getElementById(name==="admin"?"navAdmin":"navBook").classList.add("on");
  if(name==="booking") renderRecent();
}

// ============================================================
// STEPS
// ============================================================
function goStep(n){
  if(n>curStep){
    if(curStep===1 && !val1()) return;
    if(curStep===2 && !val2()) return;
  }
  if(n===3) fillReview();
  ["fs1","fs2","fs3"].forEach(function(id){ document.getElementById(id).classList.add("hide"); });
  document.getElementById("fs"+n).classList.remove("hide");
  curStep=n;
  // dots
  for(var i=1;i<=3;i++){
    var d=document.getElementById("sd"+i);
    d.className="step"+(i===n?" on":i<n?" done":"");
  }
  document.getElementById("sl1").className="sline"+(n>1?" done":"");
  document.getElementById("sl2").className="sline"+(n>2?" done":"");
}

// ============================================================
// VALIDATE
// ============================================================
function val1(){
  var name=document.getElementById("iName").value.trim();
  var roll=document.getElementById("iRoll").value.trim();
  var e=document.getElementById("e1"); e.textContent="";
  if(!name||name.length<2){ e.textContent="Please enter your full name."; return false; }
  if(!roll||roll.length<2){ e.textContent="Please enter your roll number."; return false; }
  if(rollTaken(roll)){ e.textContent='Roll "'+roll+'" already has an active booking.'; return false; }
  B.name=name; B.roll=roll; return true;
}
function val2(){
  var sp=document.getElementById("iSport").value;
  var dt=document.getElementById("iDate").value;
  var e=document.getElementById("e2"); e.textContent="";
  if(!sp){ e.textContent="Please select a sport."; return false; }
  if(!dt){ e.textContent="Please select a date."; return false; }
  if(dt<todayStr()){ e.textContent="Cannot book a past date."; return false; }
  if(!B.slot){ e.textContent="Please select a time slot."; return false; }
  if(isFull(sp,dt,B.slot)){ e.textContent="Slot is full! Choose another."; return false; }
  B.sport=sp; B.date=dt; return true;
}

// ============================================================
// SLOTS
// ============================================================
function refreshSlots(){
  var sp=document.getElementById("iSport").value;
  var dt=document.getElementById("iDate").value;
  var g=document.getElementById("slotGrid");
  B.slot="";
  if(!sp||!dt){
    g.innerHTML='<p style="color:var(--dim);font-size:13px;grid-column:1/-1">Select sport and date first.</p>';
    return;
  }
  g.innerHTML="";
  SLOTS.forEach(function(sl){
    var taken=countSlot(sp,dt,sl), left=CAP[sp]-taken, full=left<=0;
    var btn=document.createElement("button");
    btn.className="slotbtn"; btn.type="button";
    btn.innerHTML=sl+'<span class="sc">'+(full?"FULL":left+" left")+"</span>";
    if(full){ btn.disabled=true; }
    else{
      btn.addEventListener("click",function(){
        document.querySelectorAll(".slotbtn").forEach(function(x){ x.classList.remove("sel"); });
        btn.classList.add("sel");
        B.slot=sl;
        document.getElementById("e2").textContent="";
      });
    }
    g.appendChild(btn);
  });
}

// ============================================================
// REVIEW
// ============================================================
function fillReview(){
  var rows=[["Student Name",B.name],["Roll Number",B.roll],["Sport",B.sport],["Date",fmtDate(B.date)],["Time Slot",B.slot],["Capacity",CAP[B.sport]+" players max"]];
  document.getElementById("reviewBox").innerHTML=rows.map(function(r){
    return '<div class="rrow"><span class="rk">'+r[0]+'</span><span class="rv">'+r[1]+'</span></div>';
  }).join("");
}

// ============================================================
// CONFIRM
// ============================================================
function confirmBooking(){
  var e=document.getElementById("e3"); e.textContent="";
  if(rollTaken(B.roll)){ e.textContent="Roll number already booked."; return; }
  if(isFull(B.sport,B.date,B.slot)){ e.textContent="Slot just filled up! Go back and pick another."; return; }
  var b={id:makeId(),name:B.name,roll:B.roll,sport:B.sport,date:B.date,slot:B.slot,bookedAt:new Date().toISOString()};
  saveOne(b); lastB=b;
  document.getElementById("formCard").classList.add("hide");
  document.getElementById("sucMsg").innerHTML='Booking ID: <strong style="color:var(--red);font-family:monospace">'+b.id+'</strong><br/>'+b.name+' · '+b.roll+'<br/>'+b.sport+' · '+fmtDate(b.date)+' · '+b.slot;
  var p=document.getElementById("sucPanel"); p.classList.remove("hide");
  p.scrollIntoView({behavior:"smooth",block:"start"});
  renderRecent();
}

function newBooking(){
  B={name:"",roll:"",sport:"",date:"",slot:""}; lastB=null;
  document.getElementById("iName").value="";
  document.getElementById("iRoll").value="";
  document.getElementById("iSport").value="";
  document.getElementById("iDate").value="";
  document.getElementById("slotGrid").innerHTML='<p style="color:var(--dim);font-size:13px;grid-column:1/-1">Select sport and date first.</p>';
  ["e1","e2","e3"].forEach(function(id){ document.getElementById(id).textContent=""; });
  document.getElementById("formCard").classList.remove("hide");
  document.getElementById("sucPanel").classList.add("hide");
  goStep(1);
  window.scrollTo({top:0,behavior:"smooth"});
}


function downloadReceipt(){
  if(!lastB){ alert("No booking to download."); return; }
  var b=lastB;
  var txt=["================================================","   KR MANGALAM UNIVERSITY","   Sports Slot Booking Receipt","================================================","","  Booking ID   : "+b.id,"  Student Name : "+b.name,"  Roll Number  : "+b.roll,"  Sport        : "+b.sport,"  Date         : "+fmtDate(b.date),"  Time Slot    : "+b.slot,"  Booked At    : "+new Date(b.bookedAt).toLocaleString(),"","================================================","  Present this receipt at the sports facility.","  Booking is non-transferable.","================================================","","  KR Mangalam University · Sports Department"].join("\n");
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([txt],{type:"text/plain"}));
  a.download="KRM_Receipt_"+b.id+".txt";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

function exportCSV(){
  var all=getAll();
  if(!all.length){ alert("No bookings to export."); return; }
  var esc=function(v){ return '"'+String(v||"").replace(/"/g,'""')+'"'; };
  var rows=[["Booking ID","Name","Roll No","Sport","Date","Time Slot","Booked At"].map(esc).join(",")];
  all.forEach(function(b){ rows.push([b.id,b.name,b.roll,b.sport,fmtDate(b.date),b.slot,new Date(b.bookedAt).toLocaleString()].map(esc).join(",")); });
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv;charset=utf-8;"}));
  a.download="KRM_Bookings_"+todayStr()+".csv";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}


function renderRecent(){
  var all=getAll().slice(-10).reverse();
  var tb=document.getElementById("recentBody");
  if(!all.length){ tb.innerHTML='<tr><td colspan="6" class="empty">No bookings yet.</td></tr>'; return; }
  tb.innerHTML=all.map(function(b){
    return '<tr><td>'+b.name+'</td><td style="font-family:monospace;font-size:12px">'+b.roll+'</td><td>'+b.sport+'</td><td>'+fmtDate(b.date)+'</td><td style="font-family:monospace;font-size:11px">'+b.slot+'</td><td style="font-family:monospace;font-size:11px;color:var(--red)">'+b.id+'</td></tr>';
  }).join("");
}


function renderAdmin(){
  var all=getAll();
  var fs=document.getElementById("fSport").value;
  var fd=document.getElementById("fDate").value;
  if(fs) all=all.filter(function(b){ return b.sport===fs; });
  if(fd) all=all.filter(function(b){ return b.date===fd; });
  all=all.slice().reverse();
  var tb=document.getElementById("adminBody");
  if(!all.length){ tb.innerHTML='<tr><td colspan="8" class="empty">No bookings found.</td></tr>'; return; }
  tb.innerHTML=all.map(function(b,i){
    return '<tr><td style="color:var(--dim)">'+(i+1)+'</td><td style="font-family:monospace;font-size:11px;color:var(--red)">'+b.id+'</td><td>'+b.name+'</td><td style="font-family:monospace;font-size:12px">'+b.roll+'</td><td>'+b.sport+'</td><td>'+fmtDate(b.date)+'</td><td style="font-family:monospace;font-size:11px">'+b.slot+'</td><td style="font-size:11px;color:var(--dim)">'+new Date(b.bookedAt).toLocaleString()+'</td></tr>';
  }).join("");
}


function renderStats(){
  var all=getAll(), cnt={};
  Object.keys(CAP).forEach(function(s){ cnt[s]=0; });
  all.forEach(function(b){ if(cnt[b.sport]!==undefined) cnt[b.sport]++; });
  var h='<div class="scard"><div class="sv">'+all.length+'</div><div class="sl">Total</div></div>';
  Object.keys(CAP).forEach(function(s){ h+='<div class="scard"><div class="sv">'+cnt[s]+'</div><div class="sl">'+s+'</div></div>'; });
  document.getElementById("statsRow").innerHTML=h;
}


function clearAll(){
  if(!confirm("Are you sure? ALL bookings will be permanently deleted!")) return;
  localStorage.removeItem(KEY);
  renderAdmin(); renderStats(); renderRecent();
  alert("All bookings cleared.");
}

document.addEventListener("DOMContentLoaded", function(){

  document.getElementById("iDate").min = todayStr();

  document.getElementById("loginSubmit").addEventListener("click", doLogin);
  document.getElementById("loginCancel").addEventListener("click", function(){
    closeLoginModal();
   
    activateSec("booking");
  });
  document.getElementById("btnLogout").addEventListener("click", doLogout);


  document.getElementById("loginUser").addEventListener("keydown", function(e){ if(e.key==="Enter") document.getElementById("loginPass").focus(); });
  document.getElementById("loginPass").addEventListener("keydown", function(e){ if(e.key==="Enter") doLogin(); });

  updateAdminBadge();

  
  document.getElementById("navBook").addEventListener("click",  function(){ showSec("booking"); });
  document.getElementById("navAdmin").addEventListener("click", function(){ showSec("admin"); });

  
  document.getElementById("btn1to2").addEventListener("click", function(){ goStep(2); });
  document.getElementById("btn2back").addEventListener("click", function(){ goStep(1); });
  document.getElementById("btn2to3").addEventListener("click", function(){ goStep(3); });
  document.getElementById("btn3back").addEventListener("click", function(){ goStep(2); });
  document.getElementById("btnConfirm").addEventListener("click", confirmBooking);

  
  document.getElementById("btnReceipt").addEventListener("click", downloadReceipt);
  document.getElementById("btnNew").addEventListener("click", newBooking);

  
  document.getElementById("btnRefreshRecent").addEventListener("click", renderRecent);

  
  document.getElementById("iSport").addEventListener("change", refreshSlots);
  document.getElementById("iDate").addEventListener("change",  refreshSlots);

  document.getElementById("btnRefreshAdmin").addEventListener("click", renderAdmin);
  document.getElementById("btnCSV").addEventListener("click",   exportCSV);
  document.getElementById("btnClear").addEventListener("click", clearAll);
  document.getElementById("btnClearFilter").addEventListener("click", function(){
    document.getElementById("fSport").value="";
    document.getElementById("fDate").value="";
    renderAdmin();
  });
  document.getElementById("fSport").addEventListener("change", renderAdmin);
  document.getElementById("fDate").addEventListener("change",  renderAdmin);

  renderRecent();
});
