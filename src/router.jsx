import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import AuthLayout from "./components/AuthLayout.jsx";
import PostsPage from "./pages/PostsPage.jsx";
import AuthGuard from "./components/AuthGuard.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import { lazyWithReload } from "./components/lazyWithReload.js";

const VerifyEmailPage = lazyWithReload(() => import("./pages/VerifyEmailPage.jsx"));
const ResetPasswordPage = lazyWithReload(() => import("./pages/ResetPasswordPage.jsx"));
const AuthForm = lazyWithReload(() => import("./components/AuthForm.jsx"));
const CreateProfilePage = lazyWithReload(() => import("./pages/CreateProfilePage.jsx"));
const StaffPage = lazyWithReload(() => import("./pages/StaffPage.jsx"));
const DashboardPage = lazyWithReload(() => import("./pages/DashboardPage.jsx"));
const CreatePostPage = lazyWithReload(() => import("./pages/CreatePostPage.jsx"));
const PostPage = lazyWithReload(() => import("./pages/PostPage.jsx"));
const ProfilePage = lazyWithReload(() => import("./pages/ProfilePage.jsx"));
const ProfileSettingsPage = lazyWithReload(() => import("./pages/ProfileSettingsPage.jsx"));
const OAuthCallbackPage = lazyWithReload(() => import("./pages/OAuthCallbackPage.jsx"));
const EditPostPage = lazyWithReload(() => import("./pages/EditPostPage.jsx"));
const AddTranslationPage = lazyWithReload(() => import("./pages/AddTranslationPage.jsx"));
const CalculatorsPage = lazyWithReload(() => import("./pages/CalculatorsPage.jsx"));
const ExtraPage = lazyWithReload(() => import("./pages/ExtraPage.jsx"));
const ExtraPostPage = lazyWithReload(() => import("./pages/ExtraPostPage.jsx"));
const ForumsPage = lazyWithReload(() => import("./pages/ForumsPage.jsx"));
const CreateForumPage = lazyWithReload(() => import("./pages/CreateForumPage.jsx"));
const ForumThreadPage = lazyWithReload(() => import("./pages/ForumThreadPage.jsx"));
const PolicyPage = lazyWithReload(() => import("./pages/PolicyPage.jsx"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/posts" replace /> },
      { path: "posts", element: <PostsPage /> },
      { path: "posts/:id", element: <PostPage /> },
      // Public list/detail pages; creating a question requires a session and profile.
      { path: "posts/:id/forum", element: <ForumsPage /> },
      { path: "forums", element: <ForumsPage /> },
      { path: "forums/new", element: <AuthGuard><CreateForumPage /></AuthGuard> },
      { path: "forums/:id", element: <ForumThreadPage /> },
      { path: "staff", element: <AuthGuard><StaffPage /></AuthGuard> },
      { path: "dashboard", element: <AuthGuard><DashboardPage /></AuthGuard> },
      { path: "createpost", element: <AuthGuard><CreatePostPage /></AuthGuard> },
      { path: "addtranslation/:id", element: <AuthGuard><AddTranslationPage /></AuthGuard> },
      { path: "editpost/:id", element: <AuthGuard><EditPostPage /></AuthGuard> },
      { path: "editpostfiles/:id", element: <AuthGuard><EditPostPage files /></AuthGuard> },
      { path: "edittranslation/:lang/:id", element: <AuthGuard><EditPostPage /></AuthGuard> },
      { path: "u/:username", element: <ProfilePage /> },
      { path: "profilesettings", element: <AuthGuard><ProfileSettingsPage /></AuthGuard> },
      { path: "tools/calculators", element: <CalculatorsPage /> },
      { path: "extra", element: <ExtraPage /> },
      { path: "extra/:vendor/:id", element: <ExtraPostPage /> },
      ...["terms", "privacy", "cookies"].map(policy => ({
        path: policy,
        element: <PolicyPage policy={policy} />,
      })),
      { path: "*", element: <NotFoundPage /> },
    ]
  },
  {
    element: <AuthLayout />,
    children: [
      { path: "/auth/verify-email", element: <VerifyEmailPage /> },
      { path: "/auth/reset-password", element: <ResetPasswordPage /> },
      { path: "/login", element: <AuthGuard mode="guest"><AuthForm key="login" /></AuthGuard> },
      { path: "/register", element: <AuthGuard mode="guest"><AuthForm key="register" registering /></AuthGuard> },
      { path: "/createprofile", element: <AuthGuard mode="setup"><CreateProfilePage /></AuthGuard> },
      { path: "/auth/callback/google", element: <OAuthCallbackPage /> },
      { path: "/auth/callback/github", element: <OAuthCallbackPage /> },
    ],
  },
]);

export default router;
