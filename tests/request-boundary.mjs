import {test} from "node:test";
import assert from "node:assert/strict";
import {boundedBody, checkDeclaredLength, nativeOnlyPaths} from "../lib/request-boundary.ts";
const url="http://localhost/api/example";
const req=(chunks,headers={})=>new Request(url,{method:"POST",headers,duplex:"half",
  body:new ReadableStream({start(c){for(const x of chunks)c.enqueue(new TextEncoder().encode(x));c.close();}})});
test("chunked request is bounded even without a declared length",async()=>{
  await assert.rejects(()=>boundedBody(req(["abc","def"]),5),e=>e.status===413);
  assert.equal(new TextDecoder().decode(await boundedBody(req(["abc","de"]),5)),"abcde");
});
test("oversized or malformed Content-Length is refused",()=>{
  assert.throws(()=>checkDeclaredLength(req([],{"content-length":"20"}),5),e=>e.status===413);
  assert.throws(()=>checkDeclaredLength(req([],{"content-length":"3abc"}),5),e=>e.status===400);
});
test("authorized multipart preserves file data after bounded read",async()=>{
  const f=new FormData();f.append("photo",new Blob(["sample"]), "photo.txt");
  const r=new Request(url,{method:"POST",body:f});
  const body=await boundedBody(r,1024);
  const copy=await new Response(body,{headers:{"Content-Type":r.headers.get("content-type")}}).formData();
  assert.equal(copy.get("photo").name,"photo.txt");
  assert.equal(await copy.get("photo").text(),"sample");
});
test("native Booksy-incompatible endpoints are guarded; owner content remains available",()=>{
  for(const x of ["book","move","slots","manage","review","status","retry","export"])assert(nativeOnlyPaths.has(x));
  for(const x of ["login","profile","upload","moderate","admin"])assert(!nativeOnlyPaths.has(x));
});
