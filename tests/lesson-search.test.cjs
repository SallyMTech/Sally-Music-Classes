const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const source = read("js/site.js"), html = read("harmony.html");
const lessonIds = [...html.matchAll(/<article class="lesson" id="(lesson-[^"]+)">/g)].map(m=>m[1]);
assert(lessonIds.length > 0, "real curriculum exists");
const from = source.indexOf("(function () {", source.indexOf("// Site-wide search"));
const to = source.indexOf("// Installable site (PWA)", from);
assert(from >= 0 && to > from, "actual search module located");
const registry = {};
class Element {
  constructor(tag) { this.tagName=tag; this.children=[]; this.attributes={}; this.events={}; this.value=""; this.classList={toggle(){}}; this.hidden=false; }
  set id(x) {this._id=x;registry[x]=this;} get id(){return this._id;}
  set innerHTML(x){this.children=[];} setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];} appendChild(c){this.children.push(c);}
  querySelector(){return null;} addEventListener(k,f){this.events[k]=f;}
  scrollIntoView(){} click(){this.clicked=true;}
}
const drawer = new Element("div"); drawer.id="siteDrawer";
const doc={documentElement:{lang:"ar"},createElement:t=>new Element(t),getElementById:id=>registry[id], addEventListener(k,f){this[k]=f;}};
vm.runInNewContext(source.slice(from,to),{document:doc,location:{pathname:"/harmony.html"}});
const input=registry.siteSearchInput,list=registry.siteSearchResults;
let count=0;
function check(c,l){assert(c,l);count++;}
function query(q,lang){doc.documentElement.lang=lang;doc["sally-lang"]();input.value=q;input.events.input();return list.children;}
function key(k){let prevented=false;input.events.keydown({key:k,preventDefault(){prevented=true;},stopPropagation(){}});return prevented;}
for(let i=1;i<=lessonIds.length;i++){
  for(const [lang,q] of [["en","lesson "+i],["ar","درس "+String(i).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d])],["he","שיעור "+i]]){
    const found=query(q,lang); check(found.length===1&&found[0].href==="harmony.html?lang="+lang+"#"+lessonIds[i-1],"exact numbered result "+q);
    check(found[0].textContent.startsWith(({en:"Lesson",ar:"درس",he:"שיעור"})[lang]+" "+i+" — "),"localized number label "+q);
  }
}
check(query("الدرس رقم ۳۰","ar")[0]?.href.endsWith("#"+lessonIds[29]),"alternate numeral script and Arabic lesson number");
check(query("lesson 999","en").length===0,"out-of-range lesson");
const matches=query("harmony","en");check(matches.length>2,"general subject query still works");
check(key("ArrowUp")&&input.attributes["aria-activedescendant"]==="siteSearchOpt"+(matches.length-1),"first up selects last");
key("ArrowDown");check(input.attributes["aria-activedescendant"]==="siteSearchOpt0","down wraps to first");
key("Enter");check(list.children[0].clicked,"enter selects current result");
key("Escape");check(input.value===""&&list.hidden&&input.attributes["aria-expanded"]==="false","escape closes result list");
query("bagrut","en");check(list.children.some(e=>e.href.includes("bagrut.html")),"existing indexed content remains searchable");
check(!drawer.children[0].children.some(el=>el.className==="site-search-hint"),"example prompt removed");
console.log(count+" lesson search checks passed");
