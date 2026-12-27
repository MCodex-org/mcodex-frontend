import { useForumActions, useForumLabels, useForumThreads } from "../hooks/useForums";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ForumComposer from "../components/ForumComposer";


// AuthGuard handles sign-in/profile requirements before this page is displayed.
const CreateForumPage = () => {
  const [params] = useSearchParams();
  // No post_id means a standalone discussion; a farm forum link supplies its farm ID.
  const postId = params.get("post_id");
  const navigate = useNavigate();
  const labels = useForumLabels();
  const forum = useForumThreads({ post_id: postId }, Boolean(postId));
  const actions = useForumActions();
  const back = postId ? `/posts/${postId}/forum` : "/forums";
  const error = labels.error || forum.error;

  // The composer supplies multipart data containing the message and any selected files.
  // Let errors propagate back to the composer so it can display them and keep the draft.
  const submit = async (data) => {
    if (postId) data.append("post_id", postId);
    const response = await actions.create(data);
    toast.success("Question posted");
    navigate(`/forums/${response.id}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to={back} className="link link-hover">← Back to forum</Link>
      <h1 className="text-3xl font-bold mt-5 mb-2">New question</h1>
      <p className="opacity-70 mb-6">{postId ? `Discussing ${forum.data?.farm?.title || "this farm"}.` : "A standalone community discussion. To ask about a specific farm, open its forum from the farm page."} Describe what you expected and what you have tried.</p>
      {error ? <div className="alert alert-error">{error.message}</div> : labels.isPending || (postId && forum.isPending) ? <span className="loading loading-spinner" /> : <ForumComposer key={postId || "standalone"} question labels={labels.data} onSubmit={submit} onCancel={() => navigate(back)} />}
    </div>
  );
};

export default CreateForumPage;
