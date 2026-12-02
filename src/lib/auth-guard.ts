import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";

export interface AuthGuardSuccess {
  session: Session;
  userId: string;
}

export async function requireAuth(): Promise<AuthGuardSuccess | NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  return { session, userId: session.user.id };
}
