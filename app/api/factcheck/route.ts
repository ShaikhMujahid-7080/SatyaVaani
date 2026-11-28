import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ error: 'Fact-check route not implemented yet.' }, { status: 501 });
}
