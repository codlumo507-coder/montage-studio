(function(){
  var MODELS=["gemini-4-hydrogen","gemini-3.8-flash"];
  var SK_KEY="nle-skills-v1", SK_SEED=[
    {id:"sk_safwa",name:"ستايل ريلز الصفوة",on:true,text:"ريلز الصفوة: 15 ثانية، فويس أوفر عربي وليس مكتوب على الشاشة ككلام فقط. كابشن بكلمة كبيرة في السطر والباقي صغير. خط Cairo للحروف العربية وكل الحروف متصلة. ابعد النص عن حدود الفريم. فيديو حقيقي مش صور ثابتة، ومشاهد B-roll كتير لكل وجهة من غير أي كتابة محروقة فيها. انتقالات فيها شد. من غير كارت نهاية ومن غير أسعار."},
    {id:"sk_codlumo",name:"ستايل ريلز كودلومو",on:true,text:"ريلز كودلومو: هوية الموقع — ورق كريمي 243,232,213 بنقاط خفيفة 232,221,202، كروت ملزوقة مايلة بحواف حبر وظل مزحوم، ليبلات أحمر وأصفر بخط Lalezar، عربي عريض، وسكرين شوت حقيقي من الموقع. لوجو صغير في الركن من أول الفيديو لحد 13.7، وكارت نهاية باللوجو الكبير والاسم والتاج والهاندل. النص كله جوه الليبلات، مفيش نص على الفريم مباشرة."}
  ];
  function loadSkills(){try{var s=JSON.parse(localStorage.getItem(SK_KEY)||"null");if(!s||!s.length){s=SK_SEED.slice();saveSkills(s);}return s;}catch(e){return SK_SEED.slice();}}
  function saveSkills(s){try{localStorage.setItem(SK_KEY,JSON.stringify(s));}catch(e){}}
  var FILES={};
  try{document.addEventListener("change",function(e){var t=e.target;if(t&&t.type==="file"&&t.files){for(var i=0;i<t.files.length;i++){FILES[t.files[i].name]=t.files[i];}}},true);}catch(e){}
  function findFile(name){if(!name)return null;if(FILES[name])return FILES[name];var m=String(name).replace(/^\d+-/,"");if(FILES[m])return FILES[m];for(var k in FILES){if(k.replace(/^\d+-/,"")===m)return FILES[k];}return null;}
  function toDataUrl(blob){return new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(fr.result);};fr.onerror=function(){res(null);};fr.readAsDataURL(blob);});}
  function key(){try{return localStorage.getItem("geminiKey")||"";}catch(e){return "";}}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function css(){
    var s=document.createElement("style");
    s.textContent=".ai2{margin:0 0 10px}.ai2 textarea{width:100%;min-height:56px;background:#11151c;color:#e9e4d8;border:1px solid #2a3140;border-radius:8px;padding:8px;font:14px Cairo,system-ui;direction:rtl;resize:vertical}.ai2 .row{display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap}.ai2 button{font:13px Cairo,system-ui;border-radius:8px;border:1px solid #2a3140;background:#1b212b;color:#e9e4d8;padding:6px 10px;cursor:pointer}.ai2 button.pri{background:#2563eb;border-color:#2563eb}.ai2 button:disabled{opacity:.5;cursor:default}.ai2 .sk{border:1px solid #2a3140;border-radius:8px;padding:6px;margin-top:6px;direction:rtl;font:12px Cairo,system-ui}.ai2 .sk b{font-size:13px}.ai2 .sk .txt{display:none}.ai2 .plan{border:1px solid #2a3140;border-radius:8px;margin-top:8px;padding:8px;direction:rtl;font:12px Cairo,system-ui}.ai2 .act{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #222834}.ai2 .act:last-child{border-bottom:0}.ai2 .act .d{flex:1}.ai2 .act .why{color:#8b93a1;font-size:11px}.ai2 .ok{color:#7ee2a8}.ai2 .bad{color:#f08a8a}.ai2 img.th{width:64px;height:38px;object-fit:cover;border-radius:4px}";
    document.head.appendChild(s);
  }
  function callGemini(body){
    var k=key(); if(!k) return Promise.reject(new Error('محتاج مفتاح Google من زرار "مفتاح Google" فوق'));
    var i=0;
    function go(){
      var m=MODELS[i];
      return fetch("https://generativelanguage.googleapis.com/v1beta/models/"+m+":generateContent?key="+encodeURIComponent(k),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(o){
        if(o.ok){var t=((((o.j.candidates||[])[0]||{}).content||{}).parts||[]).map(function(p){return p.text||"";}).join("");if(t.trim())return t;throw new Error("رد فاضي من الموديل");}
        var msg=(o.j.error&&o.j.error.message)||("خطأ من جوجل: "+o.status);
        if(i<MODELS.length-1){i++;return go();}
        throw new Error(msg);
      });
    }
    return go();
  }
  var SCHEMA={type:"OBJECT",properties:{
    reply:{type:"STRING"},
    actions:{type:"ARRAY",items:{type:"OBJECT",properties:{
      type:{type:"STRING"}, reason:{type:"STRING"},
      clip:{type:"INTEGER"}, start:{type:"NUMBER"}, end:{type:"NUMBER"},
      t0:{type:"NUMBER"}, t1:{type:"NUMBER"}, text:{type:"STRING"},
      pos:{type:"STRING"}, size:{type:"NUMBER"}, color:{type:"STRING"},
      at:{type:"NUMBER"}, dur:{type:"NUMBER"}, query:{type:"STRING"}
    },required:["type","end"]}}
  },required:["reply","actions"]};
  function summary(p){
    var L=[], clips=(p.clips||[]).map(function(c,i){return "#"+i+" "+c.kind+" "+(c.label||"")+" من "+c.start.toFixed(2)+" ل "+c.end.toFixed(2)+" (pos "+(c.pos||0).toFixed(2)+", مسار "+c.track+")";});
    L.push("المشروع: مدة "+(p.media?p.media.duration.toFixed(2):"?")+" ثانية، "+(p.media?p.media.W+"x"+p.media.H:"?")+"، "+(p.clips||[]).length+" مقطع، "+(p.caps||[]).length+" كابشن، "+(p.gfx||[]).length+" عنصر جرافيك.");
    if(clips.length)L.push("المقاطع:\n"+clips.join("\n"));
    var caps=(p.caps||[]).slice(0,40).map(function(c){return "["+c.t0.toFixed(2)+"-"+c.t1.toFixed(2)+"] "+c.text;});
    if(caps.length)L.push("الكابشن:\n"+caps.join("\n"));
    return L.join("\n");
  }
  function build(p,instr,skills){
    var sys="أنت مساعد مونتاج جوه محرر فيديو عربي. بتنفّذ طلب المستخدم على المشروع وترجع JSON فيه reply (سطر أو اتنين بالعربي المصري تشرح اللي هتعمله) و actions (خطوات محددة).\nأنواع الـ actions المسموحة فقط، وكل action لازم يكون فيه كل حقوله:\n- trim: {type:'trim', clip: رقم المقطع, start: رقم, end: رقم, reason}. start و end بالثواني على السورس، و end لازم يكون رقم فعلي مش فاضي.\n- caption: {type:'caption', t0, t1, text, reason}.\n- text: {type:'text', t0, t1, text, pos: top|middle|bottom, size: رقم بالبكسل, color: #rrggbb, reason}.\n- broll: {type:'broll', at, dur, query, reason}. dur من 1.5 ل 4، query كلمتين إنجليزي محددين.\nقواعد: reply فيه سطر أو اتنين بس، ومتكتبش فيه أي تغيير مش موجود في actions. نفّذ كل حاجة في الطلب، كل جزء من الطلب = action لوحده، ومتسيبش حقل ناقص. الأرقام ثواني عشرية محسوبة من بيانات المشروع فوق. متعملش أكتر من 6 خطوات. متضيفش كلام من عندك في الكابشن. لو الطلب مش واضح ارجع actions فاضية واسأل في reply.\n";
    var sk=skills.filter(function(s){return s.on;}).map(function(s){return "- "+s.name+": "+s.text;}).join("\n");
    if(sk) sys+="\nمهارات مفعّلة لازم تلتزم بها في كل خطوة:\n"+sk+"\n";
    sys+="\n"+summary(p)+"\n\nطلب المستخدم: "+(instr||"");
    return {contents:[{parts:[{text:sys}]}],generationConfig:{temperature:0.25,responseMimeType:"application/json",responseSchema:SCHEMA}};
  }
  function describe(a){
    if(a.type==="trim"){var ok=isFinite(a.start)&&isFinite(a.end);return "قص المقطع #"+(a.clip!=null?a.clip:"?")+" من "+(isFinite(a.start)?a.start:"؟")+" ل "+(isFinite(a.end)?a.end:"؟")+" ثانية"+(ok?"":" — ناقص، مش هيتطبق");}
    if(a.type==="caption")return "كابشن "+a.t0+"–"+a.t1+"s: "+a.text;
    if(a.type==="text")return "نص "+(a.pos||"middle")+" "+a.t0+"–"+a.t1+"s: "+a.text;
    if(a.type==="broll")return "مشهد بديل عند "+a.at+"s لمدة "+a.dur+"s: "+a.query;
    return a.type;
  }
  function applyPlan(p,acts){
    var q=JSON.parse(JSON.stringify(p));
    q.clips=q.clips||[];q.caps=q.caps||[];q.gfx=q.gfx||[];
    var n=Date.now()%1e6, notes=[];
    acts.forEach(function(a,k){
      if(a.type==="trim"&&q.clips[a.clip]&&isFinite(a.start)&&isFinite(a.end)){var c=q.clips[a.clip];if(isFinite(a.start))c.start=+a.start;if(isFinite(a.end))c.end=+a.end;else {notes.push("قص ناقص");}if(c.end<=c.start)c.end=c.start+0.5;if(isFinite(a.end))notes.push("قص");}
      else if(a.type==="caption"){q.caps.push({id:"ai"+(n+k),t0:+a.t0,t1:+a.t1,text:a.text||"",style:null});notes.push("كابشن");}
      else if(a.type==="text"){
        var y=a.pos==="top"?0.16:(a.pos==="bottom"?0.82:0.5);
        q.gfx.push({id:"ait"+(n+k),kind:"text",t0:+a.t0,t1:+a.t1,x:0.5,y:y,w:0.86,h:0.12,s:1,rot:0,op:1,fill:a.color||"#ffffff",stroke:"#000",strokeW:0,text:a.text||"",size:Math.max(3,Math.min(12,(isFinite(a.size)&&a.size<40)?a.size:6)),track:"v2",
          kf:{op:[{t:0,v:0,e:"ease"},{t:0.15,v:1,e:"ease"}],s:[{t:0,v:0.8,e:"back"},{t:0.3,v:1,e:"back"}]}});notes.push("نص");}
    });
    return {proj:q,notes:notes};
  }
  function prepSources(p){
    var srcs=(p.sources||[]);
    if(!srcs.length)return Promise.resolve(p);
    return Promise.all(srcs.map(function(s){
      var h=s&&typeof s.host==="string"?s.host:"";
      if(h.indexOf("data:")===0||h.indexOf("http")===0)return true;
      if(h.indexOf("blob:")===0){
        return fetch(h).then(function(r){return r.blob();}).then(toDataUrl).then(function(d){if(d)s.host=d;return !!d;}).catch(function(){return false;});
      }
      var f=findFile(s&&s.name);
      if(f)return toDataUrl(f).then(function(d){if(d)s.host=d;return !!d;});
      return false;
    })).then(function(){return p;});
  }
  function brollFetch(query){
    return fetch("https://coverr.co/api/videos?query="+encodeURIComponent(query)+"&page=1").then(function(r){if(!r.ok)throw new Error("بحث المشاهد رجع "+r.status);return r.json();})
    .then(function(j){
      var hits=(j.hits||[]).filter(function(h){return !h.is_premium&&h.state==="published";}).map(function(h){
        var d=parseFloat(h.duration)||0, v=!!h.is_vertical, s=0;
        if(v)s+=3; if(d>=3&&d<=12)s+=2; s+=Math.min(2,(h.downloads||0)/2000);
        return {h:h,dur:d,vert:v,score:s};
      }).sort(function(a,b){return b.score-a.score;});
      return hits.slice(0,4).map(function(x){return {title:x.h.title||x.h.base_filename,dur:x.dur,thumb:x.h.thumbnail||x.h.poster,url:"https://cdn.coverr.co/videos/"+x.h.base_filename+"/1080p.mp4"};});
    });
  }
  function addBroll(p,url,at,dur){
    return fetch(url).then(function(r){if(!r.ok)throw new Error("مقدرتش أنزّل المشهد");return r.blob();}).then(function(b){
      var host=URL.createObjectURL(b), id="ais"+Math.floor(Math.random()*1e9);
      p.sources=p.sources||[];
      p.sources.push({id:id,name:"broll.mp4",dur:dur,W:1080,H:1920,audioOnly:false,thumb:null,host:host});
      p.clips.push({id:"aic"+Math.floor(Math.random()*1e9),kind:"broll",srcId:id,url:null,start:0,end:dur,label:"B-roll",pos:+at,track:"v2"});
      return p;
    });
  }
  function syncBin(on){
    ["px-box","mc-box","bin-list"].forEach(function(id){var e=document.getElementById(id);if(e)e.style.display=on?"none":"";});
    var hd=document.querySelector(".bin-head"); if(hd)hd.style.display=on?"none":"";
    var sc=document.querySelector(".pane.scopes-pane");
    if(sc){sc.style.display=on?"none":"";var sp=sc.nextElementSibling;if(sp&&sp.classList&&sp.classList.contains("split"))sp.style.display=on?"none":"";}
    var pane=document.querySelector(".bin.pane");
    if(pane)pane.style.overflow=on?"auto":"";
    var col=document.querySelector(".col.col-left");
    if(col){col.style.width=on?"340px":"";col.style.minWidth=on?"340px":"";}
  }
  function mount(){
    if(document.getElementById("ai2-box"))return true;
    var agentPanel=document.getElementById("panel-agent"); if(!agentPanel)return false;
    var panel=document.getElementById("panel-ai2");
    if(!panel){
      panel=document.createElement("div"); panel.className="panel hidden"; panel.id="panel-ai2";
      agentPanel.parentNode.appendChild(panel);
      var rail=agentPanel.parentNode;
      var tab=document.createElement("button");
      tab.type="button"; tab.className="tab"; tab.dataset.tab="ai2"; tab.textContent="✨ الإيجنت";
      var anchor=rail.querySelector('.tab[data-tab="agent"]');
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(tab,anchor.nextSibling); else rail.insertBefore(tab,rail.firstChild);
      tab.onclick=function(){
        [].forEach.call(document.querySelectorAll(".tab[data-tab]"),function(b){b.classList.toggle("active",b===tab);});
        [].forEach.call(document.querySelectorAll(".panel"),function(p2){p2.classList.toggle("hidden",p2.id!=="panel-ai2");});
        syncBin(true);
      };
    }
    css();
    try{
      var strip=document.querySelector(".tabs");
      if(strip&&!strip.__ai2w){strip.__ai2w=1;strip.addEventListener("click",function(e){var b=e.target&&e.target.closest?e.target.closest(".tab[data-tab]"):null;if(b&&b.dataset.tab!=="ai2")syncBin(false);},true);}
    }catch(e){}
    var box=el("div","ai2 block"); box.id="ai2-box"; box.style.flex="0 0 auto";
    box.appendChild(el("h3",null,"اطلب من الإيجنت"));
    var hint=el("p","hint","اكتب طلبك عربي أو إنجليزي، وأنا أجهّز الخطوات وأستنى موافقتك.");
    box.appendChild(hint);
    var ta=el("textarea"); ta.id="ai2-instr"; ta.placeholder="مثال: اقصر الفيديو شوية، حط كابشن للكلام، وزوّد مشهد بديل عند 6 ثواني"; box.appendChild(ta);
    var row=el("div","row");
    var run=el("button","pri","نفّذ الطلب"); run.id="ai2-run"; row.appendChild(run);
    var st=el("span","hint",""); st.id="ai2-status"; row.appendChild(st);
    box.appendChild(row);
    var plan=el("div"); plan.id="ai2-plan"; box.appendChild(plan);
    var skHead=el("h3",null,"المهارات"); skHead.style.marginTop="14px"; box.appendChild(skHead);
    box.appendChild(el("p","hint","مهارات بتحفظها مرة والذكاء الاصطناعي يلتزم بيها في كل طلب. تقدر تقفلها أو تعدلها."));
    var skBox=el("div"); skBox.id="ai2-skills"; box.appendChild(skBox);
    var add=el("button",null,"+ أضف مهارة"); add.id="ai2-add"; box.appendChild(add);
    panel.appendChild(box);
    var editing=null;
    function drawSkills(){
      var s=loadSkills(); skBox.innerHTML="";
      s.forEach(function(sk){
        var d=el("div","sk");
        var head=el("div","row");
        var cb=document.createElement("input"); cb.type="checkbox"; cb.checked=!!sk.on;
        cb.onchange=function(){sk.on=cb.checked;saveSkills(s);};
        head.appendChild(cb); head.appendChild(el("b",null,sk.name));
        var ed=el("button",null,"تعديل"); ed.onclick=function(){openEditor(sk);};
        var dl=el("button",null,"حذف"); dl.onclick=function(){var t=loadSkills().filter(function(x){return x.id!==sk.id;});saveSkills(t);drawSkills();};
        head.appendChild(ed); head.appendChild(dl); d.appendChild(head);
        d.appendChild(el("div","txt",sk.text));
        skBox.appendChild(d);
      });
    }
    function openEditor(sk){
      var wrap=el("div","sk"); wrap.id="ai2-ed";
      var n=document.createElement("input"); n.value=sk?sk.name:""; n.placeholder="اسم المهارة"; n.style.cssText="width:100%;margin-bottom:6px;background:#11151c;color:#e9e4d8;border:1px solid #2a3140;border-radius:6px;padding:6px;direction:rtl";
      var t=document.createElement("textarea"); t.value=sk?sk.text:""; t.placeholder="قواعد المهارة"; t.style.minHeight="80px";
      var r=el("div","row");
      var sv=el("button","pri","حفظ"); var cn=el("button",null,"إلغاء");
      sv.onclick=function(){
        var all=loadSkills();
        if(sk){var i=all.findIndex(function(x){return x.id===sk.id;});all[i]={id:sk.id,name:n.value||sk.name,on:sk.on,text:t.value};}
        else all.push({id:"sk_"+Date.now(),name:n.value||"مهارة",on:true,text:t.value});
        saveSkills(all); wrap.remove(); drawSkills();
      };
      cn.onclick=function(){wrap.remove();};
      r.appendChild(sv); r.appendChild(cn); wrap.appendChild(n); wrap.appendChild(t); wrap.appendChild(r);
      var old=document.getElementById("ai2-ed"); if(old)old.remove();
      skBox.insertBefore(wrap,skBox.firstChild);
    }
    add.onclick=function(){openEditor(null);};
    drawSkills();
    var VERBS=/^(حط|ضيف|أضف|اضف|زوّد|زود|اعمل|اقصر|قص|اقطع|شيل|احذف|غير|غيّر|حول|ساوي|نضف|ظبط|اضبط|كابشن|علق|صحح|بدل|بدّل)/;
    function splitInstr(t){
      var raw=String(t||"").split(/[،,؛\n+]| ثم | كمان | وبعدين | بعدين /);
      var out=[];
      raw.forEach(function(seg){
        var words=seg.trim().split(/\s+/),cur=[];
        words.forEach(function(w,i){
          if(i>0&&/^و/.test(w)&&VERBS.test(w.slice(1))&&cur.length){out.push(cur.join(" "));cur=[w.slice(1)];}
          else cur.push(w);
        });
        if(cur.length)out.push(cur.join(" "));
      });
      var res=out.map(function(s){return s.trim();}).filter(function(s){return s.split(/\s+/).length>=2;});
      return res.length?res:[String(t||"").trim()];
    }
    var KINDS=[{k:"broll",re:/مشهد بديل|b-?roll|برول/i},{k:"caption",re:/كابشن|سبتايتل|ترجمة|تترجم/i},{k:"trim",re:/اقصر|قص|اقطع|اختصار|اختصر|trim/i},{k:"text",re:/حط كلمة|نص|عنوان|كلمة/i}];
    function missedKinds(reply,acts){
      var have={};(acts||[]).forEach(function(a){have[a.type]=1;});
      var miss=[];
      KINDS.forEach(function(x){if(x.re.test(reply||"")&&!have[x.k])miss.push(x.k);});
      return miss;
    }
    var STATE={items:[],fails:[],reply:""};
    function labelFor(k){return k==="broll"?"مشهد بديل":k==="caption"?"كابشن":k==="trim"?"قص":k==="text"?"نص":k;}
    function actRow(it){
      var row2=el("div","act");
      var cb=document.createElement("input"); cb.type="checkbox"; cb.checked=true; cb.onchange=function(){it.on=cb.checked;};
      row2.appendChild(cb);
      var d=el("div","d"); d.appendChild(el("div",null,describe(it.a)));
      if(it.a.reason)d.appendChild(el("div","why",it.a.reason));
      if(it.a.type==="broll"){
        var br=el("div","row"); var find=el("button",null,"دوّر على مشاهد");
        var res=el("div","row");
        find.onclick=function(){
          find.disabled=true;res.innerHTML="بيدوّر...";
          brollFetch(it.a.query).then(function(list){
            res.innerHTML="";
            if(!list.length){res.textContent="مفيش نتايج";return;}
            list.forEach(function(v){
              var card=el("div","row");
              var im=document.createElement("img"); im.className="th"; im.src=v.thumb; im.loading="lazy";
              card.appendChild(im);
              var b=el("button",null,"اختار"); b.onclick=function(){it.clipPick=v;[].forEach.call(res.children,function(c){c.style.outline="";});card.style.outline="2px solid #2563eb";};
              card.appendChild(b); res.appendChild(card);
            });
          }).catch(function(e){res.textContent=e.message;});
        };
        br.appendChild(find); d.appendChild(br); d.appendChild(res);
      }
      row2.appendChild(d); return row2;
    }
    function render(){
      plan.innerHTML="";
      var box2=el("div","plan");
      if(STATE.reply)box2.appendChild(el("div",null,STATE.reply));
      if(!STATE.items.length&&!STATE.fails.length)box2.appendChild(el("div","why","مفيش خطوات مقترحة."));
      STATE.items.forEach(function(it){box2.appendChild(actRow(it));});
      STATE.fails.forEach(function(f){
        var row2=el("div","act");
        var d=el("div","d");
        d.appendChild(el("div","bad","لم يتطبق: "+f.label));
        if(f.reply)d.appendChild(el("div","why",f.reply));
        var rb=el("button",null,"أعد المحاولة");
        rb.onclick=function(){
          rb.disabled=true; rb.textContent="بفكر...";
          callGemini(build(window.__proj.snapshot(),f.part,loadSkills())).then(function(txt){
            var j=JSON.parse(txt),acts=j.actions||[];
            if(!acts.length){rb.textContent="لسه مفيش خطوات — جرّب تصيغها أوضح";rb.disabled=false;return;}
            var idx=STATE.fails.indexOf(f); if(idx>=0)STATE.fails.splice(idx,1);
            acts.forEach(function(a){STATE.items.push({a:a,on:true,clipPick:null});});
            render();
          }).catch(function(e){rb.textContent="وقف: "+e.message;rb.disabled=false;});
        };
        d.appendChild(rb); row2.appendChild(d); box2.appendChild(row2);
      });
      if(STATE.items.length){
        var go=el("button","pri","طبّق المعتمد");
        go.onclick=function(){
          var chosen=STATE.items.filter(function(x){return x.on;}).map(function(x){return x.a;});
          go.disabled=true; st.textContent="بطبّق...";
          var p2=window.__proj.snapshot();
          var res=applyPlan(p2,chosen);
          var brs=STATE.items.filter(function(x){return x.on&&x.a.type==="broll";});
          var chain=Promise.resolve(res.proj);
          brs.forEach(function(x){
            var v=x.clipPick,url=v?v.url:null;
            if(!url){chain=chain.then(function(pp){return brollFetch(x.a.query).then(function(list){if(!list||!list.length)throw new Error('مفيش مشهد بديل لـ «'+x.a.query+'» — دوّر واختار واحد بنفسك');return addBroll(pp,list[0].url,x.a.at,x.a.dur);});});}
            else chain=chain.then(function(pp){return addBroll(pp,url,x.a.at,x.a.dur);});
          });
          chain.then(function(pp){return prepSources(pp);}).then(function(pp){return window.__proj.apply(pp);}).then(function(){
            st.textContent="اتطبّق ✓"; STATE={items:[],fails:[],reply:""}; plan.innerHTML="";
          }).catch(function(e){st.textContent="وقف: "+e.message;go.disabled=false;});
        };
        box2.appendChild(go);
      }
      plan.appendChild(box2);
    }
    run.onclick=function(){
      var instr=ta.value.trim();
      if(!instr){st.textContent="اكتب طلب الأول";return;}
      if(!key()){st.textContent="محتاج مفتاح Google الأول";return;}
      var parts=splitInstr(instr);
      run.disabled=true;
      st.textContent=parts.length>1?("بفكر في "+parts.length+" طلبات، واحد ورا التاني..."):"بفكر...";
      plan.innerHTML="";
      STATE={items:[],fails:[],reply:""};
      var chain=Promise.resolve();
      parts.forEach(function(part){
        chain=chain.then(function(){
          return callGemini(build(window.__proj.snapshot(),part,loadSkills())).then(function(txt){
            var j=JSON.parse(txt),acts=j.actions||[],rep=j.reply||"";
            if(rep)STATE.reply+=(STATE.reply?"\n":"")+(parts.length>1?"• "+rep:rep);
            acts.forEach(function(a){STATE.items.push({a:a,on:true,clipPick:null});});
            if(!acts.length)STATE.fails.push({part:part,label:part.length>60?part.slice(0,60)+"…":part,reply:rep});
            missedKinds(rep,acts).forEach(function(k){
              if(acts.length)STATE.fails.push({part:part,label:labelFor(k)+" (الموديل قاله ومعملوش)",reply:rep});
            });
          }).catch(function(e){STATE.fails.push({part:part,label:part.length>60?part.slice(0,60)+"…":part,reply:"خطأ: "+e.message});});
        });
      });
      chain.then(function(){st.textContent="";render();}).then(function(){run.disabled=false;});
    };
    return true;
  }
  var tries=0;
  var iv=setInterval(function(){tries++;if(mount()||tries>60)clearInterval(iv);},500);
})();
