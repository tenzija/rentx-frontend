import { NextResponse } from "next/server";
import { isAuthedServer } from "@/lib/auth-server";

export async function GET() {
  return NextResponse.json({ authed: await isAuthedServer() });
}
