import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
for(const file of [".env.backend-test.local",".env.local"])if(fs.existsSync(file))process.loadEnvFile(file);
const file=".env.backend-test.local";
let email=process.env.CAPVERSE_TEST_EMAIL_SIGNUP;
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const mode=process.argv[2];
if(!["signup","open-confirm-link","check-confirmed","recover","check-reset"].includes(mode)){console.log("Use signup | open-confirm-link | check-confirmed | recover | check-reset. Only signup/recover send emails.");process.exit(2);}
if(mode==="signup"&&process.argv.includes("--fresh-alias")&&email&&[process.env.CAPVERSE_TEST_EMAIL_A,process.env.CAPVERSE_TEST_EMAIL_B].includes(email)){
 const [local,domain]=email.split("@");
 if(["gmail.com","googlemail.com"].includes(domain?.toLowerCase())){
  email=local.split("+")[0]+"+capverse-smtp-"+randomBytes(6).toString("hex")+"@"+domain;
  save("CAPVERSE_TEST_EMAIL_SIGNUP",email);
  console.log("A unique Gmail alias was saved privately; existing A/B accounts unchanged.");
 }
}
if(!url||!key||!email||[process.env.CAPVERSE_TEST_EMAIL_A,process.env.CAPVERSE_TEST_EMAIL_B].includes(email)){
 console.log("BLOCKED: set CAPVERSE_TEST_EMAIL_SIGNUP to a new owned mailbox/alias in .env.backend-test.local. No requests sent.");process.exit(2);
}
function save(name,value){
 const current=fs.existsSync(file)?fs.readFileSync(file,"utf8"):"";
 const entry=name+"="+JSON.stringify(value);
 const pattern=new RegExp("^"+name+"=.*$","m");
 fs.writeFileSync(file,pattern.test(current)?current.replace(pattern,entry):current.replace(/\s*$/,"")+"\n"+entry+"\n",{encoding:"utf8"});process.env[name]=value;
}
function password(name,create){
 let value=process.env[name];if(!value&&create){value="Cv!"+randomBytes(20).toString("hex")+"7a";save(name,value);}return value;
}
const origin="http://localhost:3196";
const make=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const client=make();
function requireOk(result,label){if(result.error){const code=/^[a-z0-9_]+$/.test(result.error.code??"")?result.error.code:"unclassified";throw Error(label+": "+code+" (HTTP "+(result.error.status??"unknown")+")");}return result.data;}
try{
 if(mode==="signup"){
  const response=await fetch(url+"/auth/v1/settings",{headers:{apikey:key},signal:AbortSignal.timeout(10000)});
  const settings=await response.json();if(!response.ok||settings.mailer_autoconfirm!==false)throw Error("Confirmation must remain enabled for this test");
  const pass=password("CAPVERSE_TEST_PASSWORD_SIGNUP",true);
  const data=requireOk(await client.auth.signUp({email,password:pass,options:{emailRedirectTo:origin+"/cuenta"}}),"Signup");
  if(data.session||data.user?.email_confirmed_at||!data.user?.identities?.length)throw Error("A fresh unconfirmed signup was not demonstrated; do not mark email delivery as passed");
  console.log("ACCEPTED: new unconfirmed signup; email requested. Password saved only in ignored local file. Inbox receipt and confirmation are NOT yet verified.");
 }else if(mode==="open-confirm-link"){
  const raw=process.env.CAPVERSE_TEST_CONFIRM_URL;if(!raw)throw Error("Save the private confirmation link first");
  let link;try{link=new URL(raw);}catch{throw Error("Invalid confirmation URL; value suppressed");}
  if(link.origin!==new URL(url).origin||link.pathname!=="/auth/v1/verify"||link.username||link.password)throw Error("Confirmation link does not point to this Supabase project's verify endpoint");
  const response=await fetch(link,{redirect:"manual",signal:AbortSignal.timeout(10000)});
  const target=response.headers.get("location");if(!target)throw Error("Verify endpoint returned HTTP "+response.status+" without a redirect");
  const destination=new URL(target);const fragment=new URLSearchParams(destination.hash.slice(1));
  const error=fragment.get("error_code")??destination.searchParams.get("error_code");
  if(error)throw Error("Verification redirect error: "+(/^[a-z0-9_]+$/.test(error)?error:"unclassified"));
  const token=fragment.get("access_token");
  if(token){const data=requireOk(await client.auth.getUser(token),"Identity after verification");
   if(data.user.email!==email)throw Error("The confirmation link belongs to a different test account");
   if(!data.user.email_confirmed_at)throw Error("Identity still not confirmed");
  }
  console.log("Verification link processed. Local return:",destination.origin===origin,"Account path:",destination.pathname==="/cuenta","No tokens printed. Run check-confirmed to certify the account.");
 }else if(mode==="check-confirmed"){
  const pass=password("CAPVERSE_TEST_PASSWORD_SIGNUP",false);if(!pass)throw Error("Missing private test password");
  requireOk(await client.auth.signInWithPassword({email,password:pass}),"Login after confirmation");
  const data=requireOk(await client.auth.getUser(),"Confirmed user");if(!data.user.email_confirmed_at)throw Error("Email still unconfirmed");
  console.log("PASS: new account confirmed and real password login succeeds. Record inbox receipt separately with the user.");
 }else if(mode==="recover"){
  if(!password("CAPVERSE_TEST_PASSWORD_SIGNUP",false))throw Error("Run and confirm signup first");
  password("CAPVERSE_TEST_PASSWORD_SIGNUP_NEXT",true);
  requireOk(await client.auth.resetPasswordForEmail(email,{redirectTo:origin+"/cuenta"}),"Recovery");
  console.log("ACCEPTED: recovery email requested. After receipt open the link and set the password stored as CAPVERSE_TEST_PASSWORD_SIGNUP_NEXT. Delivery/reset NOT yet verified.");
 }else{
  const next=password("CAPVERSE_TEST_PASSWORD_SIGNUP_NEXT",false),previous=password("CAPVERSE_TEST_PASSWORD_SIGNUP",false);
  if(!next||!previous)throw Error("Private reset passwords missing");
  requireOk(await client.auth.signInWithPassword({email,password:next}),"Login with reset password");
  if(next!==previous){const old=make();const denied=await old.auth.signInWithPassword({email,password:previous});
   if(denied.error?.code!=="invalid_credentials"){await old.auth.signOut({scope:"local"});throw Error("Old password rejection not demonstrated");}
   save("CAPVERSE_TEST_PASSWORD_SIGNUP",next);
   console.log("PASS: reset password signs in; original password is rejected. Private test password updated locally.");
  }else console.log("PASS: current reset password signs in. Old-password rejection was not repeated because local credentials were already updated.");
 }
}catch(error){console.error("EMAIL TEST:",error instanceof Error?error.message:"Failed; private details suppressed");process.exitCode=1;}
finally{await client.auth.signOut({scope:"local"});}
