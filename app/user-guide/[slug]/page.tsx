import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideView } from "@/components/user-guide/guide-view";
import { guidePages, pageBySlug } from "@/lib/user-guide";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return guidePages.filter((page) => page.slug).map((page) => ({ slug: page.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const page = pageBySlug((await params).slug);
  return { title: page ? page.title.en + " | User guide | LifeCiteAI" : "User guide | LifeCiteAI", robots: { index: false, follow: false } };
}

export default async function UserGuidePage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!slug || !pageBySlug(slug)) notFound();
  return <GuideView slug={slug} />;
}
