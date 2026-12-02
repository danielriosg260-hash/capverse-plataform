import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
for(const file of [".env.backend-test.local",".env.local"])if(fs.existsSync(file))process.loadEnvFile(file);
const app=new URL(process.argv[2]??"http://localhost:3197");
const debug=new URL(process.argv[3]??"http://localhost:9353");
assert.ok(["localhost","127.0.0.1"].includes(app.hostname)&&["localhost","127.0.0.1"].includes(debug.hostname));
const credentials=["A","B"].map(n=>({email:process.env[`CAPVERSE_TEST_EMAIL_${n}`],password:process.env[`CAPVERSE_TEST_PASSWORD_${n}`]}));
assert.ok(credentials.every(c=>c.email&&c.password),"Two test accounts required; never print their credentials");
const pages=[];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function open(){
 const target=await(await fetch(new URL("/json/new?about:blank",debug),{method:"PUT"})).json();
 const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=()=>reject(Error("DevTools unavailable"));});
 let sequence=0;const pending=new Map();let errors=0,intercepted=0;const networkIssues=[];
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 socket.onmessage=({data})=>{const message=JSON.parse(data);if(message.id){const p=pending.get(message.id);pending.delete(message.id);if(message.error)p?.reject(Error("DevTools command failed"));else p?.resolve(message.result);}
  if(message.method==="Runtime.exceptionThrown")errors++;
  if(message.method==="Network.loadingFailed")networkIssues.push({error:message.params.errorText,blocked:message.params.blockedReason,cors:message.params.corsErrorStatus?.corsError});
  if(message.method==="Fetch.requestPaused"){
   const preflight=message.params.request.method==="OPTIONS";
   if(!preflight)intercepted++;
   const responseHeaders=[
    {name:"Content-Type",value:"application/json"},{name:"Access-Control-Allow-Origin",value:app.origin},
    {name:"Access-Control-Allow-Headers",value:"apikey,authorization,content-type,x-client-info,x-supabase-api-version"},
    {name:"Access-Control-Allow-Methods",value:"POST,OPTIONS"},
    {name:"Access-Control-Expose-Headers",value:"x-supabase-api-version"},
    {name:"x-supabase-api-version",value:"2024-01-01"},
   ];
   void call("Fetch.fulfillRequest",{requestId:message.params.requestId,responseCode:preflight?204:429,responseHeaders,
    ...(preflight?{}:{body:Buffer.from(JSON.stringify({code:"over_email_send_rate_limit",msg:"email rate limit exceeded"})).toString("base64")})});
  }

 };
 async function evaluate(expression){const response=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(response.exceptionDetails)throw Error("Browser evaluation failed; private details suppressed");return response.result?.value;}
 async function until(expression,label){const deadline=Date.now()+15000;while(Date.now()<deadline){if(await evaluate(expression))return;await pause(100);}throw Error(label);}
 async function go(route){await call("Page.navigate",{url:new URL(route,app).href});await until('document.readyState==="complete" && !!document.querySelector("main")',"Page unavailable");}
 const click=word=>evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.textContent.includes('+JSON.stringify(word)+')&&!b.disabled);if(!b)return false;b.click();return true})()');
 async function login(account){await until('(()=>{const f=document.querySelector("form.account-panel");return f&&Object.keys(f).some(k=>k.startsWith("__reactProps")&&typeof f[k]?.onSubmit==="function")})()',"Login form not hydrated");await evaluate('(()=>{document.querySelector("[name=email]").value='+JSON.stringify(account.email)+';document.querySelector("[name=password]").value='+JSON.stringify(account.password)+';const f=document.querySelector("form.account-panel");f.requestSubmit(f.querySelector("button.action"));})()');try{await until('!!document.querySelector("[name=displayName]")',"Real login failed");}catch{console.log("Network diagnostics",networkIssues);console.log("Login diagnostics",await evaluate('({feedback:document.querySelector(".lab-status")?.textContent,formValid:document.querySelector("form.account-panel")?.checkValidity()})'));throw Error("Real browser login failed");}}
 async function screenshot(name){await pause(450);const result=await call("Page.captureScreenshot",{format:"png"});const file=path.join(process.env.PUBLIC,"Documents","Wondershare","CreatorTemp","capverse-auth-"+name+".png");fs.writeFileSync(file,Buffer.from(result.data,"base64"));}
 await call("Network.enable");await call("Runtime.enable");await call("Page.enable");await call("Page.bringToFront");await call("Emulation.setDeviceMetricsOverride",{width:390,height:900,deviceScaleFactor:1,mobile:false});
 const page={target,socket,call,evaluate,until,go,click,login,screenshot,errors:()=>errors,intercepted:()=>intercepted};pages.push(page);return page;
}
try{
 const page=await open();await page.go("/cuenta");await page.login(credentials[0]);
 await page.call("Page.reload");await page.until('!!document.querySelector("[name=displayName]")',"Session did not survive reload");
 const original=await page.evaluate('document.querySelector("[name=displayName]").value');
 await page.evaluate('(()=>{const input=document.querySelector("[name=displayName]");input.value="CAPVERSE Browser QA";input.form.requestSubmit()})()');
 await page.until('document.querySelector(".lab-status").textContent.includes("Nombre de perfil guardado")',"Profile save failed");
 await page.call("Page.reload");await page.until('document.querySelector("[name=displayName]")?.value==="CAPVERSE Browser QA"',"Profile did not persist");
 await page.evaluate('(()=>{const input=document.querySelector("[name=displayName]");input.value='+JSON.stringify(original||"CAPVERSE QA")+';input.form.requestSubmit()})()');
 await page.until('document.querySelector(".lab-status").textContent.includes("Nombre de perfil guardado")',"Profile restore failed");
 const second=await open();await second.go("/cuenta");await second.until('!!document.querySelector("[name=displayName]")',"Session missing in second tab");
 assert.ok(await second.click("Cerrar sesi"));
 await second.until('!!document.querySelector("input[name=email]")',"Logout failed");
 await page.until('!!document.querySelector("input[name=email]")',"Logout did not propagate across tabs");
 await page.login(credentials[1]);
 assert.ok(await page.evaluate('[...document.querySelectorAll("h2")].some(h=>h.textContent==='+JSON.stringify(credentials[1].email)+')'),"Wrong account rendered");
 assert.ok(await page.click("Cerrar sesi"));await page.until('!!document.querySelector("input[name=email]")',"Second account logout failed");
 console.log("REAL browser PASS: two account logins, profile persistence, reload, second-tab session and propagated logout.");
 // Inject one known error; do not send signup/recovery requests to the real email service.
 await page.call("Fetch.enable",{patterns:[{urlPattern:"*supabase.co/auth/v1/signup*",requestStage:"Request"}]});
 assert.ok(await page.click("Crear una cuenta"));
 await page.evaluate('(()=>{document.querySelector("[name=email]").value="capverse-qa@example.invalid";document.querySelector("[name=password]").value="OnlyForInterceptedTest123!";const f=document.querySelector("form.account-panel");f.requestSubmit(f.querySelector("button.action"));})()');
 await page.until('document.querySelector(".lab-status").textContent.includes("servicio de correo")',"Email quota message missing");
 assert.equal(await page.evaluate('document.querySelector("button[value=recover]").disabled'),true);
 assert.equal(page.intercepted(),1);
 await page.evaluate('document.querySelector("[name=password]").value="";document.querySelector("[name=email]").value=""');
 await page.screenshot("429-mobile");
 assert.ok(await page.click("Ya tengo cuenta"));
 assert.equal(await page.evaluate('document.querySelector("form.account-panel button.action").disabled'),false,"Login must remain available during email cooldown");
 await page.call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});await page.screenshot("429-login-desktop");
 await page.call("Fetch.disable");
 await page.go("/cuenta#error=access_denied&error_code=otp_expired&error_description=PRIVATE_SENTINEL");
 await page.until('document.querySelector(".lab-status").textContent.includes("enlace")',"Expired link feedback missing");
 assert.equal(await page.evaluate('location.hash'),"");
 assert.equal(await page.evaluate('document.body.textContent.includes("PRIVATE_SENTINEL")'),false);
 await page.screenshot("expired-link");
 assert.equal(pages.reduce((n,p)=>n+p.errors(),0),0,"Unexpected JavaScript exception");
 console.log("INTERCEPTED browser PASS: 429 handled, email cooldown, login available, expired-link URL cleaned, no raw error text. No registration/recovery emails sent.");
}finally{
 for(const page of pages){page.socket.close();await fetch(new URL("/json/close/"+page.target.id,debug));}
}
