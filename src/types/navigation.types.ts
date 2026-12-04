export enum AuthRoute {
  Placeholder = 'AuthPlaceholder',
}

export enum MainRoute {
  Placeholder = 'MainPlaceholder',
}

export type AuthStackParamList = {
  [AuthRoute.Placeholder]: undefined;
};

export type MainTabParamList = {
  [MainRoute.Placeholder]: undefined;
};

export type RootParamList = AuthStackParamList & MainTabParamList;
