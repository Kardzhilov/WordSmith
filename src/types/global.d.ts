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
          create: (params: any) => Promise<any>;
        };
        files: {
          get: (params: any) => Promise<any>;
          list: (params: any) => Promise<any>;
          create: (params: any) => Promise<any>;
          update: (params: any) => Promise<any>;
          delete: (params: any) => Promise<any>;
        };
      };
    };
    load: (apiName: string, callback: () => void) => void;
  };
} 