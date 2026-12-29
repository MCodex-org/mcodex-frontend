import { useMemo } from "react";
import { extraMarkdown } from "@/lib/extraMarkdown";
import { PostDescription } from "../PostComponents";

export default function ExtraDescription({ description }) {
  const html = useMemo(() => extraMarkdown(description), [description]);
  return <PostDescription translation={{ description_html: html }} />;
}
