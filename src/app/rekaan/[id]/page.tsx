import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INV_ORDER, invTheme } from "@/components/features/invitation-art";
import { Preview } from "./preview";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => INV_ORDER.map((id: string) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Rekaan ${invTheme(id).name} · the.syinfinity`, alternates: { canonical: `/rekaan/${id}` } };
}

export default async function DesignPage({ params }: Props) {
  const { id } = await params;
  if (!INV_ORDER.includes(id)) notFound();
  return <Preview id={id} />;
}
