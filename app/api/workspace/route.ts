import { NextRequest, NextResponse } from "next/server";
import { createSession, execute, Fault, getWorkspace, sessionFor } from "../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cookie = "fasalflow_demo";
function unavailable() {
  return NextResponse.json({error:"Production services are not configured. See the integration guide."},{status:503});
}
function failure(error:unknown) {
  if(error instanceof Fault) return NextResponse.json({error:error.message},{status:error.status});
  console.error("Workspace operation failed",error);
  return NextResponse.json({error:"The workspace could not be updated. Please retry."},{status:500});
}
export async function GET(request:NextRequest) {
  if(process.env.FASALFLOW_MODE==="production") return unavailable();
  try {
    const token=request.cookies.get(cookie)?.value;
    let session=sessionFor(token);
    if(session) return NextResponse.json({workspace:getWorkspace(session)},{headers:{"Cache-Control":"no-store"}});
    const fresh=createSession();session=sessionFor(fresh)!;
    const response=NextResponse.json({workspace:getWorkspace(session)},{headers:{"Cache-Control":"no-store"}});
    response.cookies.set(cookie,fresh,{httpOnly:true,sameSite:"strict",secure:request.nextUrl.protocol==="https:",path:"/",maxAge:7*86400});
    return response;
  } catch(error){return failure(error);}
}
export async function POST(request:NextRequest) {
  if(process.env.FASALFLOW_MODE==="production") return unavailable();
  const origin=request.headers.get("origin");
  let validOrigin=false;
  try {
    const url=new URL(origin??"");
    const protocol=(request.headers.get("x-forwarded-proto")??request.nextUrl.protocol.replace(":","")).split(",")[0].trim();
    validOrigin=url.host===request.headers.get("host") && url.protocol===protocol+":";
  } catch {}
  if(!validOrigin) return NextResponse.json({error:"Invalid request origin."},{status:403});
  if(Number(request.headers.get("content-length")||0)>3200000) return NextResponse.json({error:"Request is too large."},{status:413});
  try {
    const token=request.cookies.get(cookie)?.value, session=sessionFor(token);
    if(!token || !session) throw new Fault("Session expired. Refresh to start a new demo.",401);
    const input=await request.json();
    if(!input || typeof input!=="object" || Array.isArray(input)) throw new Fault("Invalid request.");
    return NextResponse.json(execute(session,token,input),{headers:{"Cache-Control":"no-store"}});
  } catch(error){return failure(error);}
}
