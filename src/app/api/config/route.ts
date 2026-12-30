import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/types/writing";

export async function GET() {
  return NextResponse.json({
    hasServerApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    defaultModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  });
}
