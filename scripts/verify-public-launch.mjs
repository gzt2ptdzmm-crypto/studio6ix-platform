// Read-only HTTP verification of the Booksy-first release. No appointment or
// customer information is submitted. Run with node scripts/verify-public-launch.mjs https://...
import assert from "node:assert/strict";
const base=new URL(process.argv[2] || "http://127.0.0.1:3000").origin;
const booksy="https://booksy.com/en-ca/23783_studio-6ix_barbershop_869734_caledon";
const permanent=process.env.VERIFY_INDEXABLE==="true";
const skipHealth=process.env.VERIFY_SKIP_HEALTH==="true";
const get=(path,opts={})=>fetch(base+path,{redirect:"manual",signal:AbortSignal.timeout(30_000),...opts});
const homepage=await get("/");
assert.equal(homepage.status,200);
const html=await homepage.text();
for(const x of ["Studio 6IX","403 Dougall Ave","Popular Booksy-listed services","Trimmer","Ustra","Scissors",booksy]) assert(html.includes(x),x);
const robots=await (await get("/robots.txt")).text();
const sitemap=await (await get("/sitemap.xml")).text();
if(permanent){
  assert(html.includes('rel="canonical"'));
  assert(html.includes('HairSalon'));
  assert(robots.includes("Sitemap: "+base+"/sitemap.xml"));
  assert(sitemap.includes(base+"/"));
}else{
  assert(html.includes('noindex'));
  assert.match(robots,/Disallow: \/\s*(\r?\n|$)/);
}
const admin=await get("/admin");
assert.equal(admin.status,200);
assert.match(admin.headers.get("x-robots-tag")||"",/noindex/);
const book=await get("/book");
assert.equal(book.status,307);
assert.equal(book.headers.get("location"),booksy);
const model=await get("/studio.glb");
assert.equal(model.status,200);
const bytes=new Uint8Array(await model.arrayBuffer());
assert.equal(new TextDecoder().decode(bytes.slice(0,4)),"glTF");
if(!skipHealth)assert.equal((await get("/health")).status,200);
// Production endpoints must refuse a native booking before any database write.
// The empty body is deliberate and cannot create a booking even if gate were absent.
for(const path of ["book","move","slots","manage","review","status","retry"]){
  const response=await get("/api/"+path,{method:"POST",headers:{"Origin":base,"Content-Type":"application/json"},body:"{}"});
  assert.equal(response.status,409,"Expected Booksy guard on "+path);
}
console.log("PASS: public menu, 3D asset, search safeguards, admin privacy and Booksy-only booking." + (skipHealth ? " Database health skipped for local test." : " Database health verified."));
