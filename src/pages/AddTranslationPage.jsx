import { useParams } from "react-router-dom";
import CreatePost from "@/components/CreatePost";

export default function AddTranslationPage() {
  const { id } = useParams();
  return <CreatePost key={id} postId={id} />;
}
