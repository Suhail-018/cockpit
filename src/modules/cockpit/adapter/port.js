/* ===================== Four Winds cockpit · what the port adds inside the page =====================
   Loaded after the desks, before start.js. Everything here exists because the cockpit now has real accounts. */
/* the person menu: with real sign-in it shows who you are and signs you out; demo mode keeps "Work as" */
function accountPop(a){const p=meS();openPop(a,`<h4>SIGNED IN</h4><ul><li><button type="button" disabled>${av(p.id,32)}<span><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span></button></li></ul><div style="padding:0 16px 14px;display:grid;gap:8px"><button class="btn out sm" type="button" id="fwOut">${ic('i-close')}Sign out</button></div>`,'above');
 $('#fwOut').onclick=async()=>{closePop();try{await fetch('/api/cockpit/auth/sign-out',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'})}catch(e){}location.href='/cockpit/sign-in'}}
