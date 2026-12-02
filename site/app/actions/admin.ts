"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SECTIONS } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isImage, removeUpload, saveBlurred, saveImage } from "@/lib/media";
import { SITE_BACKGROUND_KEY, setSetting } from "@/lib/settings";

async function requireOwner() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "OWNER") redirect("/");
  return user;
}

/** 审批：通过时建号 + 按勾选写授权；拒绝只改状态 */
export async function decideRequest(formData: FormData): Promise<void> {
  await requireOwner();

  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "approve");

  const request = await prisma.accessRequest.findUnique({ where: { id } });
  if (!request || request.status !== "PENDING") return;

  if (decision === "reject") {
    await prisma.accessRequest.update({
      where: { id },
      data: { status: "REJECTED", decidedAt: new Date() },
    });
    revalidatePath("/admin");
    return;
  }

  const picked = formData
    .getAll("sections")
    .map(String)
    .filter((slug) => SECTIONS.some((s) => s.grantable && s.slug === slug));

  const sections = picked.length
    ? picked
    : request.sections.split(",").filter((slug) => slug.length > 0);

  await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { email: request.email } });
    const user =
      existing ??
      (await tx.user.create({
        data: {
          email: request.email,
          name: request.name,
          passwordHash: request.passwordHash,
          role: "GUEST",
        },
      }));

    for (const section of sections) {
      await tx.grant.upsert({
        where: { userId_section: { userId: user.id, section } },
        create: { userId: user.id, section, note: `申请于 ${request.createdAt.toISOString().slice(0, 10)}` },
        update: {},
      });
    }

    await tx.accessRequest.update({
      where: { id },
      data: { status: "APPROVED", decidedAt: new Date() },
    });
  });

  revalidatePath("/admin");
}

export async function revokeGrant(formData: FormData): Promise<void> {
  await requireOwner();
  const id = String(formData.get("id") ?? "");
  await prisma.grant.deleteMany({ where: { id } });
  revalidatePath("/admin");
}

export async function uploadBackground(formData: FormData): Promise<void> {
  await requireOwner();

  const raw = formData.get("file");
  if (!isImage(raw instanceof File ? raw : null)) redirect("/admin/appearance?err=file");
  const file = raw as File;

  await saveImage(file, "site/background.webp", { width: 2400, quality: 78 });
  await setSetting(SITE_BACKGROUND_KEY, "site/background.webp");

  revalidatePath("/", "layout");
  redirect("/admin/appearance?ok=background");
}

export async function removeBackground(): Promise<void> {
  await requireOwner();
  await setSetting(SITE_BACKGROUND_KEY, null);
  await removeUpload("site/background.webp");
  revalidatePath("/", "layout");
  redirect("/admin/appearance?ok=background");
}

/** 封面存两份：正常图 + 预生成的强模糊版（未授权访客只拿得到后者） */
export async function uploadCover(formData: FormData): Promise<void> {
  await requireOwner();

  const section = String(formData.get("section") ?? "");
  if (!SECTIONS.some((s) => s.slug === section)) redirect("/admin/appearance?err=section");

  const raw = formData.get("file");
  if (!isImage(raw instanceof File ? raw : null)) redirect("/admin/appearance?err=file");
  const file = raw as File;

  const imagePath = await saveImage(file, `covers/${section}.webp`, { width: 1200, quality: 82 });
  const blurPath = await saveBlurred(file, `covers/${section}-blur.webp`);

  await prisma.moduleCover.upsert({
    where: { section },
    create: { section, imagePath, blurPath },
    update: { imagePath, blurPath },
  });

  revalidatePath("/");
  redirect("/admin/appearance?ok=cover");
}

export async function removeCover(formData: FormData): Promise<void> {
  await requireOwner();

  const section = String(formData.get("section") ?? "");
  const cover = await prisma.moduleCover.findUnique({ where: { section } });
  if (cover) {
    await prisma.moduleCover.delete({ where: { section } });
    await removeUpload(cover.imagePath);
    await removeUpload(cover.blurPath);
  }

  revalidatePath("/");
  redirect("/admin/appearance?ok=cover");
}
