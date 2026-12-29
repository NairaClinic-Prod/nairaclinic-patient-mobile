// What a WhatsApp button's link leads to. A guest has no PIN yet, so their page opens without signing in.
export type MessageLink = {
  mode: 'login' | 'guest';
  path: string;
  sameUser: boolean;
  signedInAsSomeoneElse: boolean;
  phoneHint: string | null;
};
