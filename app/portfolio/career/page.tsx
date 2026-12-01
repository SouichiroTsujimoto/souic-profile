import { CAREER_PAGE_METADATA_DESCRIPTION } from "@/app/lib/siteProfile";
import type { Metadata } from "next";
import CareerContent from "./CareerContent";

export const metadata: Metadata = {
	title: "Career · wuhu1sland",
	description: CAREER_PAGE_METADATA_DESCRIPTION,
};

export default function CareerPage() {
	return <CareerContent />;
}
