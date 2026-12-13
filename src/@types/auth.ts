import type { paths, components } from "./schema";

export type StartUsosLoginParams = NonNullable<
  paths["/auth/usos/start"]["get"]["parameters"]["query"]
>;

export type FinishUsosLoginParams = NonNullable<
  paths["/auth/usos/callback"]["get"]["parameters"]["query"]
>;

export type ExchangeLoginCodeBody =
  paths["/auth/exchange"]["post"]["requestBody"]["content"]["application/json"];
export type IssuedSession = components["schemas"]["IssuedSession"];
export type AuthError = components["schemas"]["ErrorBody"];

export type OtpRequestInputBody = NonNullable<
  paths["/auth/otp/request"]["post"]["requestBody"]["content"]["application/json"]
>;

export type OtpVerifyInputBody = NonNullable<
  paths["/auth/otp/verify"]["post"]["requestBody"]["content"]["application/json"]
>;

export type GoogleLoginBody = components["schemas"]["GoogleLoginInputBody"];
export type AppleLoginBody = components["schemas"]["AppleLoginInputBody"];
export type LinkGoogleBody =
  components["schemas"]["LinkMyGoogleAccountInputBody"];
export type LinkAppleBody =
  components["schemas"]["LinkMyAppleAccountInputBody"];
export type LinkedLogins = components["schemas"]["LinkedLogins"];
export type VerifyStudentEmailBody =
  components["schemas"]["VerifyMyStudentEmailInputBody"];
export type VerificationRequest = components["schemas"]["VerificationRequest"];
export type LoginMethod = "university" | "google" | "apple";

// DrawnIcon: a picture whose lines trace themselves; length is each path's length in viewBox units
export type DrawnIconShape = {
  viewBox: string;
  width: number;
  height: number;
  strokeWidth: number;
  filled: boolean;
  // filled overrides the icon's for one path, such as an open check over a filled seal
  paths: { d: string; length: number; color?: string; filled?: boolean }[];
};
