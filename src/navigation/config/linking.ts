import type { LinkingOptions } from '@react-navigation/native';
import { env } from '@/core/config/env';
import { AuthRoute, MainRoute } from './routes';
import type { RootParamList } from './types';

export const linking: LinkingOptions<RootParamList> = {
  prefixes: [`${env.APP_SCHEME}://`],
  config: {
    screens: {
      // Map project deep-link routes here (e.g. [MainRoute.OrderDetail]: 'orders/:id')
      [AuthRoute.Placeholder]: 'auth',
      [MainRoute.Placeholder]: 'main',
    },
  },
};
