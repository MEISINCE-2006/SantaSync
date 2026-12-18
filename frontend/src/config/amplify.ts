import { Amplify } from "aws-amplify";
export const mock =
  import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === "true";
const {
  VITE_AWS_REGION: region,
  VITE_COGNITO_USER_POOL_ID: userPoolId,
  VITE_COGNITO_CLIENT_ID: userPoolClientId,
} = import.meta.env;
export function configureAmplify() {
  if (mock) return;
  if (!region || !userPoolId?.startsWith(region + "_") || !userPoolClientId)
    return;
  // Amplify derives the Cognito endpoint region from the pool ID.
  Amplify.configure({
    Auth: {
      Cognito: { userPoolId, userPoolClientId, loginWith: { email: true } },
    },
  });
}
