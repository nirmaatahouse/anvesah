import bcrypt from "bcryptjs";
import { prisma } from "@/db/prisma/client";

export async function verifyCredentials(
  email: string,
  password: string
): Promise<{
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: string;
  username: string | null;
} | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      username: true,
      passwordHash: true,
      isActive: true,
      isBanned: true,
    },
  });

  if (!user || !user.passwordHash) return null;
  if (!user.isActive || user.isBanned) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    role: user.role,
    username: user.username,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function createUser(data: {
  email: string;
  name: string;
  password: string;
  username?: string;
}): Promise<{ id: string; email: string }> {
  const passwordHash = await hashPassword(data.password);

  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      name: data.name,
      username: data.username,
      passwordHash,
    },
    select: { id: true, email: true },
  });

  return user;
}
