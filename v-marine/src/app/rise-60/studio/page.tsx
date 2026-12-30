import type { Metadata } from "next";
import Studio from "@/studio/Studio";

const title = "Rise 60 Studio | Design your yacht in 3D | V-Marine";
const description = "Choose the finishes, furniture and equipment for your Rise 60, place each item on the real deck plan in 3D, and see the finished boat at sea.";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/rise-60/studio" },
  openGraph: { title, description, url: "/rise-60/studio", images: [{ url: "/media/rise60-studio.webp", width: 1600, height: 900 }], type: "website" },
};

export default function Page() {
  return <Studio logo="/media/v-mark.png" fallback="/media/rise60-studio.webp" home="/" />;
}
