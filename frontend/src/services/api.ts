import { assetApi } from './assetApi';
import { authApi } from './authApi';
import { catalogApi } from './catalogApi';
import { dataApi } from './dataApi';
import { userApi } from './userApi';

/** Cliente de la API. Las pantallas siguen usando api.*; cada área está en su propio módulo. */
export const api = {
  ...authApi,
  ...catalogApi,
  ...assetApi,
  ...dataApi,
  ...userApi,
};
