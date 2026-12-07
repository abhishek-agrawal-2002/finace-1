const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n);
async function api(url, options={}) {
  const response = await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
  const body = await response.json().catch(()=>({error:{message:"Server returned an unreadable response."}}));
  if(!response.ok) throw new Error(body.error?.message || "Request failed.");
  return body.data;
}
function message(id,text,error=false){$(id).textContent=text;$(id).className="message"+(error?" error":"");}
async function load(){
  try{
    const [accounts,beneficiaries,transactions,summary,disputes]=await Promise.all([
      api("/api/accounts"),api("/api/beneficiaries"),api("/api/transactions"),api("/api/reports/summary"),api("/api/disputes")
    ]);
    $("balance").textContent=money(accounts[0]?.balance||0);$("credits").textContent=money(summary.credits);
    $("debits").textContent=money(summary.debits);$("count").textContent=summary.transactionCount;
    $("beneficiary").innerHTML=beneficiaries.map(b=>`<option value="${b.id}">${escapeHtml(b.name)} · ${escapeHtml(b.bank)}</option>`).join("");
    $("transactions").innerHTML=transactions.map(t=>`<tr><td>${escapeHtml(t.description)}</td><td>${t.type}</td><td>${new Date(t.createdAt).toLocaleDateString()}</td><td><span class="status ${t.status}">${t.status}</span></td><td class="right">${t.type==="credit"?"+":"−"}${money(t.amount)}</td><td><button data-dispute="${t.id}">Dispute</button></td></tr>`).join("");
    $("disputeTransaction").innerHTML=transactions.map(t=>`<option value="${t.id}">${escapeHtml(t.description)} · ${money(t.amount)}</option>`).join("");
    $("disputes").textContent=disputes.length?`Submitted disputes: ${disputes.map(d=>d.id+" ("+d.status+")").join(", ")}`:"No disputes submitted.";
    document.querySelectorAll("[data-dispute]").forEach(b=>b.addEventListener("click",()=>{$("disputeTransaction").value=b.dataset.dispute;$("reason").focus();}));
  }catch(e){console.error(e);message("transferMessage","Could not load dashboard: "+e.message,true);}
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("transferForm").addEventListener("submit",async e=>{
  e.preventDefault();message("transferMessage","Submitting…");
  try{const result=await api("/api/transfers",{method:"POST",body:JSON.stringify({fromAccountId:"acc_demo_001",beneficiaryId:$("beneficiary").value,amount:Number($("amount").value),description:$("description").value||"Transfer"})});
    message("transferMessage",`Transfer completed. New simulated balance: ${money(result.availableBalance)}`);e.target.reset();await load();
  }catch(err){message("transferMessage",err.message,true);}
});
$("beneficiaryForm").addEventListener("submit",async e=>{
  e.preventDefault();message("beneficiaryMessage","Saving…");
  try{await api("/api/beneficiaries",{method:"POST",body:JSON.stringify({name:$("benName").value,accountNumber:$("benAccount").value,bank:$("benBank").value})});message("beneficiaryMessage","Beneficiary added.");e.target.reset();await load();}
  catch(err){message("beneficiaryMessage",err.message,true);}
});
$("disputeForm").addEventListener("submit",async e=>{
  e.preventDefault();message("disputeMessage","Submitting…");
  try{const result=await api("/api/disputes",{method:"POST",body:JSON.stringify({transactionId:$("disputeTransaction").value,reason:$("reason").value})});message("disputeMessage",`Dispute ${result.id} submitted.`);e.target.reset();await load();}
  catch(err){message("disputeMessage",err.message,true);}
});
$("refresh").addEventListener("click",load);
load();