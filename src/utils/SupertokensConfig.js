import Session from "supertokens-web-js/recipe/session";
import EmailVerification from "supertokens-web-js/recipe/emailverification";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";
import ThirdParty from "supertokens-web-js/recipe/thirdparty";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

// Resend links keep tokens in the fragment, out of HTTP requests and referrers.
const readToken = method => ({
  functions: original => ({
    ...original,
    [method]: input => new URLSearchParams(window.location.hash.slice(1)).get("token") || original[method](input),
  }),
});

const SupertokensConfig = () => {
  return {
    appInfo: {
      apiDomain: SERVER_URL,
      apiBasePath: "/auth",
      appName: "MCodex"
    },
    recipeList: [
      ThirdParty.init({
        override: {
          // Store the destination alongside this attempt, without sending it to the provider.
          functions: original => ({
            ...original,
            setStateAndOtherInfoToStorage: input => original.setStateAndOtherInfoToStorage({
              ...input,
              state: { ...input.state, returnTo: input.userContext.returnTo },
            }),
          }),
        },
      }),
      EmailVerification.init({ override: readToken("getEmailVerificationTokenFromURL") }),
      EmailPassword.init({ override: readToken("getResetPasswordTokenFromURL") }),
      Session.init()
    ]
  };
};

export default SupertokensConfig;