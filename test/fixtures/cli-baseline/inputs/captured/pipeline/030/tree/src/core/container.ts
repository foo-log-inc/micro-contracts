import { testConnection, closeDb } from './db.js';

export interface CoreServices {
  // example: ExampleServiceApi;
}

export interface CoreModuleContainer {
  services: CoreServices;
  testConnection: () => Promise<boolean>;
  close: () => Promise<void>;
}

export async function initializeCoreModule(): Promise<CoreModuleContainer> {
  const services: CoreServices = {};

  return {
    services,
    testConnection,
    close: closeDb,
  };
}
// edit
