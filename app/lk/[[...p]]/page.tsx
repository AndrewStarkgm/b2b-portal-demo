import Lk from "@/components/Lk";
export const metadata = { title: "Кабинет — демо" };
export default async function Page({ params }: { params: Promise<{ p?: string[] }> }) { return <Lk path={(await params).p ?? []} />; }
