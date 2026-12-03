import { AuthRoute, MainRoute } from './routes';

export type AuthStackParamList = {
  [AuthRoute.Placeholder]: undefined;
};

export type MainTabParamList = {
  [MainRoute.Placeholder]: undefined;
};

export type RootParamList = AuthStackParamList & MainTabParamList;
