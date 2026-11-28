/* CoachControl lesson plans. Local-only; included in coachcontrol.data backups. */
const TrainingPlans = (() => {
  const validDate = (str) => /^\d{4}-\d{2}-\d{2}$/.test(str) &&
    !Number.isNaN(Date.parse(str)) &&
    new Date(str+"T00:00:00Z").toISOString().slice(0,10) === str;
  const chronological = (a,b) => (a.date+"T"+a.time).localeCompare(b.date+"T"+b.time);
  function mostRecentDone(rows, groupId, before = null) {
    return rows.filter(x => x.groupId === groupId && x.status === "done" &&
      (!before || chronological(x,before) < 0))
      .slice().sort(chronological).at(-1) || null;
  }
  function nextPlanned(rows, today, time = "00:00") {
    return rows.filter(x => x.status === "planned" && (x.date+"T"+x.time) >= today+"T"+time)
      .slice().sort(chronological)[0] || null;
  }
  return {validDate,mostRecentDone,nextPlanned,chronological};
})();
function lessonLabel(row) {
  const g=finance.groups.find(g=>g.id===row.groupId);
  return row.date.split("-").reverse().join(".") + (row.time ? " · "+row.time : "") +
    " · " + (g?.name || "Архивная группа");
}
function lessonRead(parent, row) {
  for (const [label,key] of [["Тема","topic"],["Техника","technique"],["Упражнения","drills"],["Заметки тренера","notes"]]) {
    const val=row[key].trim();
    if (!val) continue;
    const block=document.createElement("p");
    const title=document.createElement("strong");title.textContent=label+": ";
    const value=document.createElement("span");value.textContent=val;
    value.style.whiteSpace="pre-wrap";
    block.append(title,value);parent.appendChild(block);
  }
}
function lessonDetails(row) {
  const content=modal("Тренировка · "+lessonLabel(row));
  const status=document.createElement("p");status.className="small";
  status.textContent=row.status==="done" ? "Проведена" : "Запланирована";
  content.appendChild(status);
  lessonRead(content,row);
  button(content,"Редактировать",()=>openLessonForm(row.id),null,"btn primary");
  button(content,"Повторить как новый план",()=>openLessonForm(null,row.id));
  const previous=TrainingPlans.mostRecentDone(trainingSessions,row.groupId,row);
  if (previous) button(content,"Предыдущая проведённая тренировка",()=>lessonDetails(previous));
}
function lessonFormField(parent,label,key,value,tag="textarea"){
  const l=document.createElement("label");
  l.className="field-label";l.textContent=label;
  const e=document.createElement(tag);e.id="lesson-"+key;e.value=value || "";
  e.maxLength=tag==="textarea"?3000:180;
  if (tag==="textarea") { e.rows=3;e.style.width="100%"; }
  else e.style.width="100%";
  l.appendChild(e);parent.appendChild(l);
  return e;
}
function openLessonForm(id=null, repeatId=null) {
  const original=trainingSessions.find(x=>x.id===id);
  const template=trainingSessions.find(x=>x.id===repeatId);
  const src=original||template;
  const content=modal(original?"Редактировать тренировку":repeatId?"Повторить план":"Новый план тренировки");
  const groups=finance.groups.filter(g=>!g.archived || g.id===src?.groupId);
  if (!groups.length){empty(content,"Сначала создайте группу.");return;}
  const select=lessonFormField(content,"Группа","groupId",src?.groupId||selectedGroupId||groups[0].id,"select");
  groups.forEach(g=>{const option=document.createElement("option");option.value=g.id;option.textContent=g.name;select.appendChild(option);});
  select.value=src?.groupId||selectedGroupId||groups[0].id;
  const date=document.createElement("input");date.type="date";date.id="lesson-date";
  date.value=original?.date || new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const datelabel=document.createElement("label");datelabel.className="field-label";datelabel.textContent="Дата";datelabel.appendChild(date);content.appendChild(datelabel);
  const time=document.createElement("input");time.type="time";time.id="lesson-time";time.value=original?.time||"17:00";
  const timelabel=document.createElement("label");timelabel.className="field-label";timelabel.textContent="Время";timelabel.appendChild(time);content.appendChild(timelabel);
  const status=document.createElement("select");status.id="lesson-status";
  for(const [key,name] of [["planned","Запланировано"],["done","Проведено"]]){
    const op=document.createElement("option");op.value=key;op.textContent=name;status.appendChild(op);
  }
  status.value=original?.status||"planned";
  const statlabel=document.createElement("label");statlabel.className="field-label";statlabel.textContent="Статус занятия";statlabel.appendChild(status);content.appendChild(statlabel);
  const topic=lessonFormField(content,"Тема","topic",src?.topic,"input");
  const technique=lessonFormField(content,"Техника (что изучали)","technique",src?.technique);
  const drills=lessonFormField(content,"Упражнения / отработка","drills",src?.drills);
  const notes=lessonFormField(content,"Заметки и что повторить в следующий раз","notes",src?.notes);
  const previousBox=document.createElement("div");previousBox.className="card";
  content.appendChild(previousBox);
  const showPrevious=()=>{
    previousBox.replaceChildren();
    const before={date:date.value,time:time.value};
    const last=TrainingPlans.mostRecentDone(trainingSessions,select.value,before);
    const heading=document.createElement("strong");heading.textContent="Что было на прошлой тренировке";
    previousBox.appendChild(heading);
    if(last){
      const d=document.createElement("p");d.className="small";d.textContent=lessonLabel(last);previousBox.appendChild(d);
      lessonRead(previousBox,last);
      button(previousBox,"Скопировать прошлый план",()=>{
        topic.value=last.topic;technique.value=last.technique;drills.value=last.drills;notes.value=last.notes;
      });
    } else {
      const p=document.createElement("p");p.textContent="Для этой группы предыдущих проведённых тренировок нет.";
      previousBox.appendChild(p);
    }
  };
  select.onchange=showPrevious;date.onchange=showPrevious;time.onchange=showPrevious;
  showPrevious();
  button(content,"Сохранить тренировку",async()=>{
    if(!TrainingPlans.validDate(date.value) || !/^\d{2}:\d{2}$/.test(time.value) || !topic.value.trim()){
      alert("Укажите дату, время и тему тренировки.");return;
    }
    const value={id:original?.id||crypto.randomUUID(),groupId:select.value,
      date:date.value,time:time.value,status:status.value,
      topic:topic.value.trim(),technique:technique.value.trim(),
      drills:drills.value.trim(),notes:notes.value.trim()};
    if(original){
      trainingSessions=trainingSessions.map(x=>x.id===original.id?value:x);
    }else trainingSessions=[...trainingSessions,value];
    if(await save()) {closeFinancialModal();render();}
  },null,"btn primary");
}
function renderTrainingPlans(tools,list) {
  button(tools,"Запланировать тренировку",()=>openLessonForm(), "plus", "btn primary");
  const intro=document.createElement("p");intro.className="small";
  intro.textContent="Планы и проведённые занятия по группам. Откройте запись, чтобы увидеть техники и заметки.";
  tools.appendChild(intro);
  const filter=document.createElement("select");filter.id="trainingGroupFilter";
  filter.setAttribute("aria-label","Группа для истории тренировок");
  const all=document.createElement("option");all.value="";all.textContent="Все группы";filter.appendChild(all);
  finance.groups.forEach(g=>{const o=document.createElement("option");o.value=g.id;o.textContent=g.name;filter.appendChild(o);});
  filter.value=window.trainingFilterGroup||"";
  filter.onchange=()=>{window.trainingFilterGroup=filter.value;render();};
  tools.appendChild(filter);
  list.className="students-grid";
  const rows=trainingSessions.filter(x=>!filter.value||x.groupId===filter.value)
    .slice().sort((a,b)=>-TrainingPlans.chronological(a,b));
  if(!rows.length){empty(list,"Планов пока нет. Создайте первую тренировку.");return;}
  for(const row of rows) {
    const card=document.createElement("button");card.className="tile";
    const title=document.createElement("strong");title.textContent=row.topic;
    const meta=document.createElement("span");meta.className="small";meta.style.display="block";
    meta.textContent=lessonLabel(row)+" · "+(row.status==="done"?"Проведена":"Запланирована");
    const detail=document.createElement("span");detail.className="small";detail.style.display="block";
    detail.textContent=row.technique.slice(0,110);
    const body=document.createElement("span");body.append(title,meta,detail);
    card.appendChild(body);card.onclick=()=>lessonDetails(row);list.appendChild(card);
  }
}
function renderTrainingHome(parent) {
  const now=new Date();
  const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  const clock=[String(now.getHours()).padStart(2,"0"),String(now.getMinutes()).padStart(2,"0")].join(":");
  const next=TrainingPlans.nextPlanned(trainingSessions,day,clock);
  const previous=trainingSessions.filter(x=>x.status==="done").slice().sort((a,b)=>-TrainingPlans.chronological(a,b))[0];
  const box=document.createElement("div");box.className="card";
  const title=document.createElement("h2");title.textContent="Тренировки";box.appendChild(title);
  const line=document.createElement("p");
  line.textContent="Следующая: "+(next?lessonLabel(next)+" · "+next.topic:"пока не запланирована")+
    ". Последняя проведённая: "+(previous?lessonLabel(previous)+" · "+previous.topic:"нет записей");
  box.appendChild(line);
  button(box,"Открыть журнал тренировок",()=>navigate("training"));
  if(previous)button(box,"Что было в прошлый раз",()=>lessonDetails(previous));
  parent.appendChild(box);
}
if(typeof module!=="undefined"&&module.exports)module.exports=TrainingPlans;
