const {test}=require("node:test");
const assert=require("node:assert/strict");
const T=require("../training-plans.js");
const rows=[
 {id:"a",groupId:"one",date:"2026-11-02",time:"17:00",status:"done"},
 {id:"b",groupId:"two",date:"2026-11-03",time:"17:00",status:"done"},
 {id:"c",groupId:"one",date:"2026-11-04",time:"17:00",status:"done"},
 {id:"d",groupId:"one",date:"2026-11-30",time:"17:00",status:"planned"},
];
test("last completed lesson is from same group and before new plan",()=>{
 assert.equal(T.mostRecentDone(rows,"one",{date:"2026-11-05",time:"17:00"}).id,"c");
 assert.equal(T.mostRecentDone(rows,"one",{date:"2026-11-04",time:"17:00"}).id,"a");
 assert.equal(T.mostRecentDone(rows,"two").id,"b");
 assert.equal(T.mostRecentDone(rows,"three"),null);
});
test("next upcoming planned lesson",()=>{
 assert.equal(T.nextPlanned(rows,"2026-11-28","18:00").id,"d");
 assert.equal(T.nextPlanned(rows,"2026-12-01","00:00"),null);
});
test("dates must be real",()=>{
 assert.equal(T.validDate("2026-02-29"),false);
 assert.equal(T.validDate("2024-02-29"),true);
 assert.equal(T.validDate("2026-11-28"),true);
});
