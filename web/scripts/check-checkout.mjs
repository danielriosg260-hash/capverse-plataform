import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import ts from "typescript";
const source=ts.transpile(fs.readFileSync("components/commerce/Cart.tsx","utf8"),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX});
function fixture({ refreshPrice=false, rejection=false }={}) {
 const states=[],refs=[],storage=new Map(),calls=[];let si=0,ri=0,refreshes=0;
 let items={"urban-noir":1};
 const variant={id:"urban-noir",nombre:"Test",imagen:"/editorial/coverflow/urban-001.webp",unitPriceCop:30000,stock:1,disponible:true};
 const product={id:"urban-001",slug:"urban-cap-classic",nombre:"Test",precio:30000,variantes:[variant]};
 const catalogue={source:"remote",products:[product],refresh:async()=>{refreshes++;if(refreshPrice)variant.unitPriceCop=32000;return catalogue;}};
 const dependencies={
  "react/jsx-runtime":{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},
  "react":{useState:initial=>{const i=si++;if(!(i in states))states[i]=initial;return [states[i],v=>{states[i]=v;}];},useRef:initial=>refs[ri++]??=( {current:initial} )},
  "next/image":{default:"img"},"next/link":{default:"a"},"@/data/catalogo":{formatPrice:String},
  "./Catalogue":{useCatalogue:()=>catalogue},
  "./store":{cart:{use:()=>items,update:fn=>{items=fn(items);}},setQuantity:()=>{}},
  "./supabase":{cloudEnabled:true,useAccount:()=>({id:"test-owner"}),cloud:()=>({rpc:async(name,args)=>{
    calls.push(structuredClone(args));
    if(calls.length===1){if(rejection){variant.unitPriceCop=32000;return {error:{code:"P0002"}};}variant.stock=0;variant.disponible=false;variant.unitPriceCop=32000;throw Error("Response lost after commit");}
    return {error:null};
  }})},
 };
 const fixtureModule={exports:{}};
 vm.runInNewContext(source,{module:fixtureModule,exports:fixtureModule.exports,require:name=>dependencies[name],crypto:{randomUUID},sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 const render=()=>{si=0;ri=0;return fixtureModule.exports.Cart();};
 function button(node){if(!node||typeof node!=="object")return; if(node.props?.onClick&&String(node.props?.className).includes("action--primary"))return node;for(const child of [node.props?.children].flat(Infinity)){const found=button(child);if(found)return found;}}
 async function click(){const target=button(render());assert.ok(target&&!target.props.disabled,"Checkout should be available");target.props.onClick();for(let i=0;i<100&&states[0];i++)await new Promise(r=>setTimeout(r,2));assert.equal(states[0],false);}
 return {click,calls,storage,items:()=>items,refreshes:()=>refreshes,state:()=>states};
}
const uncertain=fixture();await uncertain.click();assert.equal(uncertain.calls.length,1);await uncertain.click();
assert.equal(uncertain.calls[1].request_id,uncertain.calls[0].request_id);
assert.equal(uncertain.calls[1].lines[0].quote,30000,"Retry must retain the original quote even after a price change");
assert.equal(uncertain.refreshes(),1,"Retry must bypass stock preflight after a committed reservation");
assert.equal(Object.keys(uncertain.items()).length,0);
const changed=fixture({refreshPrice:true});await changed.click();assert.equal(changed.calls.length,0,"A changed quote must require review");
const rejected=fixture({rejection:true});await rejected.click();assert.equal(rejected.storage.size,0,"Definitively rejected requests must release their retry ID");
await rejected.click();assert.notEqual(rejected.calls[0].request_id,rejected.calls[1].request_id);assert.equal(rejected.calls[1].lines[0].quote,32000);
console.log("Checkout adapter passed: lost response recovery, stock exhaustion, price changes, definitive rejection and retry IDs. RPC mocked.");
