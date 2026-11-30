import type { Metadata } from "next";
import { SiteFooter } from "@/features/landing";
import { TemplateGallery } from "./TemplateGallery";

export const metadata: Metadata = {
  title: "Store templates",
  description: "Six shop types, six layouts, any color, labels in Khmer, Sinhala, Tamil, Thai, Hindi or English.",
};

export default function TemplatesPage() {
  return (
    <>
      <TemplateGallery />
      <SiteFooter />
    </>
  );
}
