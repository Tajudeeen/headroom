const origin = "https://useheadroom.vercel.app";
const choices = {
  pays: ["yes", "no", "prefer-not"],
  rating: ["1","2","3","4","5"],
  again: ["yes","maybe","no"],
  friction: ["none","bills","reserve","limit","review","trust","other"],
  stage: ["start","review","changed","complete"],
};

export function valid(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (!Object.entries(choices).every(([k,opts])=>opts.includes(data[k]))) return false;
  const metrics = Object.hasOwn(data,"seconds") || Object.hasOwn(data,"overLimit");
  if (Object.keys(data).length !== Object.keys(choices).length + (metrics ? 2 : 0)) return false;
  return !metrics || [data.seconds,data.overLimit].every((n,i)=>
    Number.isInteger(n) && n>=0 && n<=(i===0?86400:99));
}

export default {
  async fetch(request, env) {
    const headers = {"Access-Control-Allow-Origin":origin,"Cache-Control":"no-store",
      "Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
    const respond = status => new Response(null,{status,headers});
    if (request.headers.get("Origin")!==origin) return respond(403);
    if (new URL(request.url).pathname!=="/v1/feedback") return respond(404);
    if (request.method==="OPTIONS") return respond(204);
    if (request.method!=="POST") return respond(405);
    if (request.headers.get("Content-Type")!=="application/json") return respond(415);
    const size=Number(request.headers.get("Content-Length"));
    if (!size || size>512) return respond(413);
    const data=await request.json().catch(()=>null);
    if (!valid(data)) return respond(400);
    try {
      await env.REPLIES.put("v1/"+crypto.randomUUID(), JSON.stringify(data), {expirationTtl:2592000});
      return respond(201);
    } catch { return respond(503); }
  }
};
