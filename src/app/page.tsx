import { Suspense } from "react";
import { SurfApp } from "@/components/SurfApp";
import { AppSkeleton } from "@/components/surf/Skeletons";

export default function Home() {
  return (
    <Suspense fallback={<AppSkeleton />}>
      <SurfApp />
    </Suspense>
  );
}
