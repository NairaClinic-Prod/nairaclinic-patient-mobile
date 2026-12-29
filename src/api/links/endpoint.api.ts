import { request } from '../client';
import { LINK_ENDPOINTS } from './endpoints';
import type { MessageLink } from './type';

export const linksApi = {
  describe: (code: string, signedIn: boolean) =>
    request<MessageLink>(LINK_ENDPOINTS.describe(code), { auth: signedIn ? 'session' : 'none' }),
};
