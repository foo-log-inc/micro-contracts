import { testConnection, closeDb } from './db.js';

export interface HomeServices {
  // example: ExampleServiceApi;
}

export interface HomeModuleContainer {
  services: HomeServices;
  testConnection: () => Promise<boolean>;
  close: () => Promise<void>;
}

export async function initializeHomeModule(): Promise<HomeModuleContainer> {
  const services: HomeServices = {};

  return {
    services,
    testConnection,
    close: closeDb,
  };
}
