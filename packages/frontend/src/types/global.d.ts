interface GapiDriveParams {
  fileId?: string;
  fields?: string;
  q?: string;
  spaces?: string;
  orderBy?: string;
  alt?: string;
  uploadType?: string;
  resource?: Record<string, unknown>;
  media?: Record<string, unknown>;
  [key: string]: unknown;
}

interface GapiDriveResponse {
  result: Record<string, unknown>;
  body: string;
  status: number;
}

interface Window {
  gapi: {
    auth2: {
      getAuthInstance: () => {
        currentUser: {
          get: () => {
            getBasicProfile: () => {
              getEmail: () => string;
            };
          };
        };
      };
    };
    client: {
      drive: {
        permissions: {
          create: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
        };
        files: {
          get: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
          list: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
          create: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
          update: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
          delete: (params: GapiDriveParams) => Promise<GapiDriveResponse>;
        };
      };
    };
    load: (apiName: string, callback: () => void) => void;
  };
} 